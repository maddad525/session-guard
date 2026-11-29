# Session Guard

Session Guard is a free-to-use Chromium extension that limits network connections from a selected website to reduce the risk of session data leaks. It blocks supported requests to untrusted domains and cleartext HTTP and WebSocket traffic to or from the protected domain. A domain entry covers its subdomains. Configuration stays local, and the extension does not read cookies or session tokens.

## Install

1. Open the extension manager in Chrome or Brave and enable Developer mode.
2. Choose **Load unpacked** and select the `extension` folder.
3. Open Session Guard, enter the domain to protect, and choose **Save protection**.
4. Add a trusted domain if a required identity provider or service gets blocked. **Disable** removes the protection rules.

## Scope

Session Guard filters browser requests. Server-side session controls are required to limit reuse of stolen cookies. A third-party frame can initiate requests under its own origin, and trusted domains can receive allowed traffic. [OWASP Session Management guidance](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)

## Verification

Run `node --test` from the repository root. The five tests cover validation, rule generation, and the panel using a browser API stub. In a separate Brave profile, the original Polish build blocked navigation from example.com to iana.org with `ERR_BLOCKED_BY_CLIENT`. The same link loaded after iana.org was added as an exception. The English build uses the same rule logic.
