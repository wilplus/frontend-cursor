import Capacitor
import UIKit
import WebKit

// MARK: - Text size: off for now (backend N745, correcting N681 item 1)

// The app shows its pages at the standard size, as Safari does, whatever
// the iPhone's text size. It used to zoom the web view with the text size
// (`pageZoom`, up to 1.35); at "larger text" the page then stayed laid out
// at the screen's full width while drawn 1.12 times bigger, and the right
// edge of every screen was cut off (founder, 2 December 2026). Following
// the text size by enlarging only the text is a decision still to come.

// MARK: - The edge swipe back (backend N681 item 2)

/// The iPhone's own swipe from the left edge, going back through the web
/// view's history (the overlay on top closes, the screen under it follows the
/// finger). Off by default; the page turns it on only where Back simply
/// closes the screen on top, and never while a Take is at risk
/// (src/lib/phone/swipeBack.ts).
@objc(NavigationPlugin)
public class NavigationPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "NavigationPlugin"
    public let jsName = "Navigation"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "setSwipeBack", returnType: CAPPluginReturnPromise),
    ]

    private let chatBack = ChatPageBack()

    public override func load() {
        // The page at the standard size (N745): no zoom from the text size.
        DispatchQueue.main.async {
            guard let webView = self.bridge?.webView else { return }
            webView.allowsBackForwardNavigationGestures = false
            webView.pageZoom = 1.0
        }
    }

    @objc func setSwipeBack(_ call: CAPPluginCall) {
        let enabled = call.getBool("enabled") ?? false
        let page = call.getString("chatPage").flatMap { ["list", "thread", "search"].contains($0) ? $0 : nil }
        DispatchQueue.main.async {
            if let web = self.bridge?.webView {
                let surfaces = self.bridge?.plugin(withName: "ChatSurface") as? ChatSurfacePlugin
                self.chatBack.configure(web: web, controls: surfaces?.controls, enabled: enabled, page: page)
            }
            call.resolve()
        }
    }
}
