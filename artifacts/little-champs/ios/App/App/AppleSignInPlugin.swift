import Capacitor
import AuthenticationServices
import UIKit

@objc(AppleSignInPlugin)
public class AppleSignInPlugin: CAPPlugin, ASAuthorizationControllerDelegate, ASAuthorizationControllerPresentationContextProviding {

    private var pluginCall: CAPPluginCall?
    // Keep both alive until Apple's delegate completes the request.
    private var authorizationController: ASAuthorizationController?
    private var authorizationWindow: UIWindow?

    @objc func signIn(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard self.pluginCall == nil else {
                call.reject("An Apple sign-in is already running.", "SIGN_IN_IN_PROGRESS")
                return
            }
            self.pluginCall = call
            self.startWhenReady(remainingChecks: 20)
        }
    }

    private func startWhenReady(remainingChecks: Int) {
        guard let call = pluginCall else { return }
        // A cold-start WebView can be interactive before its scene is ready
        // to present Apple's system sheet. Never create a substitute window.
        guard UIApplication.shared.applicationState == .active,
              let window = bridge?.viewController?.viewIfLoaded?.window,
              window.isKeyWindow, !window.isHidden,
              window.windowScene?.activationState == .foregroundActive else {
            if remainingChecks > 0 {
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.1) {
                    self.startWhenReady(remainingChecks: remainingChecks - 1)
                }
            } else {
                clearRequest()
                call.reject("The sign-in window is not ready.", "SIGN_IN_NOT_READY")
            }
            return
        }
        authorizationWindow = window
        let provider = ASAuthorizationAppleIDProvider()
        let request = provider.createRequest()
        request.requestedScopes = [.fullName, .email]
        if let nonce = call.getString("nonce") {
            request.nonce = nonce
        }
        let controller = ASAuthorizationController(authorizationRequests: [request])
        controller.delegate = self
        controller.presentationContextProvider = self
        authorizationController = controller
        controller.performRequests()
    }

    public func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor {
        // Captured from the actual foreground WebView before performRequests().
        return authorizationWindow!
    }

    private func clearRequest() {
        authorizationController?.delegate = nil
        authorizationController?.presentationContextProvider = nil
        authorizationController = nil
        authorizationWindow = nil
        pluginCall = nil
    }

    public func authorizationController(controller: ASAuthorizationController, didCompleteWithAuthorization authorization: ASAuthorization) {
        DispatchQueue.main.async {
            self.finishAuthorization(controller: controller, authorization: authorization)
        }
    }

    private func finishAuthorization(controller: ASAuthorizationController, authorization: ASAuthorization) {
        guard controller === authorizationController, let call = pluginCall else { return }
        defer { clearRequest() }
        guard let cred = authorization.credential as? ASAuthorizationAppleIDCredential,
              let tokenData = cred.identityToken,
              let identityToken = String(data: tokenData, encoding: .utf8) else {
            call.reject("Failed to get identity token", "SIGN_IN_NO_TOKEN")
            return
        }
        var result: [String: Any] = [
            "identityToken": identityToken,
            "user": cred.user
        ]
        if let email = cred.email { result["email"] = email }
        if let given = cred.fullName?.givenName { result["givenName"] = given }
        if let family = cred.fullName?.familyName { result["familyName"] = family }
        call.resolve(result)
    }

    public func authorizationController(controller: ASAuthorizationController, didCompleteWithError error: Error) {
        DispatchQueue.main.async {
            guard controller === self.authorizationController, let call = self.pluginCall else { return }
            let nativeError = error as NSError
            self.clearRequest()
            if nativeError.domain == ASAuthorizationError.errorDomain,
               nativeError.code == ASAuthorizationError.Code.canceled.rawValue {
                call.reject("SIGN_IN_CANCELLED", "SIGN_IN_CANCELLED")
            } else {
                // Preserve a machine-readable code; never log identity tokens.
                call.reject(error.localizedDescription, "APPLE_SIGN_IN_\(nativeError.code)")
            }
        }
    }
}
