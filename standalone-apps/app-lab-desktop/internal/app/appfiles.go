package app

import (
	"cmp"
	"context"
	"errors"
	"fmt"
	"log/slog"
	"maps"
	"os"
	"path"
	"path/filepath"
	"regexp"
	"slices"
	"strings"
	"time"

	"github.com/arduino/arduino-app-cli/pkg/board/remote"

	"app-lab-desktop/internal/appmirror"
	"app-lab-desktop/internal/arduinoapps"
	"app-lab-desktop/internal/board"
	"app-lab-desktop/internal/fs"
	"app-lab-desktop/internal/lsp"
)

// appAgentRenamedFileEvent tells the FE the agent renamed or moved a file or folder, so its open tabs follow as after a rename in the file tree.
const appAgentRenamedFileEvent = "app:agent-renamed-file"

// errBoardChanged stops a tool that checked one board from changing the next.
var errBoardChanged = errors.New("the board changed during the operation, so nothing was changed")

// RenameAppFile renames a file or folder of a user app on the board, then checks the app out again (see boardmcp.BoardAccess).
func (b boardAccess) RenameAppFile(ctx context.Context, appID, from, to string) (string, error) {
	gen := b.app.boardGeneration()
	appPath, err := b.app.writableAppPath(ctx, appID)
	if err != nil {
		return "", err
	}
	if err := b.app.refuseStaleCheckout(appID, from); err != nil {
		return "", err
	}
	isDir, err := b.app.renameAppPath(appPath, from, to, gen)
	if err != nil {
		return "", err
	}
	// The rename holds the watcher off its paths, as the file tree's does: this event is what moves the open tabs.
	b.app.emit(appAgentRenamedFileEvent, appID, appPath, from, to, isDir)
	refs := staleRefsNote(from, to, b.app.staleRefs(ctx, appPath, from, to, isDir, gen))
	return strings.TrimSpace(b.app.resetCheckout(appID) + " " + refs), nil
}

// DeleteAppFile deletes a file or folder of a user app on the board, then checks the app out again (see boardmcp.BoardAccess).
func (b boardAccess) DeleteAppFile(ctx context.Context, appID, rel string) (string, error) {
	gen := b.app.boardGeneration()
	appPath, err := b.app.writableAppPath(ctx, appID)
	if err != nil {
		return "", err
	}
	if err := b.app.refuseStaleCheckout(appID, rel); err != nil {
		return "", err
	}
	if err := b.app.deleteAppPath(appPath, rel, gen); err != nil {
		return "", err
	}
	return b.app.resetCheckout(appID), nil
}

// boardGeneration reads the counter a board switch bumps.
func (a *App) boardGeneration() uint64 {
	a.checkoutMu.Lock()
	defer a.checkoutMu.Unlock()
	return a.boardGen
}

// writableAppPath resolves a user app's folder on the board, refusing an app whose files are read-only.
func (a *App) writableAppPath(ctx context.Context, appID string) (string, error) {
	orchestratorURL, err := a.InferOrchestratorURL()
	if err != nil {
		return "", err
	}
	target, err := arduinoapps.ResolveApp(ctx, orchestratorURL, appID)
	if err != nil {
		return "", err
	}
	if target.ReadOnly {
		return "", fmt.Errorf("this app is read-only: its files on the board cannot be changed. To change them, apps_clone it and change the copy")
	}
	return target.Path, nil
}

// renameAppPath renames or moves a file or folder inside the app folder at appPath; from and to are relative to it.
func (a *App) renameAppPath(appPath, from, to string, gen uint64) (isDir bool, err error) {
	conn := a.boardConn()
	if conn == nil {
		return false, fmt.Errorf("no board connected")
	}
	src, _, err := appEntry(conn, appPath, from, "")
	if err != nil {
		return false, err
	}
	if src == nil {
		return false, fmt.Errorf("%s does not exist in this app", from)
	}
	dst, parentExists, err := appEntry(conn, appPath, to, from)
	if err != nil {
		return false, err
	}
	// mv -n would move the source into an existing folder, and skip an existing file without an error.
	if dst != nil {
		return false, fmt.Errorf("%s already exists in this app: ask the user for another name, or whether to delete it first", to)
	}
	if a.boardChanged(gen) {
		return false, errBoardChanged
	}
	// mv needs the destination folder; the watcher shows a new one in the tree.
	if !parentExists {
		if err := a.CreateFolder(path.Join(appPath, path.Dir(to)), false); err != nil {
			return false, err
		}
	}
	fromAbs, toAbs := path.Join(appPath, from), path.Join(appPath, to)
	inode, err := boardInode(conn, fromAbs)
	if err != nil {
		return false, err
	}
	moveErr := a.moveOnBoard(conn, fromAbs, toAbs)
	// A rename keeps the inode, so the destination says whether the source moved, even if an editor save has recreated the source since.
	at, err := boardInode(conn, toAbs)
	if err != nil {
		if moveErr != nil {
			return false, moveErr
		}
		return false, fmt.Errorf("could not check that %s was renamed: %w", from, err)
	}
	// mv -n leaves a taken name alone: GNU mv 9.2 to 9.4 then fail, the other versions skip without an error.
	if at != inode {
		return false, fmt.Errorf("%s already exists in this app: ask the user for another name, or whether to delete it first", to)
	}
	// The editor's language servers read a copy of the open app, which no watcher event updates after a move.
	if !board.IsSBC() && a.watcher != nil && a.watcher.WatchesApp(appPath) {
		lsp.RenameWorkspacePath(fromAbs, toAbs)
	}
	return src.IsDir, nil
}

// moveTimeout bounds a stuck adb or local command (SSH ignores the context); the mv itself only rewrites directory entries.
const moveTimeout = time.Minute

// moveOnBoard is one mv, not the file tree's RenameFolder: its copy then delete can lose files, and an editor save that lands mid-copy.
func (a *App) moveOnBoard(conn remote.RemoteConn, fromAbs, toAbs string) error {
	// Held as the file tree holds them, so the watcher does not close the tabs the rename event moves.
	a.suppressHold(fromAbs, toAbs)
	defer a.suppressRelease(fromAbs, toAbs)
	ctx, cancel := context.WithTimeout(context.Background(), moveTimeout)
	defer cancel()
	// -n: a name the listing misread as free is never replaced.
	if out, err := conn.GetCmd("mv", "-n", "--", fromAbs, toAbs).Output(ctx); err != nil {
		return fmt.Errorf("could not rename %s: %w: %s", path.Base(fromAbs), err, strings.TrimSpace(string(out)))
	}
	return nil
}

// boardInode reads the inode of a board path, which a rename keeps and a new file does not.
func boardInode(conn remote.RemoteConn, abs string) (string, error) {
	ctx, cancel := context.WithTimeout(context.Background(), moveTimeout)
	defer cancel()
	out, err := conn.GetCmd("ls", "-di", "--", abs).Output(ctx)
	if err == nil {
		// adb mixes its own notices, such as a daemon restart, into the output.
		for _, line := range strings.Split(string(out), "\n") {
			if fields := strings.Fields(line); len(fields) > 1 && strings.Trim(fields[0], "0123456789") == "" {
				return fields[0], nil
			}
		}
	}
	return "", fmt.Errorf("could not read %s on the board: %v: %s", path.Base(abs), err, strings.TrimSpace(string(out)))
}

// maxStaleRefs bounds the lines a rename reports, so a name used everywhere does not flood the agent's context.
const maxStaleRefs = 20

// maxGrepLines bounds the lines grep reads per file: a data file can repeat a short name, such as data, on every line.
const maxGrepLines = 1000

// staleRefs lists the app's text lines that still name a renamed path: a rename changes no file content, so each one now points nowhere.
func (a *App) staleRefs(ctx context.Context, appPath, from, to string, isDir bool, gen uint64) []string {
	conn := a.boardConn()
	if conn == nil || a.boardChanged(gen) {
		return nil
	}
	ctx, cancel := context.WithTimeout(ctx, moveTimeout)
	defer cancel()
	grep := func(root string, patterns ...string) string {
		args := []string{"-rnHI", "--null", "-F", "-m", fmt.Sprint(maxGrepLines), "--exclude-dir=.cache", "--exclude-dir=.git", "--exclude-dir=node_modules", "--exclude=*.min.js", "--exclude=*.map"}
		for _, p := range patterns {
			args = append(args, "-e", p)
		}
		// grep exits 1 when nothing matches, and a search that fails only loses the hint.
		out, _ := conn.GetCmd("grep", append(args, "--", root)...).Output(ctx)
		return string(out)
	}
	name := path.Base(from)
	module, isModule := strings.CutSuffix(name, ".py")
	patterns := []string{name}
	if isModule {
		patterns = append(patterns, module)
	}
	out := grep(appPath, patterns...)
	// A folder without Python files is no package: "import json" still finds the standard library.
	pkg := isDir && strings.HasPrefix(from, "python/") && hasPython(ctx, conn, path.Join(appPath, to))
	var moved []string
	if (pkg || isModule && !isDir) && path.Dir(from) != path.Dir(to) {
		moved = movedImportRefs(grep(path.Join(appPath, to), "from ."), appPath, from, to)
	}
	// After a board switch the lines may name another board's files.
	if a.boardChanged(gen) {
		return nil
	}
	refs := matchStaleRefs(out, appPath, from, to, isDir, pkg)
	seen := map[string]bool{}
	for _, r := range refs {
		loc, _, _ := strings.Cut(r, " ")
		seen[loc] = true
	}
	for _, r := range moved {
		if loc, _, _ := strings.Cut(r, " "); !seen[loc] {
			refs = append(refs, r)
		}
	}
	return refs
}

// hasPython tells whether a folder on the board holds a Python file at any depth.
func hasPython(ctx context.Context, conn remote.RemoteConn, dir string) bool {
	out, _ := conn.GetCmd("find", dir, "-name", "*.py", "-print", "-quit").Output(ctx)
	for _, line := range strings.Split(string(out), "\n") {
		if strings.HasSuffix(strings.TrimSpace(line), ".py") {
			return true
		}
	}
	return false
}

// grepHit is one line grep found: its file relative to the app, its number and its text.
type grepHit struct{ rel, line, text string }

// grepHits splits grep output (path NUL line:text) into the lines of files inside the app at appPath.
func grepHits(grepOut, appPath string) []grepHit {
	var hits []grepHit
	for _, h := range strings.Split(grepOut, "\n") {
		file, rest, ok := strings.Cut(h, "\x00")
		if !ok {
			continue // adb mixes its own notices, such as a daemon restart, into the output
		}
		rel, inApp := strings.CutPrefix(file, strings.TrimSuffix(appPath, "/")+"/")
		line, text, ok := strings.Cut(rest, ":")
		if inApp && ok {
			hits = append(hits, grepHit{rel, line, text})
		}
	}
	return hits
}

// matchStaleRefs keeps the grep hits naming from as their file writes it, with that name and its new form: the app path alone is not in the file. pkg tells that the folder from is a Python package.
func matchStaleRefs(grepOut, appPath, from, to string, isDir, pkg bool) []string {
	tail := `(?:$|[^\w.\-])`
	if isDir {
		// A folder is followed by a path or ends a string: "<img " or "<p>img<" is not a path to img.
		tail = "(?:$|[/'\"`])"
	}
	hits := grepHits(grepOut, appPath)
	var imports map[int]pyRef
	var uses map[string][]pyUse
	if pkg || !isDir && strings.HasSuffix(from, ".py") {
		imports, uses = pythonRefs(hits, from, to, isDir)
	}
	byDir := map[string]*dirRefs{}
	var refs []string
	for i, h := range hits {
		dir := path.Dir(h.rel)
		d := byDir[dir]
		if d == nil {
			d = newDirRefs(dir, from, to, tail)
			byDir[dir] = d
		}
		if name, ok := pathRef(d.re, h.text, h.rel, isDir); ok {
			refs = append(refs, fmt.Sprintf("%s:%s (%s → %s)", h.rel, h.line, name, d.now[name]))
		} else if r, ok := imports[i]; ok {
			refs = append(refs, fmt.Sprintf("%s:%s (%s → %s)", h.rel, h.line, r.written, r.now))
		} else {
			for _, u := range uses[h.rel] {
				if u.re.MatchString(h.text) {
					refs = append(refs, fmt.Sprintf("%s:%s (%s → %s)", h.rel, h.line, u.name, u.now))
					break
				}
			}
		}
	}
	return refs
}

// dirRefs holds the ways a file in one folder writes from, each with the form that names to.
type dirRefs struct {
	re  *regexp.Regexp
	now map[string]string
}

func newDirRefs(dir, from, to, tail string) *dirRefs {
	d := &dirRefs{now: map[string]string{}}
	var names []string
	add := func(name, now string) {
		if _, ok := d.now[name]; !ok {
			names = append(names, regexp.QuoteMeta(name))
			d.now[name] = now
		}
	}
	add(from, to)
	add(relFromDir(dir, from), relFromDir(dir, to))
	// The web UI serves assets/ as the site root, so its pages can write /img for assets/img.
	if web, ok := strings.CutPrefix(from, "assets/"); ok && (dir == "assets" || strings.HasPrefix(dir, "assets/")) {
		webTo := to
		if w, ok := strings.CutPrefix(to, "assets/"); ok {
			webTo = "/" + w
		}
		add("/"+web, webTo)
	}
	// "other/img/" names another folder; "./img/", "/img/" and "img/" name this one.
	d.re = regexp.MustCompile(`(?:^|[^\w.\-/]|(?:^|[^\w.\-])\.?/)(` + strings.Join(names, "|") + `)` + tail)
	return d
}

// pathRef returns the first name re finds as a path; a folder name without "/" also ends tags, keys and variables ("img", return data), so it needs a "/" next to it or a Python path around it.
func pathRef(re *regexp.Regexp, text, file string, isDir bool) (string, bool) {
	py := strings.HasSuffix(file, ".py")
	for _, m := range re.FindAllStringSubmatchIndex(text, -1) {
		name, before, after := text[m[2]:m[3]], text[:m[2]], text[m[3]:]
		// A path that starts with "/" is absolute: a page names it by its web form, and in Python it is a route or a path outside the app.
		if b, ok := strings.CutSuffix(before, "/"); ok && !strings.HasSuffix(b, ".") && (strings.HasPrefix(file, "assets/") || py && (b == "" || strings.ContainsAny(b[len(b)-1:], `"'`))) {
			continue
		}
		if !isDir || strings.Contains(name, "/") || strings.HasSuffix(before, "/") || strings.HasPrefix(after, "/") ||
			py && (pyPathPiece(before) || wholeString(before, after) && pyNamesPath(text)) {
			return name, true
		}
	}
	return "", false
}

// pyAfterPathCall tells whether rest ends with a path call and a comma, outside any other call: a path call split over lines puts its pieces side by side, as in os.path.dirname(__file__), "data".
func pyAfterPathCall(rest string) bool {
	rest, ok := strings.CutSuffix(strings.TrimRight(rest, " \t"), ",")
	if rest = strings.TrimRight(rest, " \t"); !ok || !strings.HasSuffix(rest, ")") {
		return false
	}
	depth := 0
	for i := len(rest) - 1; i >= 0; i-- {
		switch rest[i] {
		case ')':
			depth++
		case '(':
			if depth--; depth == 0 {
				for _, call := range pyPathCall.FindAllStringIndex(rest[:i+1], -1) {
					if call[1] == i+1 {
						return strings.Count(rest[:call[0]], "(") == strings.Count(rest[:call[0]], ")")
					}
				}
				return false
			}
		}
	}
	return false
}

// wholeString tells whether a name fills a quoted string: "data", not "data.csv".
func wholeString(before, after string) bool {
	return before != "" && after != "" && strings.ContainsAny(before[len(before)-1:], `"'`) && after[0] == before[len(before)-1]
}

var pyPathWord = regexp.MustCompile(`(?i)path|dir|folder`)

// pyNamesPath tells whether a Python line names a path outside its path calls, as DATA_DIR = "data" and folder="data" do.
func pyNamesPath(text string) bool {
	b := []byte(text)
	for _, call := range pyPathCall.FindAllStringIndex(text, -1) {
		depth, end := 1, call[1]
		for ; end < len(b) && depth > 0; end++ {
			switch b[end] {
			case '(':
				depth++
			case ')':
				depth--
			}
		}
		for i := call[0]; i < end; i++ {
			b[i] = ' '
		}
	}
	return pyPathWord.Match(b)
}

var pyPathCall = regexp.MustCompile(`(?:\w*Path|\.joinpath|\bos\.path\.\w+|\bpath\.join|\bos\.(?:listdir|makedirs|mkdir|scandir|walk|chdir|rmdir)|\bshutil\.\w+|\bsys\.path\.\w+)\(`)

// pyPathPiece tells whether the string opening at the end of before is a piece of a Python path: after "/", or an argument of a pathlib, os.path, os, shutil or sys.path call.
func pyPathPiece(before string) bool {
	rest, ok := strings.CutSuffix(before, `"`)
	if !ok {
		if rest, ok = strings.CutSuffix(before, "'"); !ok {
			return false
		}
	}
	if strings.HasSuffix(strings.TrimRight(rest, " \t"), "/") || pyAfterPathCall(rest) {
		return true
	}
	for _, call := range pyPathCall.FindAllStringIndex(rest, -1) {
		depth := 1
		for _, r := range rest[call[1]:] {
			switch r {
			case '(':
				depth++
			case ')':
				depth--
			}
			if depth == 0 {
				break
			}
		}
		if depth > 0 {
			return true
		}
	}
	return false
}

var (
	pyImportRe     = regexp.MustCompile(`^import\s(.*)`)
	pyFromImportRe = regexp.MustCompile(`^from\b\s*([\w.\s]*?)\s*\bimport\b(.*)`)
)

// pyUse is a name a Python file uses the renamed module by, as module.attr, with the name to write now.
type pyUse struct {
	re        *regexp.Regexp
	name, now string
}

// pythonRefs finds the hits that import the renamed module or package, and the names each file then uses it by: an import without "as" binds one.
func pythonRefs(hits []grepHit, from, to string, isDir bool) (map[int]pyRef, map[string][]pyUse) {
	imports, uses := map[int]pyRef{}, map[string][]pyUse{}
	for i, h := range hits {
		if !strings.HasSuffix(h.rel, ".py") {
			continue
		}
		r, ok := pythonImportRef(h.text, h.rel, from, to, isDir)
		if !ok {
			continue
		}
		imports[i] = r
		if r.use != "" && !slices.ContainsFunc(uses[h.rel], func(u pyUse) bool { return u.name == r.use }) {
			// After a quote or a path separator the name is text, as in "config.json".
			uses[h.rel] = append(uses[h.rel], pyUse{regexp.MustCompile(`(?:^|[^\w.'"/\\-])` + regexp.QuoteMeta(r.use) + `\.[A-Za-z_]`), r.use, r.useNow})
		}
	}
	return imports, uses
}

// pyRef is an import of the renamed module or package: what its line writes and what to write now, and the name the rest of the file uses the module by when that name changes too.
type pyRef struct{ written, now, use, useNow string }

// pythonImportRef finds the module or package from in an import line of importer.
func pythonImportRef(text, importer, from, to string, isDir bool) (pyRef, bool) {
	old, ok := pythonModule(importer, from)
	if !ok {
		return pyRef{}, false
	}
	now, ok := pythonModule(importer, to)
	if !ok || !isDir && !strings.HasSuffix(to, ".py") {
		now = ""
	}
	self, _ := pythonModule(importer, importer)
	pkg, _ := splitModule(self)
	oldPkg, oldName := splitModule(old)
	newPkg, newName := splitModule(now)
	text, _, _ = strings.Cut(text, "#")
	for _, stmt := range strings.Split(text, ";") {
		stmt = strings.TrimSpace(stmt)
		if m := pyImportRe.FindStringSubmatch(stmt); m != nil {
			for _, it := range importItems(m[1]) {
				if inModule(it.name, old) {
					r := pyRef{written: old, now: cmp.Or(now, to)}
					// "import lib.utils" binds lib, and the code then writes lib.utils.x.
					if it.alias == "" && now != "" {
						r.use, r.useNow = old, now
					}
					return r, true
				}
			}
		} else if m := pyFromImportRe.FindStringSubmatch(stmt); m != nil {
			written := strings.Join(strings.Fields(m[1]), "")
			base, anchor, ok := resolveFrom(written, pkg)
			if !ok {
				continue
			}
			if inModule(base, old) {
				dots := written[:len(written)-len(strings.TrimLeft(written, "."))]
				if dots == "" {
					return pyRef{written: old, now: cmp.Or(now, to)}, true
				}
				newBase := ""
				if now != "" {
					newBase = now + base[len(old):]
				}
				// A relative import stays relative while the module stays inside the package its dots name.
				if rest, ok := strings.CutPrefix(newBase, anchor+"."); ok {
					return pyRef{written: written, now: dots + rest}, true
				}
				return pyRef{written: written, now: cmp.Or(newBase, to)}, true
			}
			if base == oldPkg {
				for _, it := range importItems(m[2]) {
					if it.name != oldName {
						continue
					}
					// "from lib import utils" writes only the module's own name, the one part that changes while it stays in lib.
					r := pyRef{written: old, now: cmp.Or(now, to)}
					if now != "" && newPkg == oldPkg {
						r.written, r.now = oldName, newName
					}
					if it.alias == "" && now != "" && newName != oldName {
						r.use, r.useNow = oldName, newName
					}
					return r, true
				}
			}
		}
	}
	return pyRef{}, false
}

// inModule tells whether module is old or a module inside the package old.
func inModule(module, old string) bool {
	return module == old || strings.HasPrefix(module, old+".")
}

// movedImportRefs finds the relative imports in what moved from from to to that now name another module, since their dots count from the new folder: they get the absolute name.
func movedImportRefs(grepOut, appPath, from, to string) []string {
	var refs []string
	for _, h := range grepHits(grepOut, appPath) {
		rest, ok := strings.CutPrefix(h.rel, to)
		if !ok || !strings.HasSuffix(h.rel, ".py") {
			continue
		}
		oldFile := from + rest
		root, ok1 := pythonModule(oldFile, from)
		oldSelf, ok2 := pythonModule(oldFile, oldFile)
		newSelf, ok3 := pythonModule(h.rel, h.rel)
		if !ok1 || !ok2 || !ok3 {
			continue
		}
		oldPkg, _ := splitModule(oldSelf)
		newPkg, _ := splitModule(newSelf)
		text, _, _ := strings.Cut(h.text, "#")
		for _, stmt := range strings.Split(text, ";") {
			m := pyFromImportRe.FindStringSubmatch(strings.TrimSpace(stmt))
			if m == nil {
				continue
			}
			written := strings.Join(strings.Fields(m[1]), "")
			was, _, ok := resolveFrom(written, oldPkg)
			// What moved along still sits where the dots point.
			if !ok || !strings.HasPrefix(written, ".") || inModule(was, root) {
				continue
			}
			if now, _, ok := resolveFrom(written, newPkg); !ok || now != was {
				refs = append(refs, fmt.Sprintf("%s:%s (%s → %s)", h.rel, h.line, written, was))
				break
			}
		}
	}
	return refs
}

// resolveFrom names the module written after "from" in package pkg from the import root, with the package its dots stand for: "..utils" in lib.sub is lib.utils, at lib.
func resolveFrom(written, pkg string) (string, string, bool) {
	rest := strings.TrimLeft(written, ".")
	dots := len(written) - len(rest)
	if dots == 0 {
		return rest, "", rest != ""
	}
	parts := strings.Split(pkg, ".")
	// Python refuses dots that climb above the import root.
	if pkg == "" || dots > len(parts) {
		return "", "", false
	}
	anchor := strings.Join(parts[:len(parts)-dots+1], ".")
	if rest == "" {
		return anchor, anchor, true
	}
	return anchor + "." + rest, anchor, true
}

type pyItem struct{ name, alias string }

// importItems lists what an import list names, each with the alias it is bound to: "(a.b as c, d)" gives a.b as c, and d.
func importItems(list string) []pyItem {
	var items []pyItem
	for _, item := range strings.FieldsFunc(list, func(r rune) bool { return r == ',' || r == '(' || r == ')' }) {
		if f := strings.Fields(item); len(f) > 0 {
			it := pyItem{name: f[0]}
			if len(f) == 3 && f[1] == "as" {
				it.alias = f[2]
			}
			items = append(items, it)
		}
	}
	return items
}

// splitModule splits a dotted module name into its package and its own name: lib.utils gives lib and utils.
func splitModule(module string) (string, string) {
	if i := strings.LastIndexByte(module, '.'); i >= 0 {
		return module[:i], module[i+1:]
	}
	return "", module
}

// pythonModule writes file as an import in importer names it: from python/, where App Lab runs main.py, or from importer's folder outside it.
func pythonModule(importer, file string) (string, bool) {
	root := path.Dir(importer)
	if strings.HasPrefix(importer, "python/") {
		root = "python"
	}
	rel := relFromDir(root, strings.TrimSuffix(file, ".py"))
	if strings.HasPrefix(rel, "../") {
		return "", false
	}
	return strings.ReplaceAll(rel, "/", "."), true
}

// relFromDir writes target as a file in dir would, e.g. ../assets/img from python for assets/img.
func relFromDir(dir, target string) string {
	if dir == "." {
		return target
	}
	d, t := strings.Split(dir, "/"), strings.Split(target, "/")
	i := 0
	for i < len(d) && i < len(t)-1 && d[i] == t[i] {
		i++
	}
	return strings.Repeat("../", len(d)-i) + strings.Join(t[i:], "/")
}

// staleRefsNote asks the agent to update what still names the old path, since no tool rewrites file content on a rename.
func staleRefsNote(from, to string, refs []string) string {
	if len(refs) == 0 {
		return ""
	}
	more := ""
	if len(refs) > maxStaleRefs {
		more = fmt.Sprintf(" and %d more", len(refs)-maxStaleRefs)
		refs = refs[:maxStaleRefs]
	}
	return fmt.Sprintf("These lines still point to %s, now %s. Edit each one yourself before you reply, replacing what it writes, or the app breaks: %s%s.", from, to, strings.Join(refs, ", "), more)
}

// deleteAppPath deletes a file or folder inside the app folder at appPath; the watcher closes its tabs and updates the open app's LSP copy.
func (a *App) deleteAppPath(appPath, rel string, gen uint64) error {
	conn := a.boardConn()
	if conn == nil {
		return fmt.Errorf("no board connected")
	}
	entry, _, err := appEntry(conn, appPath, rel, "")
	if err != nil {
		return err
	}
	if entry == nil {
		return fmt.Errorf("%s does not exist in this app", rel)
	}
	if a.boardChanged(gen) {
		return errBoardChanged
	}
	// The board side of the file tree's RemoveFile: its LSP step would delete the open app's file at the same path, whatever app this is.
	return conn.Remove(path.Join(appPath, rel))
}

// appEntry walks rel through the app folder one listing at a time (file -L calls a folder whose name holds ':' a file), returning the entry or nil, and whether its folder exists.
func appEntry(conn remote.RemoteConn, appPath, rel, source string) (*remote.FileInfo, bool, error) {
	dir, walked := appPath, ""
	parts := strings.Split(rel, "/")
	for i, name := range parts {
		entries, err := fs.ListConnEntries(conn, dir)
		if err != nil {
			return nil, false, err
		}
		walked = path.Join(walked, name)
		entry := findEntry(entries, name)
		if entry == nil {
			if clash := caseTwin(entries, name, path.Dir(walked), source); clash != "" {
				return nil, false, fmt.Errorf("%s differs only in letter case from %s, and a checkout on macOS or Windows cannot tell them apart: pick another name", walked, clash)
			}
			return nil, i == len(parts)-1, nil
		}
		if i == len(parts)-1 {
			return entry, true, nil
		}
		// mv and rm act on a symlink itself, but a path through one would act wherever it points.
		if entry.IsSymlink {
			return nil, false, fmt.Errorf("%s is a symbolic link, and these tools do not follow links: it could lead outside the app", walked)
		}
		if !entry.IsDir {
			return nil, false, fmt.Errorf("%s is a file, not a folder", walked)
		}
		dir = path.Join(dir, name)
	}
	return nil, false, nil
}

func findEntry(entries []remote.FileInfo, name string) *remote.FileInfo {
	for i := range entries {
		if entries[i].Name == name {
			return &entries[i]
		}
	}
	return nil
}

// caseTwin names the entry a new name differs from only in letter case, other than the rename's own source; "" when source is empty, which a walk to an existing path passes.
func caseTwin(entries []remote.FileInfo, name, dir, source string) string {
	if source == "" {
		return ""
	}
	for _, e := range entries {
		if twin := path.Join(dir, e.Name); strings.EqualFold(e.Name, name) && twin != source {
			return twin
		}
	}
	return ""
}

// refuseStaleCheckout stops a tool when a checkout an earlier run left on disk holds the path: deleting it there may lose edits, keeping it would push them back.
func (a *App) refuseStaleCheckout(appID, rel string) error {
	a.checkoutMu.Lock()
	_, tracked := a.checkedOut[appID]
	a.checkoutMu.Unlock()
	dir := a.workspaceMirrorDir(appID)
	if tracked || dir == "" {
		return nil
	}
	if _, err := os.Lstat(filepath.Join(dir, filepath.FromSlash(rel))); err != nil {
		return nil
	}
	return fmt.Errorf("a local copy of this app from an earlier session still holds %s: call apps_checkout for this app first, then try again", rel)
}

// resetCheckout swaps a fresh checkout in after a tool renamed or deleted files on the board, unless the old one holds changes the board lacks.
func (a *App) resetCheckout(appID string) string {
	a.checkoutMu.Lock()
	c, tracked := a.checkedOut[appID]
	gen := a.boardGen
	a.checkoutMu.Unlock()
	if !tracked {
		return ""
	}
	// Filled beside the old checkout, which stays tracked meanwhile: a sync walking that one still finds every file it knows.
	stamp := fmt.Sprintf(".%s-%d", filepath.Base(c.mirror), time.Now().UnixNano())
	fresh, aside := filepath.Join(filepath.Dir(c.mirror), stamp+".new"), filepath.Join(filepath.Dir(c.mirror), stamp+".old")
	err := os.MkdirAll(fresh, 0o755)
	var hashes map[string]string
	if err == nil {
		hashes, err = appmirror.Populate(boardFiles{app: a}, c.appPath, fresh)
	}
	if err == nil {
		lock := a.checkoutLock(appID)
		lock.Lock()
		err = a.swapInCheckout(appID, c, fresh, aside, gen, hashes)
		lock.Unlock()
	}
	if err != nil {
		_ = os.RemoveAll(fresh)
		return fmt.Sprintf("Your checkout of this app could not be refreshed (%v): call apps_checkout before you edit its files.", err)
	}
	a.clearConflictIssue(appID)
	return "Your checkout of this app was refreshed from the board: read a file again before you edit it."
}

// swapInCheckout replaces the old checkout and its baseline with the fresh ones; the caller holds the app's checkout lock, so no sync is walking either folder.
func (a *App) swapInCheckout(appID string, old checkedApp, fresh, aside string, gen uint64, hashes map[string]string) error {
	a.checkoutMu.Lock()
	cur, tracked := a.checkedOut[appID]
	a.checkoutMu.Unlock()
	// A sync or a checkout since the fill began may have changed what the fresh copy should hold.
	if !tracked || cur.mirror != old.mirror || !maps.Equal(cur.hashes, old.hashes) || a.boardChanged(gen) {
		return errors.New("the checkout or the board changed meanwhile")
	}
	// An edit, a new file or a deletion that no sync pushed yet, from any session, would go with the old folder.
	if !appmirror.MatchesBaseline(cur.mirror, cur.hashes) {
		return errors.New("the checkout holds changes the board does not have yet")
	}
	swapStart := time.Now()
	if err := os.Rename(old.mirror, aside); err != nil {
		return err
	}
	if err := os.Rename(fresh, old.mirror); err != nil {
		if rerr := os.Rename(aside, old.mirror); rerr != nil {
			// Something created the folder again meanwhile: tracked like a reattached checkout, a sync only pushes newer writes and deletes nothing.
			a.checkoutMu.Lock()
			if a.boardGen == gen {
				a.checkedOut[appID] = checkedApp{appPath: old.appPath, mirror: old.mirror, baseline: swapStart, hashes: map[string]string{}}
			}
			a.checkoutMu.Unlock()
			slog.Warn("agent mirror reset could not put the old checkout back", "path", aside, "err", rerr)
		}
		return err
	}
	keepParkedCopies(aside, old.mirror)
	// A dot folder left behind is never synced, and ghost detection skips it.
	if err := os.RemoveAll(aside); err != nil {
		slog.Warn("agent mirror left an old checkout behind", "path", aside, "err", err)
	}
	a.checkoutMu.Lock()
	if a.boardGen == gen {
		a.checkedOut[appID] = checkedApp{appPath: old.appPath, mirror: old.mirror, baseline: time.Now(), hashes: hashes, baselined: true}
	}
	a.checkoutMu.Unlock()
	return nil
}

// keepParkedCopies moves the conflict copies the agent was told to re-apply into the fresh checkout.
func keepParkedCopies(oldRoot, newRoot string) {
	_ = filepath.WalkDir(oldRoot, func(p string, d os.DirEntry, err error) error {
		if err != nil || d.IsDir() || !strings.HasSuffix(d.Name(), appmirror.ParkedSuffix) {
			return nil
		}
		rel, err := filepath.Rel(oldRoot, p)
		if err != nil {
			return nil
		}
		dst := filepath.Join(newRoot, rel)
		if os.MkdirAll(filepath.Dir(dst), 0o755) == nil {
			_ = os.Rename(p, dst)
		}
		return nil
	})
}
