package uizoom

/*
#cgo CFLAGS: -x objective-c
#cgo LDFLAGS: -framework Cocoa -framework WebKit
#import <Cocoa/Cocoa.h>
#import <WebKit/WebKit.h>

// WailsWebView is the class Wails v2 gives the app's webview. Matching plain WKWebView would also
// find the docked Web Inspector, which is a WKWebView of its own.
static WKWebView *findWebView(NSView *view) {
	Class wailsWebView = NSClassFromString(@"WailsWebView");
	if (wailsWebView != nil && [view isKindOfClass:wailsWebView]) {
		return (WKWebView *)view;
	}
	for (NSView *sub in view.subviews) {
		WKWebView *found = findWebView(sub);
		if (found != nil) {
			return found;
		}
	}
	return nil;
}

static void setPageZoom(double factor) {
	dispatch_async(dispatch_get_main_queue(), ^{
		for (NSWindow *window in [NSApp windows]) {
			WKWebView *webview = findWebView(window.contentView);
			if (webview != nil) {
				webview.pageZoom = factor;
			}
		}
	});
}
*/
import "C"

func set(factor float64) {
	C.setPageZoom(C.double(factor))
}

// Available reports whether set can change the zoom on this machine.
func Available() bool { return true }
