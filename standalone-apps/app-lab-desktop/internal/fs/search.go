package fs

import (
	"bytes"
	"context"
	"errors"
	"fmt"
	"path"
	"regexp"
	"slices"
	"sort"
	"strconv"
	"strings"
	"unicode/utf8"

	"github.com/arduino/arduino-app-cli/pkg/board/remote"
)

// MaxSearchResults caps the occurrences one search returns.
const MaxSearchResults = 1000

const (
	maxPreviewUnits     = 250
	previewContextUnits = 30
)

// ErrSearchCancelled is returned by a search that a newer search or CancelSearch stopped.
var ErrSearchCancelled = errors.New("search-cancelled")

type SearchOptions struct {
	MatchCase bool     `json:"matchCase"`
	WholeWord bool     `json:"wholeWord"`
	Regex     bool     `json:"regex"`
	Include   []string `json:"include"`
	Exclude   []string `json:"exclude"`
	// Unsaved editor content by absolute path, searched in place of the file on the board.
	Buffers map[string]string `json:"buffers,omitempty"`
}

type SearchResult struct {
	Files     []SearchFile `json:"files"`
	Total     int          `json:"total"`
	Truncated bool         `json:"truncated"`
	// Regex search with named groups: the name of each group, by index, "" for an unnamed one.
	GroupNames []string `json:"groupNames,omitempty"`
}

type SearchFile struct {
	Path    string        `json:"path"`
	Matches []SearchMatch `json:"matches"`
}

// SearchMatch is one occurrence. Columns are UTF-16 code units, 0-based, End exclusive.
type SearchMatch struct {
	Line         int    `json:"line"`
	Start        int    `json:"start"`
	End          int    `json:"end"`
	Preview      string `json:"preview"`
	PreviewStart int    `json:"previewStart"`
	// Regex search only: the match and then each capture group, "" for a group that did not take part.
	// The frontend fills $1 from these, so only Go decides what matched.
	Groups []string `json:"groups,omitempty"`
}

type Replacement struct {
	Line     int    `json:"line"`
	Start    int    `json:"start"`
	End      int    `json:"end"`
	Expected string `json:"expected"`
	Text     string `json:"text"`
}

type FileReplace struct {
	Path         string        `json:"path"`
	Replacements []Replacement `json:"replacements"`
	// Set for a file open in the editor: the replacements apply to it, and the board file is neither read nor written.
	Content *string `json:"content,omitempty"`
}

type FileReplaceResult struct {
	Path     string `json:"path"`
	Previous string `json:"previous"`
	Replaced int    `json:"replaced"`
	// The text after the replacements.
	Content string `json:"content"`
	Error   string `json:"error,omitempty"`
}

// compileSearch builds the pattern Go applies to every line grep returns.
func compileSearch(query string, opts SearchOptions) (*regexp.Regexp, error) {
	expr := query
	if !opts.Regex {
		expr = regexp.QuoteMeta(query)
	}
	if opts.WholeWord {
		if opts.Regex {
			expr = `\b(?:` + expr + `)\b`
		} else {
			// Like VS Code: a boundary only on a side where the query ends in a word character, so "add(" still matches.
			first, _ := utf8.DecodeRuneInString(query)
			last, _ := utf8.DecodeLastRuneInString(query)
			if isWordRune(first) {
				expr = `\b` + expr
			}
			if isWordRune(last) {
				expr += `\b`
			}
		}
	}
	if !opts.MatchCase {
		expr = `(?i)` + expr
	}
	re, err := regexp.Compile(expr)
	if err != nil {
		return nil, fmt.Errorf("invalid search pattern: %w", err)
	}
	return re, nil
}

func isWordRune(r rune) bool {
	return r == '_' || r >= '0' && r <= '9' || r >= 'a' && r <= 'z' || r >= 'A' && r <= 'Z'
}

// grepArgs are the arguments of env for a line prefilter: it must return every line the Go pattern matches, so whole-word is left to Go.
// A UTF-8 locale makes -i and -P follow Unicode like Go does; in the C locale they work on ASCII and bytes.
// The transports quote each argument (remote.ShellQuote over ssh and adb, argv as-is for local), so the query is passed raw.
func grepArgs(query string, opts SearchOptions, root string) []string {
	args := []string{"LC_ALL=C.UTF-8", "grep", "-r", "-n", "-I", "-H", "--null", "-s", "--color=never"}
	if !opts.MatchCase {
		args = append(args, "-i")
	}
	if opts.Regex {
		args = append(args, "-P")
	} else {
		args = append(args, "-F")
	}
	for _, p := range defaultIgnorePatterns {
		args = append(args, "--exclude="+p, "--exclude-dir="+p)
	}
	return append(args, "-e", query, "--", root)
}

// SearchFiles searches the files under root on the board. It returns ErrSearchCancelled when ctx is cancelled.
func SearchFiles(ctx context.Context, conn remote.RemoteConn, root, query string, opts SearchOptions) (SearchResult, error) {
	empty := SearchResult{Files: []SearchFile{}}
	if query == "" {
		return empty, nil
	}
	re, err := compileSearch(query, opts)
	if err != nil {
		return empty, err
	}
	root = path.Clean(root)

	var out []byte
	err = retryBoardRead(root, func() error {
		if ctx.Err() != nil {
			return ctx.Err()
		}
		var err error
		out, err = conn.GetCmd("env", grepArgs(query, opts, root)...).Output(ctx)
		return err
	})
	if ctx.Err() != nil {
		return empty, ErrSearchCancelled
	}
	lines, rest := parseGrepOutput(out)
	if err != nil {
		code, ok := remote.ExitCode(err)
		switch {
		case ok && code == 1:
			// No match on the board; the unsaved buffers may still have some.
		// 2 is also an unreadable file among readable ones; -s hides that message, so leftover text is a real error.
		case ok && code == 2 && (len(lines) > 0 || strings.TrimSpace(rest) == ""):
		default:
			if msg := strings.TrimSpace(rest); msg != "" {
				return empty, fmt.Errorf("search failed: %s: %w", msg, err)
			}
			return empty, fmt.Errorf("search failed: %w", err)
		}
	}
	res, ok := collectMatches(ctx, withBuffers(lines, root, opts.Buffers), root, re, opts)
	if !ok {
		return empty, ErrSearchCancelled
	}
	return res, nil
}

// withBuffers replaces the board's lines of each unsaved file under root with every line of its editor content.
func withBuffers(lines []grepLine, root string, buffers map[string]string) []grepLine {
	if len(buffers) == 0 {
		return lines
	}
	kept := make([]grepLine, 0, len(lines))
	for _, l := range lines {
		if _, unsaved := buffers[l.file]; !unsaved {
			kept = append(kept, l)
		}
	}
	for file, content := range buffers {
		if !strings.HasPrefix(file, root+"/") {
			continue
		}
		for i, text := range strings.Split(content, "\n") {
			kept = append(kept, grepLine{file: file, line: i + 1, text: text})
		}
	}
	return kept
}

type grepLine struct {
	file string
	line int
	text string
}

// parseGrepOutput reads "file\0line:text" lines. Output also carries stderr, so a line without the separator is returned in rest.
func parseGrepOutput(out []byte) ([]grepLine, string) {
	var lines []grepLine
	var rest strings.Builder
	for raw := range bytes.SplitSeq(out, []byte("\n")) {
		file, after, ok := bytes.Cut(raw, []byte{0})
		var num []byte
		var text []byte
		if ok {
			num, text, ok = bytes.Cut(after, []byte(":"))
		}
		n, err := strconv.Atoi(string(num))
		if !ok || err != nil || n < 1 {
			if len(raw) > 0 {
				rest.Write(raw)
				rest.WriteByte('\n')
			}
			continue
		}
		lines = append(lines, grepLine{file: string(file), line: n, text: string(text)})
	}
	return lines, rest.String()
}

// collectMatches returns false when ctx is cancelled. Every step is linear in the line length: minified files have lines of 100k+ characters.
func collectMatches(ctx context.Context, lines []grepLine, root string, re *regexp.Regexp, opts SearchOptions) (SearchResult, bool) {
	byFile := map[string][]SearchMatch{}
	for _, l := range lines {
		if ctx.Err() != nil {
			return SearchResult{}, false
		}
		rel := strings.TrimPrefix(l.file, root+"/")
		if !pathFilter(rel, opts.Include, true) || pathFilter(rel, opts.Exclude, false) {
			continue
		}
		text := strings.TrimSuffix(l.text, "\r")
		lineUnits := utf16Len(text)
		// Byte offset and UTF-16 column reached so far; matches come in order.
		pos, units := 0, 0
		for _, m := range re.FindAllStringSubmatchIndex(text, MaxSearchResults+1) {
			if m[0] == m[1] {
				continue
			}
			start := units + utf16Len(text[pos:m[0]])
			end := start + utf16Len(text[m[0]:m[1]])
			pos, units = m[1], end
			preview, previewStart := makePreview(text, m[0], start, lineUnits)
			byFile[l.file] = append(byFile[l.file], SearchMatch{
				Line: l.line, Start: start, End: end, Preview: preview, PreviewStart: previewStart,
				Groups: groupsOf(text, m, opts.Regex),
			})
		}
	}

	paths := make([]string, 0, len(byFile))
	for p := range byFile {
		paths = append(paths, p)
	}
	sort.Strings(paths)

	res := SearchResult{Files: []SearchFile{}}
	if opts.Regex && slices.ContainsFunc(re.SubexpNames(), func(n string) bool { return n != "" }) {
		res.GroupNames = re.SubexpNames()
	}
	for _, p := range paths {
		matches := byFile[p]
		sort.SliceStable(matches, func(i, j int) bool {
			if matches[i].Line != matches[j].Line {
				return matches[i].Line < matches[j].Line
			}
			return matches[i].Start < matches[j].Start
		})
		if left := MaxSearchResults - res.Total; len(matches) > left {
			matches = matches[:left]
			res.Truncated = true
		}
		if len(matches) > 0 {
			res.Files = append(res.Files, SearchFile{Path: p, Matches: matches})
			res.Total += len(matches)
		}
		if res.Truncated {
			break
		}
	}
	return res, true
}

func groupsOf(text string, m []int, isRegex bool) []string {
	if !isRegex {
		return nil
	}
	groups := make([]string, len(m)/2)
	for i := range groups {
		if m[2*i] >= 0 {
			groups[i] = text[m[2*i]:m[2*i+1]]
		}
	}
	return groups
}

// makePreview cuts a long line to about maxPreviewUnits, starting a little before the match at byte offset at (UTF-16 column atUnits).
func makePreview(line string, at, atUnits, lineUnits int) (string, int) {
	if lineUnits <= maxPreviewUnits {
		return line, 0
	}
	from, units := at, 0
	for from > 0 && units < previewContextUnits {
		r, size := utf8.DecodeLastRuneInString(line[:from])
		from -= size
		units += runeUnits(r)
	}
	back := units
	to, units := from, 0
	for to < len(line) {
		r, size := utf8.DecodeRuneInString(line[to:])
		if units+runeUnits(r) > maxPreviewUnits {
			break
		}
		to += size
		units += runeUnits(r)
	}
	return line[from:to], atUnits - back
}

func runeUnits(r rune) int {
	if r >= 0x10000 {
		return 2
	}
	return 1
}

func utf16Len(s string) int {
	n := 0
	for _, r := range s {
		n += runeUnits(r)
	}
	return n
}

// utf16ToByte converts a UTF-16 column in line to a byte offset; ok is false past the end or inside a surrogate pair.
func utf16ToByte(line string, col int) (int, bool) {
	units := 0
	for i, r := range line {
		if units == col {
			return i, true
		}
		if units > col {
			return 0, false
		}
		units += runeUnits(r)
	}
	return len(line), units == col
}

// pathFilter reports whether rel matches any of the globs; an empty list gives emptyResult.
func pathFilter(rel string, globs []string, emptyResult bool) bool {
	var patterns []string
	for _, g := range globs {
		g = strings.Trim(strings.TrimPrefix(strings.TrimSpace(g), "./"), "/")
		if g != "" {
			patterns = append(patterns, g)
		}
	}
	if len(patterns) == 0 {
		return emptyResult
	}
	segs := strings.Split(rel, "/")
	return slices.ContainsFunc(patterns, func(p string) bool { return globMatch(p, segs) })
}

// globMatch matches a bare name against any segment, and a pattern with a slash against the path or one of its folders.
func globMatch(pattern string, segs []string) bool {
	if !strings.Contains(pattern, "/") && pattern != "**" {
		return slices.ContainsFunc(segs, func(s string) bool {
			ok, _ := path.Match(pattern, s)
			return ok
		})
	}
	pat := strings.Split(pattern, "/")
	for n := 1; n <= len(segs); n++ {
		if matchSegments(pat, segs[:n]) {
			return true
		}
	}
	return false
}

func matchSegments(pat, segs []string) bool {
	if len(pat) == 0 {
		return len(segs) == 0
	}
	if pat[0] == "**" {
		for i := 0; i <= len(segs); i++ {
			if matchSegments(pat[1:], segs[i:]) {
				return true
			}
		}
		return false
	}
	if len(segs) == 0 {
		return false
	}
	ok, _ := path.Match(pat[0], segs[0])
	return ok && matchSegments(pat[1:], segs[1:])
}

// ReplaceInFiles applies each file's replacements, after checking every range still holds its Expected text.
// A file that fails is reported in its result's Error and left unwritten.
func ReplaceInFiles(conn remote.RemoteConn, edits []FileReplace) ([]FileReplaceResult, error) {
	results := make([]FileReplaceResult, 0, len(edits))
	for _, e := range edits {
		res := FileReplaceResult{Path: e.Path}
		var content, updated string
		var err error
		if e.Content != nil {
			content = *e.Content
		} else if conn == nil {
			return nil, errors.New("no board connection available")
		} else {
			err = retryBoardRead(e.Path, func() error {
				var err error
				content, err = ReadBoardFile(conn, e.Path)
				return err
			})
		}
		if err == nil {
			if updated, err = applyReplacements(content, e.Replacements); err == nil && e.Content == nil {
				err = WriteFileContent(conn, e.Path, updated)
			}
		}
		if err != nil {
			res.Error = err.Error()
		} else {
			res.Previous = content
			res.Content = updated
			res.Replaced = len(e.Replacements)
		}
		results = append(results, res)
	}
	return results, nil
}

func applyReplacements(content string, reps []Replacement) (string, error) {
	type span struct {
		from, to int
		text     string
	}
	var lineStarts []int
	lineStarts = append(lineStarts, 0)
	for i := 0; i < len(content); i++ {
		if content[i] == '\n' {
			lineStarts = append(lineStarts, i+1)
		}
	}

	spans := make([]span, 0, len(reps))
	for _, r := range reps {
		if r.Line < 1 || r.Line > len(lineStarts) {
			return "", fmt.Errorf("line %d is out of range: the file changed since the search", r.Line)
		}
		begin := lineStarts[r.Line-1]
		lineEnd := len(content)
		if r.Line < len(lineStarts) {
			lineEnd = lineStarts[r.Line] - 1
		}
		line := strings.TrimSuffix(content[begin:lineEnd], "\r")
		from, ok1 := utf16ToByte(line, r.Start)
		to, ok2 := utf16ToByte(line, r.End)
		if !ok1 || !ok2 || from > to || line[from:to] != r.Expected {
			return "", fmt.Errorf("line %d no longer holds %q: the file changed since the search", r.Line, r.Expected)
		}
		spans = append(spans, span{begin + from, begin + to, r.Text})
	}

	sort.Slice(spans, func(i, j int) bool { return spans[i].from > spans[j].from })
	for i := 1; i < len(spans); i++ {
		if spans[i].to > spans[i-1].from {
			return "", errors.New("replacements overlap")
		}
	}
	for _, s := range spans {
		content = content[:s.from] + s.text + content[s.to:]
	}
	return content, nil
}
