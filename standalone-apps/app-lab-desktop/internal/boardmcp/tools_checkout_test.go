package boardmcp

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

// checkoutTree builds root/b__app with one source file, a secret outside root, and two symlinks pointing at it.
func checkoutTree(t *testing.T) (root, outside string) {
	t.Helper()
	root, outside = t.TempDir(), t.TempDir()
	mustWrite(t, filepath.Join(outside, "secret.txt"), "TOKEN=hunter2\n")
	mustWrite(t, filepath.Join(root, "b__app", "python", "main.py"), "import time\nprint('one')\nprint('two')\n")
	mustWrite(t, filepath.Join(root, ".codex", "config.toml"), "print = 'not app code'\n")
	if err := os.Symlink(filepath.Join(outside, "secret.txt"), filepath.Join(root, "b__app", "link.txt")); err != nil {
		t.Skipf("no symlinks here: %v", err)
	}
	if err := os.Symlink(outside, filepath.Join(root, "b__app", "linkdir")); err != nil {
		t.Skipf("no symlinks here: %v", err)
	}
	return root, outside
}

func mustWrite(t *testing.T, path, data string) {
	t.Helper()
	if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(path, []byte(data), 0o644); err != nil {
		t.Fatal(err)
	}
}

// The path comes from the model: no "..", absolute path or symlink may take a read outside the checkouts.
func TestCheckoutToolsReadNothingOutsideTheCheckouts(t *testing.T) {
	root, outside := checkoutTree(t)
	for _, p := range []string{"", ".", "b__app/python/main.py", filepath.Join(root, "b__app", "python", "main.py")} {
		if _, err := checkoutPath(root, p); err != nil {
			t.Errorf("checkoutPath(%q): %v", p, err)
		}
	}
	for _, p := range []string{
		"..", "../" + filepath.Base(outside) + "/secret.txt", filepath.Join(outside, "secret.txt"),
		"b__app/link.txt", "b__app/linkdir/secret.txt", "b__app/../../" + filepath.Base(outside),
	} {
		if got, err := checkoutPath(root, p); err == nil {
			t.Errorf("checkoutPath(%q) = %q, want a refusal", p, got)
		}
	}
	if out, err := searchCheckouts(root, "", "hunter2", ""); err != nil || strings.Contains(out, "hunter2") {
		t.Errorf("a search followed a symlink out of the checkouts: %q, %v", out, err)
	}
	if out, err := searchCheckouts(root, "", "print", ""); err != nil || strings.Contains(out, ".codex") || !strings.Contains(out, "b__app/python/main.py:2: print('one')") {
		t.Errorf("search = %q, %v: want the app's lines and nothing from App Lab's own folders", out, err)
	}
}

func TestCheckoutReadPagesByLine(t *testing.T) {
	root, _ := checkoutTree(t)
	out, err := readCheckoutFile(root, "b__app/python/main.py", 2, 1)
	if err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(out, "     2\tprint('one')") || strings.Contains(out, "print('two')") || !strings.Contains(out, "lines 2-2 of 3") {
		t.Errorf("read = %q", out)
	}
	if _, err := readCheckoutFile(root, "b__app", 0, 0); err == nil {
		t.Error("a folder was read as a file")
	}
	mustWrite(t, filepath.Join(root, "b__app", "assets", "icon.bin"), "PNG\x00\x01")
	if out, err := readCheckoutFile(root, "b__app/assets/icon.bin", 0, 0); err != nil || !strings.Contains(out, "binary") {
		t.Errorf("binary file = %q, %v", out, err)
	}
}

// Matches come in the order the files are walked and, within a file, by line number.
func TestCheckoutSearchKeepsLineOrder(t *testing.T) {
	root := t.TempDir()
	lines := []string{"import time", "print('two')", "x", "x", "x", "x", "x", "x", "x", "print('ten')"}
	mustWrite(t, filepath.Join(root, "b__app", "python", "main.py"), strings.Join(lines, "\n")+"\n")
	mustWrite(t, filepath.Join(root, "b__app", "python", "util.py"), "print('util')\n")
	want := "b__app/python/main.py:2: print('two')\nb__app/python/main.py:10: print('ten')\nb__app/python/util.py:1: print('util')\n"
	if out, err := searchCheckouts(root, "", "print", ""); err != nil || out != want {
		t.Errorf("search = %q, %v; want %q", out, err, want)
	}
}
