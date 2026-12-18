package boardmcp

import (
	"bufio"
	"bytes"
	"context"
	"fmt"
	"io/fs"
	"os"
	"path/filepath"
	"regexp"
	"strings"

	"github.com/modelcontextprotocol/go-sdk/mcp"
)

// Bounds that keep one call's result readable for the model.
const (
	checkoutReadLines    = 2000
	checkoutMaxFileBytes = 2 << 20
	checkoutListEntries  = 500
	checkoutSearchHits   = 200
	checkoutLineChars    = 300
)

type checkoutReadInput struct {
	Path   string `json:"path" jsonschema:"the file, absolute or relative to the checkouts folder, e.g. <checkout dir>/python/main.py"`
	Offset int    `json:"offset,omitempty" jsonschema:"the first line to return, counting from 1; default 1"`
	Limit  int    `json:"limit,omitempty" jsonschema:"how many lines to return; default and maximum 2000"`
}

type checkoutListInput struct {
	Path string `json:"path,omitempty" jsonschema:"the folder, absolute or relative to the checkouts folder; default the checkouts folder itself"`
}

type checkoutSearchInput struct {
	Pattern string `json:"pattern" jsonschema:"a regular expression (RE2 syntax) matched against each line"`
	Path    string `json:"path,omitempty" jsonschema:"the file or folder to search, absolute or relative to the checkouts folder; default all of it"`
	Glob    string `json:"glob,omitempty" jsonschema:"only files whose name matches, e.g. *.py"`
}

const checkoutScope = "It reads only your local checkouts of the user's apps (the folder apps_checkout puts them in, which is your working directory), never the board and never anything else on this computer. " +
	"Check an app out with apps_checkout first. Read-only — no permission needed."

// registerCheckoutRead adds checkout_read (read-only).
func registerCheckoutRead(srv *mcp.Server, root string) string {
	mcp.AddTool(srv, &mcp.Tool{
		Name:        "checkout_read",
		Description: "Read a text file of a checked-out app, with line numbers. " + checkoutScope,
		Annotations: &mcp.ToolAnnotations{ReadOnlyHint: true},
	}, func(_ context.Context, _ *mcp.CallToolRequest, in checkoutReadInput) (*mcp.CallToolResult, any, error) {
		text, err := readCheckoutFile(root, in.Path, in.Offset, in.Limit)
		if err != nil {
			return nil, nil, err
		}
		return textResult(text), nil, nil
	})
	return "checkout_read"
}

// registerCheckoutList adds checkout_list (read-only).
func registerCheckoutList(srv *mcp.Server, root string) string {
	mcp.AddTool(srv, &mcp.Tool{
		Name:        "checkout_list",
		Description: "List one folder of the checkouts: sub-folders end with /, files show their size. " + checkoutScope,
		Annotations: &mcp.ToolAnnotations{ReadOnlyHint: true},
	}, func(_ context.Context, _ *mcp.CallToolRequest, in checkoutListInput) (*mcp.CallToolResult, any, error) {
		text, err := listCheckoutDir(root, in.Path)
		if err != nil {
			return nil, nil, err
		}
		return textResult(text), nil, nil
	})
	return "checkout_list"
}

// registerCheckoutSearch adds checkout_search (read-only).
func registerCheckoutSearch(srv *mcp.Server, root string) string {
	mcp.AddTool(srv, &mcp.Tool{
		Name:        "checkout_search",
		Description: "Search the text files of the checkouts for a regular expression; each match is path:line: text. " + checkoutScope,
		Annotations: &mcp.ToolAnnotations{ReadOnlyHint: true},
	}, func(_ context.Context, _ *mcp.CallToolRequest, in checkoutSearchInput) (*mcp.CallToolResult, any, error) {
		text, err := searchCheckouts(root, in.Path, in.Pattern, in.Glob)
		if err != nil {
			return nil, nil, err
		}
		return textResult(text), nil, nil
	})
	return "checkout_search"
}

// checkoutPath resolves p under root with every symlink followed, refusing a path that ends up anywhere else.
func checkoutPath(root, p string) (string, error) {
	realRoot, err := filepath.EvalSymlinks(root)
	if err != nil {
		return "", fmt.Errorf("there are no checkouts yet: check an app out with apps_checkout first")
	}
	p = strings.TrimSpace(p)
	if p == "" {
		p = "."
	}
	if !filepath.IsAbs(p) {
		p = filepath.Join(root, p)
	}
	real, err := filepath.EvalSymlinks(p)
	if err != nil {
		if os.IsNotExist(err) {
			return "", fmt.Errorf("%s does not exist", p)
		}
		return "", err
	}
	if rel, err := filepath.Rel(realRoot, real); err != nil || rel == ".." || strings.HasPrefix(rel, ".."+string(filepath.Separator)) {
		return "", fmt.Errorf("%s is outside the checkouts folder %s: only checked-out app files can be read", p, root)
	}
	return real, nil
}

func readCheckoutFile(root, p string, offset, limit int) (string, error) {
	path, err := checkoutPath(root, p)
	if err != nil {
		return "", err
	}
	info, err := os.Stat(path)
	if err != nil {
		return "", err
	}
	if info.IsDir() {
		return "", fmt.Errorf("%s is a folder: list it with checkout_list", p)
	}
	if info.Size() > checkoutMaxFileBytes {
		return "", fmt.Errorf("%s is %d bytes, too large to read whole: search it with checkout_search", p, info.Size())
	}
	data, err := os.ReadFile(path)
	if err != nil {
		return "", err
	}
	if isBinary(data) {
		return fmt.Sprintf("%s is a binary file (%d bytes): it has no text to show.", p, len(data)), nil
	}
	lines := strings.Split(strings.TrimSuffix(string(data), "\n"), "\n")
	if offset < 1 {
		offset = 1
	}
	if limit < 1 || limit > checkoutReadLines {
		limit = checkoutReadLines
	}
	if len(data) == 0 || offset > len(lines) {
		return fmt.Sprintf("%s has %d lines; nothing from line %d on.", p, lineCount(data, lines), offset), nil
	}
	end := min(offset-1+limit, len(lines))
	var b strings.Builder
	for i := offset - 1; i < end; i++ {
		fmt.Fprintf(&b, "%6d\t%s\n", i+1, lines[i])
	}
	if offset > 1 || end < len(lines) {
		fmt.Fprintf(&b, "(lines %d-%d of %d; pass offset to read on)\n", offset, end, len(lines))
	}
	return b.String(), nil
}

func lineCount(data []byte, lines []string) int {
	if len(data) == 0 {
		return 0
	}
	return len(lines)
}

func listCheckoutDir(root, p string) (string, error) {
	path, err := checkoutPath(root, p)
	if err != nil {
		return "", err
	}
	entries, err := os.ReadDir(path)
	if err != nil {
		return "", err
	}
	if len(entries) == 0 {
		return "The folder is empty.", nil
	}
	var b strings.Builder
	for i, e := range entries {
		if i == checkoutListEntries {
			fmt.Fprintf(&b, "(first %d of %d entries)\n", checkoutListEntries, len(entries))
			break
		}
		if e.IsDir() {
			fmt.Fprintf(&b, "%s/\n", e.Name())
			continue
		}
		size := ""
		if info, err := e.Info(); err == nil {
			size = fmt.Sprintf("  (%d bytes)", info.Size())
		}
		fmt.Fprintf(&b, "%s%s\n", e.Name(), size)
	}
	return b.String(), nil
}

func searchCheckouts(root, p, pattern, glob string) (string, error) {
	re, err := regexp.Compile(pattern)
	if err != nil {
		return "", fmt.Errorf("the pattern is not a valid regular expression: %w", err)
	}
	start, err := checkoutPath(root, p)
	if err != nil {
		return "", err
	}
	realRoot, err := filepath.EvalSymlinks(root)
	if err != nil {
		return "", err
	}
	var hits []string
	more := false
	walkErr := filepath.WalkDir(start, func(path string, d fs.DirEntry, err error) error {
		if err != nil {
			return nil
		}
		if d.IsDir() {
			// App Lab's own folders (.claude, .codex, .opencode) and VCS data hold no app code.
			if path != start && strings.HasPrefix(d.Name(), ".") {
				return filepath.SkipDir
			}
			return nil
		}
		// A symlink could point outside the checkouts; read and list follow it under checks, search skips it.
		if !d.Type().IsRegular() {
			return nil
		}
		if glob != "" {
			if ok, _ := filepath.Match(glob, d.Name()); !ok {
				return nil
			}
		}
		found, truncated := grepFile(path, re, realRoot, checkoutSearchHits-len(hits))
		hits = append(hits, found...)
		if truncated {
			more = true
			return filepath.SkipAll
		}
		return nil
	})
	if walkErr != nil {
		return "", walkErr
	}
	if len(hits) == 0 {
		return "No matches.", nil
	}
	out := strings.Join(hits, "\n") + "\n"
	if more {
		out += fmt.Sprintf("(first %d matches; narrow the pattern, path or glob)\n", checkoutSearchHits)
	}
	return out, nil
}

// grepFile returns up to room matches as path:line: text, the path relative to the checkouts folder.
func grepFile(path string, re *regexp.Regexp, realRoot string, room int) ([]string, bool) {
	info, err := os.Stat(path)
	if err != nil || info.Size() > checkoutMaxFileBytes {
		return nil, false
	}
	data, err := os.ReadFile(path)
	if err != nil || isBinary(data) {
		return nil, false
	}
	rel, err := filepath.Rel(realRoot, path)
	if err != nil {
		rel = path
	}
	var out []string
	sc := bufio.NewScanner(bytes.NewReader(data))
	sc.Buffer(make([]byte, 0, 64*1024), checkoutMaxFileBytes)
	for n := 1; sc.Scan(); n++ {
		line := sc.Text()
		if !re.MatchString(line) {
			continue
		}
		if len(out) == room {
			return out, true
		}
		if r := []rune(line); len(r) > checkoutLineChars {
			line = string(r[:checkoutLineChars]) + "…"
		}
		out = append(out, fmt.Sprintf("%s:%d: %s", filepath.ToSlash(rel), n, line))
	}
	return out, false
}

// isBinary treats a NUL byte near the start as a binary file, as git and grep do.
func isBinary(data []byte) bool {
	return bytes.IndexByte(data[:min(len(data), 8000)], 0) >= 0
}
