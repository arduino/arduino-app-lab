package fs

import (
	"context"
	"errors"
	"fmt"
	"io"
	"os/exec"
	"reflect"
	"strings"
	"testing"
	"time"

	"github.com/arduino/arduino-app-cli/pkg/board/remote"
)

const searchRoot = "/home/arduino/ArduinoApps/demo"

// grepConn answers GetCmd with canned output and records the command it was given.
type grepConn struct {
	remote.RemoteConn
	out   string
	err   error
	calls int
	cmd   string
	args  []string
	block bool // Output waits for its context to end
}

func (c *grepConn) GetCmd(cmd string, args ...string) remote.Cmder {
	c.calls++
	c.cmd, c.args = cmd, args
	return grepCmd{c}
}

type grepCmd struct{ c *grepConn }

func (g grepCmd) Run(context.Context) error { return errors.New("not used") }
func (g grepCmd) Output(ctx context.Context) ([]byte, error) {
	if g.c.block {
		<-ctx.Done()
		return nil, ctx.Err()
	}
	return []byte(g.c.out), g.c.err
}
func (g grepCmd) Interactive() (io.WriteCloser, io.Reader, io.Reader, remote.Closer, error) {
	return nil, nil, nil, nil, errors.New("not used")
}

// exitErr is what os/exec reports for a command that exited with code.
func exitErr(t *testing.T, code int) error {
	t.Helper()
	err := exec.Command("sh", "-c", fmt.Sprintf("exit %d", code)).Run()
	if c, ok := remote.ExitCode(err); !ok || c != code {
		t.Fatalf("could not build exit status %d: %v", code, err)
	}
	return err
}

func grepOut(lines ...string) string {
	var b strings.Builder
	for _, l := range lines {
		file, rest, _ := strings.Cut(l, "|")
		b.WriteString(searchRoot + "/" + file + "\x00" + rest + "\n")
	}
	return b.String()
}

type occ struct {
	path       string
	line       int
	start, end int
}

func occurrences(res SearchResult) []occ {
	out := []occ{}
	for _, f := range res.Files {
		for _, m := range f.Matches {
			out = append(out, occ{strings.TrimPrefix(f.Path, searchRoot+"/"), m.Line, m.Start, m.End})
		}
	}
	return out
}

func search(t *testing.T, conn *grepConn, query string, opts SearchOptions) SearchResult {
	t.Helper()
	res, err := SearchFiles(context.Background(), conn, searchRoot, query, opts)
	if err != nil {
		t.Fatalf("SearchFiles(%q): %v", query, err)
	}
	return res
}

// The grep output a case-insensitive substring prefilter returns for "add".
var addLines = grepOut(
	"sketch/sketch.ino|3:  int x = add(2, 3);",
	"python/main.py|1:address = Adds(addsum)",
)

func TestSearchDefaultIsCaseInsensitiveSubstring(t *testing.T) {
	got := occurrences(search(t, &grepConn{out: addLines}, "add", SearchOptions{}))
	want := []occ{
		{"python/main.py", 1, 0, 3},   // address
		{"python/main.py", 1, 10, 13}, // Adds
		{"python/main.py", 1, 15, 18}, // addsum
		{"sketch/sketch.ino", 3, 10, 13},
	}
	if !reflect.DeepEqual(got, want) {
		t.Errorf("got %v\nwant %v", got, want)
	}
}

func TestSearchWholeWord(t *testing.T) {
	got := occurrences(search(t, &grepConn{out: addLines}, "add", SearchOptions{WholeWord: true}))
	if want := []occ{{"sketch/sketch.ino", 3, 10, 13}}; !reflect.DeepEqual(got, want) {
		t.Errorf("got %v, want %v", got, want)
	}
	// A query ending in a non-word character still matches.
	got = occurrences(search(t, &grepConn{out: addLines}, "add(", SearchOptions{WholeWord: true}))
	if want := []occ{{"sketch/sketch.ino", 3, 10, 14}}; !reflect.DeepEqual(got, want) {
		t.Errorf("add(: got %v, want %v", got, want)
	}
}

func TestSearchMatchCase(t *testing.T) {
	got := occurrences(search(t, &grepConn{out: addLines}, "Add", SearchOptions{MatchCase: true}))
	if want := []occ{{"python/main.py", 1, 10, 13}}; !reflect.DeepEqual(got, want) {
		t.Errorf("got %v, want %v", got, want)
	}
}

func TestSearchRegex(t *testing.T) {
	conn := &grepConn{out: addLines}
	got := occurrences(search(t, conn, `add\(\d`, SearchOptions{Regex: true}))
	if want := []occ{{"sketch/sketch.ino", 3, 10, 15}}; !reflect.DeepEqual(got, want) {
		t.Errorf("got %v, want %v", got, want)
	}
	if !contains(conn.args, "-P") || contains(conn.args, "-F") {
		t.Errorf("regex search must run grep -P: %v", conn.args)
	}
	// A literal query is not a pattern.
	got = occurrences(search(t, &grepConn{out: grepOut("a.txt|1:a.c abc")}, "a.c", SearchOptions{}))
	if want := []occ{{"a.txt", 1, 0, 3}}; !reflect.DeepEqual(got, want) {
		t.Errorf("literal: got %v, want %v", got, want)
	}
}

// The frontend fills $1 from these groups, so they must be what Go matched, also where JavaScript reads the pattern differently.
func TestSearchRegexReturnsTheGroups(t *testing.T) {
	res := search(t, &grepConn{out: grepOut("a.txt|1:a5b a\rb")}, `a([[:digit:]])b|a(?P<cr>.)b`, SearchOptions{Regex: true})
	got := [][]string{}
	for _, m := range res.Files[0].Matches {
		got = append(got, m.Groups)
	}
	if want := [][]string{{"a5b", "5", ""}, {"a\rb", "", "\r"}}; !reflect.DeepEqual(got, want) {
		t.Errorf("groups %q, want %q", got, want)
	}
	if want := []string{"", "", "cr"}; !reflect.DeepEqual(res.GroupNames, want) {
		t.Errorf("group names %q, want %q", res.GroupNames, want)
	}
	literal := search(t, &grepConn{out: grepOut("a.txt|1:a5b")}, "a5b", SearchOptions{})
	if g := literal.Files[0].Matches[0].Groups; g != nil || literal.GroupNames != nil {
		t.Errorf("a literal search returns groups %q, names %q", g, literal.GroupNames)
	}
}

func TestSearchInvalidRegexDoesNotCallTheBoard(t *testing.T) {
	conn := &grepConn{}
	if _, err := SearchFiles(context.Background(), conn, searchRoot, "add(", SearchOptions{Regex: true}); err == nil {
		t.Error("want an error for an invalid regex")
	}
	if conn.calls != 0 {
		t.Errorf("the board was called %d times", conn.calls)
	}
}

func TestSearchEmptyQueryDoesNotCallTheBoard(t *testing.T) {
	conn := &grepConn{}
	res := search(t, conn, "", SearchOptions{})
	if conn.calls != 0 || res.Total != 0 || res.Files == nil {
		t.Errorf("calls %d, result %+v", conn.calls, res)
	}
}

// Columns are UTF-16 code units: é is one unit, 😀 is two.
func TestSearchColumnsAreUTF16(t *testing.T) {
	conn := &grepConn{out: grepOut("a.txt|7:é😀 foo foo\r")}
	res := search(t, conn, "foo", SearchOptions{})
	got := occurrences(res)
	if want := []occ{{"a.txt", 7, 4, 7}, {"a.txt", 7, 8, 11}}; !reflect.DeepEqual(got, want) {
		t.Errorf("got %v, want %v", got, want)
	}
	if p := res.Files[0].Matches[0].Preview; p != "é😀 foo foo" {
		t.Errorf("preview %q keeps the \\r or lost text", p)
	}
}

// A regex anchored at the end must match before a CRLF line ending.
func TestSearchCRLFLineEnd(t *testing.T) {
	got := occurrences(search(t, &grepConn{out: grepOut("a.txt|2:end\r")}, "end$", SearchOptions{Regex: true}))
	if want := []occ{{"a.txt", 2, 0, 3}}; !reflect.DeepEqual(got, want) {
		t.Errorf("got %v, want %v", got, want)
	}
}

func TestSearchPreviewOfALongLine(t *testing.T) {
	line := strings.Repeat("x", 5000) + "needle" + strings.Repeat("y", 5000)
	res := search(t, &grepConn{out: grepOut("min.js|1:" + line)}, "needle", SearchOptions{})
	m := res.Files[0].Matches[0]
	if len(m.Preview) > maxPreviewUnits {
		t.Errorf("preview is %d long", len(m.Preview))
	}
	if m.PreviewStart != 5000-previewContextUnits || !strings.HasPrefix(m.Preview[previewContextUnits:], "needle") {
		t.Errorf("previewStart %d, preview %q", m.PreviewStart, m.Preview[:40])
	}
	if m.Start != 5000 || m.End != 5006 {
		t.Errorf("columns %d-%d", m.Start, m.End)
	}
}

func TestSearchIncludeExclude(t *testing.T) {
	out := grepOut(
		"README.md|1:led",
		"bricks/led/README.md|1:led",
		"python/main.py|1:led",
		"sketch/sketch.ino|1:led",
		"sketch/lib/helper.h|1:led",
		"other/sketch/x.h|1:led",
	)
	files := func(opts SearchOptions) []string {
		var got []string
		for _, f := range search(t, &grepConn{out: out}, "led", opts).Files {
			got = append(got, strings.TrimPrefix(f.Path, searchRoot+"/"))
		}
		return got
	}
	all := []string{"README.md", "bricks/led/README.md", "other/sketch/x.h", "python/main.py", "sketch/lib/helper.h", "sketch/sketch.ino"}
	for _, c := range []struct {
		name string
		opts SearchOptions
		want []string
	}{
		{"no filter", SearchOptions{}, all},
		{"blank globs are no filter", SearchOptions{Include: []string{" ", ""}}, all},
		{"**", SearchOptions{Include: []string{"**"}}, all},
		{"*.ino", SearchOptions{Include: []string{"*.ino"}}, []string{"sketch/sketch.ino"}},
		{"a bare folder name at any depth", SearchOptions{Include: []string{"sketch"}}, []string{"other/sketch/x.h", "sketch/lib/helper.h", "sketch/sketch.ino"}},
		{"a path names a folder", SearchOptions{Include: []string{"sketch/lib"}}, []string{"sketch/lib/helper.h"}},
		{"** in a path", SearchOptions{Include: []string{"**/*.h"}}, []string{"other/sketch/x.h", "sketch/lib/helper.h"}},
		{"exclude", SearchOptions{Exclude: []string{"README.md", " bricks"}}, []string{"other/sketch/x.h", "python/main.py", "sketch/lib/helper.h", "sketch/sketch.ino"}},
		{"include and exclude", SearchOptions{Include: []string{"sketch"}, Exclude: []string{"*.h"}}, []string{"sketch/sketch.ino"}},
	} {
		if got := files(c.opts); !reflect.DeepEqual(got, c.want) {
			t.Errorf("%s: got %v, want %v", c.name, got, c.want)
		}
	}
}

func TestSearchCapsTheOccurrences(t *testing.T) {
	var lines []string
	for i := range 600 {
		lines = append(lines, fmt.Sprintf("b.txt|%d:x x", i+1), fmt.Sprintf("a.txt|%d:x", i+1))
	}
	res := search(t, &grepConn{out: grepOut(lines...)}, "x", SearchOptions{})
	if res.Total != MaxSearchResults || !res.Truncated {
		t.Fatalf("total %d, truncated %v", res.Total, res.Truncated)
	}
	n := 0
	for _, f := range res.Files {
		n += len(f.Matches)
	}
	if n != MaxSearchResults || len(res.Files[0].Matches) != 600 || len(res.Files[1].Matches) != 400 {
		t.Errorf("returned %d occurrences, files %d and %d", n, len(res.Files[0].Matches), len(res.Files[1].Matches))
	}

	res = search(t, &grepConn{out: grepOut("a.txt|1:x")}, "x", SearchOptions{})
	if res.Truncated || res.Total != 1 {
		t.Errorf("one match: %+v", res)
	}
}

func TestSearchNoMatchesIsNotAnError(t *testing.T) {
	res := search(t, &grepConn{err: exitErr(t, 1)}, "zzz", SearchOptions{})
	if res.Total != 0 || res.Files == nil {
		t.Errorf("got %+v", res)
	}
}

// stdout and stderr arrive in one stream.
func TestSearchIgnoresStderrLines(t *testing.T) {
	out := "grep: warning: something\n" + grepOut("a.txt|1:foo") + "Connection to board closed.\n"
	got := occurrences(search(t, &grepConn{out: out}, "foo", SearchOptions{}))
	if want := []occ{{"a.txt", 1, 0, 3}}; !reflect.DeepEqual(got, want) {
		t.Errorf("got %v, want %v", got, want)
	}
}

func TestSearchExitTwo(t *testing.T) {
	// An unreadable file among readable ones: the matches still count.
	got := occurrences(search(t, &grepConn{out: grepOut("a.txt|1:foo"), err: exitErr(t, 2)}, "foo", SearchOptions{}))
	if want := []occ{{"a.txt", 1, 0, 3}}; !reflect.DeepEqual(got, want) {
		t.Errorf("got %v, want %v", got, want)
	}
	// A message grep did not suppress is an error.
	_, err := SearchFiles(context.Background(), &grepConn{out: "grep: unmatched parentheses\n", err: exitErr(t, 2)}, searchRoot, "x", SearchOptions{Regex: true})
	if err == nil || !strings.Contains(err.Error(), "unmatched parentheses") {
		t.Errorf("err = %v", err)
	}
}

func TestSearchCancelled(t *testing.T) {
	ctx, cancel := context.WithCancel(context.Background())
	cancel()
	if _, err := SearchFiles(ctx, &grepConn{block: true}, searchRoot, "x", SearchOptions{}); err != ErrSearchCancelled {
		t.Errorf("err = %v, want ErrSearchCancelled", err)
	}
}

// One long line full of matches: the columns must stay right, and the work must stay linear.
func TestSearchLongLineOfMatches(t *testing.T) {
	line := "é😀" + strings.Repeat("e", 200000)
	start := time.Now()
	res := search(t, &grepConn{out: grepOut("min.js|1:" + line)}, "e", SearchOptions{})
	if d := time.Since(start); d > 2*time.Second {
		t.Errorf("took %v", d)
	}
	if res.Total != MaxSearchResults || !res.Truncated {
		t.Fatalf("total %d, truncated %v", res.Total, res.Truncated)
	}
	m := res.Files[0].Matches[999]
	if m.Start != 3+999 || m.End != 3+1000 {
		t.Errorf("columns %d-%d", m.Start, m.End)
	}
	if m.Preview[m.Start-m.PreviewStart:][:1] != "e" || m.PreviewStart != m.Start-previewContextUnits {
		t.Errorf("previewStart %d for column %d", m.PreviewStart, m.Start)
	}
	first := res.Files[0].Matches[0]
	if first.PreviewStart != 0 || first.Preview[:len("é😀e")] != "é😀e" {
		t.Errorf("first preview starts at %d: %q", first.PreviewStart, first.Preview[:10])
	}
}

func TestSearchCancelledWhileCollecting(t *testing.T) {
	ctx, cancel := context.WithCancel(context.Background())
	cancel()
	re, _ := compileSearch("e", SearchOptions{})
	if _, ok := collectMatches(ctx, []grepLine{{file: searchRoot + "/a.txt", line: 1, text: "e"}}, searchRoot, re, SearchOptions{}); ok {
		t.Error("a cancelled search must stop collecting")
	}
}

func TestGrepArgs(t *testing.T) {
	conn := &grepConn{}
	search(t, conn, "-v", SearchOptions{})
	if conn.cmd != "env" || !reflect.DeepEqual(conn.args[:2], []string{"LC_ALL=C.UTF-8", "grep"}) {
		t.Errorf("grep must run with a UTF-8 locale: %q %v", conn.cmd, conn.args)
	}
	n := len(conn.args)
	if n < 4 || !reflect.DeepEqual(conn.args[n-4:], []string{"-e", "-v", "--", searchRoot}) {
		t.Errorf("a query that looks like a flag must follow -e: %v", conn.args)
	}
	for _, want := range []string{"-r", "-n", "-I", "-H", "--null", "-s", "--color=never", "-i", "-F", "--exclude-dir=.cache"} {
		if !contains(conn.args, want) {
			t.Errorf("missing %s in %v", want, conn.args)
		}
	}
	search(t, conn, "x", SearchOptions{MatchCase: true, WholeWord: true})
	if contains(conn.args, "-i") || contains(conn.args, "-w") {
		t.Errorf("match case runs without -i, whole word is checked in Go: %v", conn.args)
	}
}

// The ssh and adb transports join the arguments into one shell command, quoting each with remote.ShellQuote.
// Run that command line through sh: the query must arrive as one literal argument, with nothing executed.
func TestSearchQueryCannotRunShellCode(t *testing.T) {
	marker := t.TempDir() + "/ran"
	for _, query := range []string{
		`'; touch ` + marker + `; echo '`,
		`$(touch ` + marker + `)`,
		"`touch " + marker + "`",
		`" ; touch ` + marker + ` ; "`,
		`a\'b`,
	} {
		conn := &grepConn{}
		search(t, conn, query, SearchOptions{})
		parts := []string{remote.ShellQuote("printf"), remote.ShellQuote(`%s\0`)}
		for _, a := range append([]string{conn.cmd}, conn.args...) {
			parts = append(parts, remote.ShellQuote(a))
		}
		out, err := exec.Command("sh", "-c", strings.Join(parts, " ")).Output()
		if err != nil {
			t.Fatalf("%q: %v", query, err)
		}
		got := strings.Split(strings.TrimSuffix(string(out), "\x00"), "\x00")
		if want := append([]string{conn.cmd}, conn.args...); !reflect.DeepEqual(got, want) {
			t.Errorf("%q arrived as %q", query, got)
		}
		if _, err := exec.Command("test", "-e", marker).Output(); err == nil {
			t.Fatalf("%q ran shell code", query)
		}
	}
}

func contains(s []string, v string) bool {
	for _, x := range s {
		if x == v {
			return true
		}
	}
	return false
}

// fileConn is a board holding files in memory.
type fileConn struct {
	remote.RemoteConn
	files  map[string]string
	writes int
}

func (c *fileConn) Stats(p string) (remote.FileInfo, error) {
	if _, ok := c.files[p]; !ok {
		return remote.FileInfo{}, errors.New("no such file")
	}
	return remote.FileInfo{Name: p}, nil
}
func (c *fileConn) ReadFile(p string) (io.ReadCloser, error) {
	return io.NopCloser(strings.NewReader(c.files[p])), nil
}
func (c *fileConn) WriteFile(r io.Reader, p string) error {
	data, err := io.ReadAll(r)
	c.files[p] = string(data)
	c.writes++
	return err
}

func TestReplaceInFiles(t *testing.T) {
	const a, b = "/apps/demo/a.txt", "/apps/demo/b.txt"
	conn := &fileConn{files: map[string]string{
		a: "foo foo\r\nbar é😀foo\r\nfoo",
		b: "foo\n",
	}}
	results, err := ReplaceInFiles(conn, []FileReplace{
		{Path: a, Replacements: []Replacement{
			{Line: 1, Start: 0, End: 3, Expected: "foo", Text: "x"},
			{Line: 1, Start: 4, End: 7, Expected: "foo", Text: "yy"},
			{Line: 2, Start: 7, End: 10, Expected: "foo", Text: "z"},
			{Line: 3, Start: 0, End: 3, Expected: "foo", Text: ""},
		}},
		{Path: b, Replacements: []Replacement{{Line: 1, Start: 0, End: 3, Expected: "bar", Text: "x"}}},
	})
	if err != nil {
		t.Fatal(err)
	}
	if got, want := conn.files[a], "x yy\r\nbar é😀z\r\n"; got != want {
		t.Errorf("a = %q, want %q", got, want)
	}
	if results[0].Previous != "foo foo\r\nbar é😀foo\r\nfoo" || results[0].Content != conn.files[a] || results[0].Replaced != 4 || results[0].Error != "" {
		t.Errorf("a result %+v", results[0])
	}
	if conn.files[b] != "foo\n" || results[1].Error == "" || results[1].Replaced != 0 || results[1].Previous != "" {
		t.Errorf("b changed since the search: file %q, result %+v", conn.files[b], results[1])
	}
	if conn.writes != 1 {
		t.Errorf("%d writes, want 1", conn.writes)
	}
}

func TestSearchUnsavedBuffersReplaceTheBoardFile(t *testing.T) {
	conn := &grepConn{out: addLines}
	res := search(t, conn, "add", SearchOptions{Buffers: map[string]string{
		searchRoot + "/python/main.py":         "x = 1\nadd()",
		searchRoot + "/python/new.py":          "no match",
		"/home/arduino/ArduinoApps/other/a.py": "add",
	}})
	want := []occ{{"python/main.py", 2, 0, 3}, {"sketch/sketch.ino", 3, 10, 13}}
	if got := occurrences(res); !reflect.DeepEqual(got, want) {
		t.Errorf("got %+v, want %+v", got, want)
	}
}

func TestSearchUnsavedBufferMatchesWhenTheBoardHasNone(t *testing.T) {
	conn := &grepConn{err: exitErr(t, 1)}
	res := search(t, conn, "led", SearchOptions{Buffers: map[string]string{searchRoot + "/a.py": "led"}})
	if got, want := occurrences(res), []occ{{"a.py", 1, 0, 3}}; !reflect.DeepEqual(got, want) {
		t.Errorf("got %+v, want %+v", got, want)
	}
}

func TestSearchUnsavedBufferFollowsIncludeExclude(t *testing.T) {
	conn := &grepConn{err: exitErr(t, 1)}
	res := search(t, conn, "led", SearchOptions{
		Exclude: []string{"a.py"},
		Buffers: map[string]string{searchRoot + "/a.py": "led", searchRoot + "/b.py": "led"},
	})
	if got, want := occurrences(res), []occ{{"b.py", 1, 0, 3}}; !reflect.DeepEqual(got, want) {
		t.Errorf("got %+v, want %+v", got, want)
	}
}

func TestReplaceInFilesOpenBufferIsNotReadOrWritten(t *testing.T) {
	const a = "/apps/demo/a.txt"
	conn := &fileConn{files: map[string]string{a: "on disk"}}
	buffer := "led = 1\nunsaved"
	results, err := ReplaceInFiles(conn, []FileReplace{{
		Path:         a,
		Content:      &buffer,
		Replacements: []Replacement{{Line: 1, Start: 0, End: 3, Expected: "led", Text: "LED"}},
	}})
	if err != nil {
		t.Fatal(err)
	}
	r := results[0]
	if r.Error != "" || r.Previous != buffer || r.Content != "LED = 1\nunsaved" || r.Replaced != 1 {
		t.Errorf("result %+v", r)
	}
	if conn.writes != 0 || conn.files[a] != "on disk" {
		t.Errorf("board file touched: %d writes, %q", conn.writes, conn.files[a])
	}
}

func TestReplaceInFilesOpenBufferNeedsNoBoard(t *testing.T) {
	buffer := "led"
	results, err := ReplaceInFiles(nil, []FileReplace{{
		Path: "/apps/demo/a.txt", Content: &buffer,
		Replacements: []Replacement{{Line: 1, Start: 0, End: 3, Expected: "led", Text: "LED"}},
	}})
	if err != nil || results[0].Content != "LED" {
		t.Errorf("results %+v, err %v", results, err)
	}
	if _, err := ReplaceInFiles(nil, []FileReplace{{Path: "/apps/demo/a.txt"}}); err == nil {
		t.Error("a board file with no connection must fail")
	}
}

func TestApplyReplacementsRefusesBadRanges(t *testing.T) {
	for name, r := range map[string]Replacement{
		"line past the end":     {Line: 3, Start: 0, End: 1, Expected: "a"},
		"column past the \\r":   {Line: 1, Start: 2, End: 4, Expected: "c\r"},
		"inside a surrogate":    {Line: 2, Start: 0, End: 1, Expected: "\xf0"},
		"start after end":       {Line: 1, Start: 2, End: 1, Expected: ""},
		"text no longer there":  {Line: 1, Start: 0, End: 1, Expected: "z"},
		"line zero is no line":  {Line: 0, Start: 0, End: 1, Expected: "a"},
		"negative start column": {Line: 1, Start: -1, End: 1, Expected: "a"},
	} {
		if _, err := applyReplacements("abc\r\n😀", []Replacement{r}); err == nil {
			t.Errorf("%s: want an error", name)
		}
	}
	if _, err := applyReplacements("abc", []Replacement{
		{Line: 1, Start: 0, End: 2, Expected: "ab"}, {Line: 1, Start: 1, End: 3, Expected: "bc"},
	}); err == nil {
		t.Error("overlapping ranges: want an error")
	}
}
