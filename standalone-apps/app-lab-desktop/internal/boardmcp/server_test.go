package boardmcp

import (
	"context"
	"net/http"
	"testing"

	"github.com/modelcontextprotocol/go-sdk/mcp"
)

type baseCtxKey struct{}

// carrierCtxAccess records the context carrier_status receives.
type carrierCtxAccess struct {
	BoardAccess
	got chan context.Context
}

func (a carrierCtxAccess) CarrierStatus(ctx context.Context) (CarrierStatus, error) {
	a.got <- ctx
	return CarrierStatus{Connected: false}, nil
}

type bearerTransport struct{ token string }

func (b bearerTransport) RoundTrip(r *http.Request) (*http.Response, error) {
	r = r.Clone(r.Context())
	r.Header.Set("Authorization", "Bearer "+b.token)
	return http.DefaultTransport.RoundTrip(r)
}

// A tool reached over HTTP must see the values of BaseContext: App Lab's board code needs the Wails logger in it.
func TestToolContextCarriesBaseContextValues(t *testing.T) {
	access := carrierCtxAccess{got: make(chan context.Context, 1)}
	base := context.WithValue(context.Background(), baseCtxKey{}, "wails")
	srv, err := Start(access, NewModelInstaller(), Options{BaseContext: base})
	if err != nil {
		t.Fatal(err)
	}
	defer srv.Stop()

	ctx := context.Background()
	transport := &mcp.StreamableClientTransport{
		Endpoint:   srv.URL(),
		HTTPClient: &http.Client{Transport: bearerTransport{token: srv.Token()}},
	}
	cs, err := mcp.NewClient(&mcp.Implementation{Name: "engine", Version: "test"}, nil).Connect(ctx, transport, nil)
	if err != nil {
		t.Fatal(err)
	}
	defer cs.Close()
	if _, err := cs.CallTool(ctx, &mcp.CallToolParams{Name: "carrier_status", Arguments: map[string]any{}}); err != nil {
		t.Fatal(err)
	}
	if v := (<-access.got).Value(baseCtxKey{}); v != "wails" {
		t.Fatalf("tool context value = %v, want the BaseContext value", v)
	}
}
