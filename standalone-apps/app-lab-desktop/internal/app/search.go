package app

import "context"

// startSearch cancels the running search and gives the new one its context; done must be called when it ends.
func (a *App) startSearch() (context.Context, func()) {
	ctx, cancel := context.WithCancel(a.ctx())
	a.searchMu.Lock()
	if a.searchCancel != nil {
		a.searchCancel()
	}
	a.searchID++
	id := a.searchID
	a.searchCancel = cancel
	a.searchMu.Unlock()

	return ctx, func() {
		cancel()
		a.searchMu.Lock()
		if a.searchID == id {
			a.searchCancel = nil
		}
		a.searchMu.Unlock()
	}
}
