import AuthenticationServices
import Capacitor
import UIKit

/// The app's own native pieces (backend N365), registered on the bridge so the
/// web app can call them through Capacitor. Each one runs in the app only; the
/// website keeps its own way.
class WillpowerLabViewController: CAPBridgeViewController {
    private weak var launchArtwork: UIImageView?

    override func viewDidLoad() {
        super.viewDidLoad()
        NotificationCenter.default.addObserver(self, selector: #selector(updateLaunchArtwork),
          name: UIAccessibility.reduceMotionStatusDidChangeNotification, object: nil)
    }

    override func viewDidLayoutSubviews() {
        super.viewDidLayoutSubviews()
        updateLaunchArtwork()
    }

    // The OS owns the static launch frame. Capacitor then displays a live copy
    // of our storyboard until the first page is ready. Animate only its image,
    // leaving the opaque background and the existing splash timeout in place.
    @objc private func updateLaunchArtwork() {
        guard let splash = view.viewWithTag(749) as? UIImageView else { return }
        if launchArtwork?.superview !== splash, let image = splash.image {
            let artwork = UIImageView(image: image)
            artwork.frame = splash.bounds
            artwork.autoresizingMask = [.flexibleWidth, .flexibleHeight]
            artwork.contentMode = splash.contentMode
            artwork.isAccessibilityElement = false
            splash.image = nil
            splash.addSubview(artwork)
            launchArtwork = artwork
        }
        guard let layer = launchArtwork?.layer else { return }
        if UIAccessibility.isReduceMotionEnabled {
            layer.removeAnimation(forKey: "chatLaunchWait")
        } else if layer.animation(forKey: "chatLaunchWait") == nil {
            let pulse = CABasicAnimation(keyPath: "opacity")
            pulse.fromValue = 0.6
            pulse.toValue = 1
            pulse.duration = 0.6
            pulse.autoreverses = true
            pulse.repeatCount = .infinity
            layer.add(pulse, forKey: "chatLaunchWait")
        }
    }

    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(AppleSignInPlugin())
        bridge?.registerPluginInstance(AppearancePlugin())
        bridge?.registerPluginInstance(NavigationPlugin())
        bridge?.registerPluginInstance(TakeRecorderPlugin())
        bridge?.registerPluginInstance(ChatSurfacePlugin())
    }
}

/// Sign in with Apple, native (N365 item 2): Apple's own sheet, with Face ID.
/// It answers with Apple's identity token, which the web app hands to
/// Supabase (`signInWithIdToken`), and the name Apple gives on the first
/// sign-in only. The web side sends a hashed nonce; Supabase checks the raw one.
@objc(AppleSignInPlugin)
public class AppleSignInPlugin: CAPPlugin, CAPBridgedPlugin, ASAuthorizationControllerDelegate,
    ASAuthorizationControllerPresentationContextProviding {
    public let identifier = "AppleSignInPlugin"
    public let jsName = "AppleSignIn"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "authorize", returnType: CAPPluginReturnPromise)
    ]

    private var pending: CAPPluginCall?

    @objc func authorize(_ call: CAPPluginCall) {
        let request = ASAuthorizationAppleIDProvider().createRequest()
        request.requestedScopes = [.fullName, .email]
        request.nonce = call.getString("nonce")
        pending?.reject("A newer sign-in replaced this one.", "REPLACED")
        pending = call
        DispatchQueue.main.async {
            let controller = ASAuthorizationController(authorizationRequests: [request])
            controller.delegate = self
            controller.presentationContextProvider = self
            controller.performRequests()
        }
    }

    public func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor {
        return bridge?.webView?.window ?? UIWindow()
    }

    public func authorizationController(controller: ASAuthorizationController,
                                        didCompleteWithAuthorization authorization: ASAuthorization) {
        guard let call = pending else { return }
        pending = nil
        guard let credential = authorization.credential as? ASAuthorizationAppleIDCredential,
              let data = credential.identityToken,
              let token = String(data: data, encoding: .utf8) else {
            call.reject("Apple gave no identity token.", "NO_TOKEN")
            return
        }
        call.resolve([
            "identityToken": token,
            "givenName": credential.fullName?.givenName ?? "",
            "familyName": credential.fullName?.familyName ?? "",
        ])
    }

    public func authorizationController(controller: ASAuthorizationController,
                                        didCompleteWithError error: Error) {
        guard let call = pending else { return }
        pending = nil
        let canceled = (error as? ASAuthorizationError)?.code == .canceled
        call.reject(error.localizedDescription, canceled ? "CANCELED" : "FAILED", error)
    }
}
