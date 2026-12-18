package app

import (
	"context"
	"errors"
	"io"
	"testing"
	"time"

	"github.com/arduino/arduino-app-cli/pkg/board/remote"

	"app-lab-desktop/internal/board"
	appcontext "app-lab-desktop/internal/context"
	"app-lab-desktop/internal/fs"
)

// searchConn blocks its first grep until the search is cancelled and answers the later ones at once.
type searchConn struct {
	remote.RemoteConn
	started chan struct{}
	calls   int
}

func (c *searchConn) GetCmd(string, ...string) remote.Cmder {
	c.calls++
	return searchCmd{c: c, first: c.calls == 1}
}

type searchCmd struct {
	c     *searchConn
	first bool
}

func (s searchCmd) Run(context.Context) error { return errors.New("not used") }
func (s searchCmd) Output(ctx context.Context) ([]byte, error) {
	if s.first {
		close(s.c.started)
		<-ctx.Done()
		return nil, ctx.Err()
	}
	return []byte("/apps/demo/a.txt\x001:foo\n"), nil
}
func (s searchCmd) Interactive() (io.WriteCloser, io.Reader, io.Reader, remote.Closer, error) {
	return nil, nil, nil, nil, errors.New("not used")
}

func searchApp(conn remote.RemoteConn) *App {
	sb := board.Noop()
	sb.Conn = conn
	return &App{ctxHolder: appcontext.NewHolder(), selectedBoard: sb}
}

func TestSearchInAppCancelsThePreviousSearch(t *testing.T) {
	conn := &searchConn{started: make(chan struct{})}
	a := searchApp(conn)

	first := make(chan error, 1)
	go func() {
		_, err := a.SearchInApp("/apps/demo", "foo", fs.SearchOptions{})
		first <- err
	}()
	<-conn.started

	res, err := a.SearchInApp("/apps/demo", "foo", fs.SearchOptions{})
	if err != nil || res.Total != 1 {
		t.Fatalf("second search: %+v, %v", res, err)
	}
	select {
	case err := <-first:
		if err != fs.ErrSearchCancelled || err.Error() != "search-cancelled" {
			t.Errorf("first search: err = %v, want search-cancelled", err)
		}
	case <-time.After(5 * time.Second):
		t.Fatal("the first search was not cancelled")
	}
}

func TestCancelSearch(t *testing.T) {
	conn := &searchConn{started: make(chan struct{})}
	a := searchApp(conn)

	done := make(chan error, 1)
	go func() {
		_, err := a.SearchInApp("/apps/demo", "foo", fs.SearchOptions{})
		done <- err
	}()
	<-conn.started
	a.CancelSearch()
	select {
	case err := <-done:
		if err != fs.ErrSearchCancelled {
			t.Errorf("err = %v, want search-cancelled", err)
		}
	case <-time.After(5 * time.Second):
		t.Fatal("CancelSearch did not stop the search")
	}
	a.CancelSearch() // nothing running
}

func TestSearchInAppEmptyQuery(t *testing.T) {
	conn := &searchConn{started: make(chan struct{})}
	res, err := searchApp(conn).SearchInApp("/apps/demo", "", fs.SearchOptions{})
	if err != nil || res.Files == nil || res.Total != 0 || conn.calls != 0 {
		t.Errorf("got %+v, %v; %d board calls", res, err, conn.calls)
	}
}
