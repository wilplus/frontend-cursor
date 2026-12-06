import UIKit
import WebKit

/// Only a chat page approved by the existing web Back/recording guard gets this gesture.
/// Capture the complete foreground once. UIKit moves that single frame with the finger,
/// while the still-mounted list, thread or search supplies the destination underneath.
final class ChatPageBack: NSObject, UIGestureRecognizerDelegate {
    private weak var web: WKWebView?
    private weak var controls: UIView?
    private let edge = UIScreenEdgePanGestureRecognizer()
    private var destination: String?
    private var foreground: UIView?
    private var settling = false

    override init() {
        super.init()
        edge.edges = .left
        edge.delegate = self
        edge.addTarget(self, action: #selector(pan(_:)))
        NotificationCenter.default.addObserver(self, selector: #selector(interrupt),
            name: UIApplication.willResignActiveNotification, object: nil)
    }

    func configure(web: WKWebView, controls: UIView?, enabled: Bool, page: String?) {
        self.web = web
        self.controls = controls
        destination = enabled ? page : nil
        web.allowsBackForwardNavigationGestures = enabled && page == nil
        if let host = web.superview, edge.view !== host { host.addGestureRecognizer(edge) }
        edge.isEnabled = destination != nil
    }

    func gestureRecognizerShouldBegin(_ gestureRecognizer: UIGestureRecognizer) -> Bool {
        guard foreground == nil, !settling, destination != nil,
              let web, web.window != nil, let host = web.superview,
              let hit = host.hitTest(edge.location(in: host), with: nil) else { return false }
        // A presented document picker or an anchored menu handles its own gestures.
        return hit.isDescendant(of: web) || controls.map { hit.isDescendant(of: $0) } == true
    }

    @objc private func pan(_ gesture: UIScreenEdgePanGestureRecognizer) {
        guard let web, let host = web.superview, !settling else { return }
        let width = host.bounds.width
        switch gesture.state {
        case .began:
            guard let page = destination, let snapshot = host.snapshotView(afterScreenUpdates: false) else { return }
            snapshot.frame = host.bounds
            snapshot.isUserInteractionEnabled = true
            snapshot.accessibilityElementsHidden = true
            foreground = snapshot
            host.addSubview(snapshot)
            host.endEditing(true)
            web.callAsyncJavaScript("""
                const root = document.querySelector('[data-iphone-chat]');
                if (!root || !root.querySelector('[data-iphone-page="' + page + '"]')) return false;
                root.dataset.iphonePreview = page;
                return true;
                """, arguments: ["page": page], in: nil, in: .page) { [weak self, weak snapshot] result in
                guard let self, let snapshot, self.foreground === snapshot, !self.settling else { return }
                if case .success(let value) = result, value as? Bool == true { self.controls?.isHidden = true }
                else { self.finish(commit: false) }
            }
        case .changed:
            let distance = min(width, max(0, gesture.translation(in: host).x))
            foreground?.transform = CGAffineTransform(translationX: distance, y: 0)
        case .ended:
            let distance = gesture.translation(in: host).x
            let speed = gesture.velocity(in: host).x
            finish(commit: destination != nil && (distance > width / 3 || (distance > 30 && speed > 550)))
        case .cancelled, .failed:
            finish(commit: false)
        default: break
        }
    }

    private func finish(commit: Bool) {
        guard let snapshot = foreground, let host = snapshot.superview, !settling else { return }
        settling = true
        let target: CGFloat = commit ? host.bounds.width : 0
        let remaining = abs(target - snapshot.transform.tx) / max(1, host.bounds.width)
        let duration = UIAccessibility.isReduceMotionEnabled ? 0 : Double(min(0.25, 0.1 + remaining * 0.17))
        UIView.animate(withDuration: duration, delay: 0, options: [.beginFromCurrentState, .curveEaseOut]) {
            snapshot.transform = CGAffineTransform(translationX: target, y: 0)
        } completion: { [weak self] _ in
            guard let self, self.foreground === snapshot, let web = self.web else { return }
            web.callAsyncJavaScript("""
                const root = document.querySelector('[data-iphone-preview]');
                if (commit && root && history.state?.__willabOverlay) {
                    await new Promise(resolve => {
                        const done = () => { clearTimeout(timer); removeEventListener('popstate', done); resolve(); };
                        const timer = setTimeout(done, 350);
                        addEventListener('popstate', done, {once: true});
                        history.back();
                    });
                }
                if (root) delete root.dataset.iphonePreview;
                await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
                """, arguments: ["commit": commit && self.destination != nil], in: nil, in: .page) { [weak self] _ in
                guard let self, self.foreground === snapshot else { return }
                self.clear()
            }
        }
    }

    @objc private func interrupt() {
        guard foreground != nil else { return }
        web?.evaluateJavaScript("document.querySelector('[data-iphone-preview]')?.removeAttribute('data-iphone-preview')")
        clear()
    }

    private func clear() {
        controls?.isHidden = false
        foreground?.removeFromSuperview()
        foreground = nil
        settling = false
    }
}
