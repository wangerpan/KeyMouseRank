[简体中文](SECURITY.md) · [English](SECURITY.en.md)

# Security Policy

KeyMouseRank is built around strict read-only local counting and minimal data sharing. This document summarizes our auditable privacy boundaries, supported releases, and vulnerability disclosure process.

---

## Auditable Privacy & Security Boundaries

You can verify these guarantees directly in the source files below:

| Security Control | Implementation Details | Source Reference |
| --- | --- | --- |
| **Read-Only Input & Secure Input Silence** | macOS uses `CGEvent.tapCreate(..., options: .listenOnly)` and drops events whenever `IsSecureEventInputEnabled()` is `true` (e.g., password fields); Windows uses Raw Input and suspends on lock/sleep events | [`App/Activity.swift`](App/Activity.swift), [`Windows/src-tauri/src/win_input.rs`](Windows/src-tauri/src/win_input.rs) |
| **Local summaries and consent** | Raw key sequences, per-event timestamps and cursor paths are never saved or uploaded. App statistics are off by default. Minimal app identifiers, exclusions, permissions and daily summaries stay encrypted on this device. Per-key counts require consent for each app. Shortcuts and duration require separate consent. History is kept until you clear it. App data and task records stay out of uploads, leaderboards, sync, exports and shared images. | [AppPrivacy.swift](App/AppPrivacy.swift) · [privacy.rs](Windows/src-tauri/src/privacy.rs) |
| **Transport Security** | Remote friends endpoints require HTTPS (`127.0.0.1` / `localhost` allowed over HTTP only for local testing); HTTP redirects and URLs with embedded credentials are explicitly rejected | [`App/Friends.swift`](App/Friends.swift), [`Windows/src-tauri/src/friends.rs`](Windows/src-tauri/src/friends.rs), [`Windows/src/api.ts`](Windows/src/api.ts) |
| **Credential Storage** | Group tokens are stored per-member in macOS Keychain or Windows Credential Manager (`CredWriteW`) | [`App/Friends.swift`](App/Friends.swift), [`Windows/src-tauri/src/win_system.rs`](Windows/src-tauri/src/win_system.rs) |
| **Loopback Default & Proxy Hardening** | `Server/server.py` defaults to `127.0.0.1:8765`, caps request bodies at 32 KiB, and disables cache/referrer leaks in proxy templates | [`Server/server.py`](Server/server.py), [`Server/Caddyfile.example`](Server/Caddyfile.example) |

---

## Supported Versions

| Version | Security Support |
| --- | --- |
| `v1.7.x` (Current) | Supported |
| `v1.5.x` | Supported |
| `v1.4.x` | Supported |
| `v1.3.x` | Upgrade to `v1.7.2` recommended |
| `v1.2.x` | Supported |
| `v1.1.0` | Upgrade to `v1.7.2` recommended |
| `v1.0.0` and older | Unsupported |

---

## Reporting a Vulnerability

If you discover a privacy or security issue (such as unintended event capture, unauthorized group data access, credential exposure, or recovery-code bypass), **please do not open a public GitHub issue**.

Please report it privately via:

- **GitHub Security Advisories (Preferred)**: Open a [private security advisory](https://github.com/wangerpan/KeyMouseRank/security/advisories/new) with reproduction steps, impacted files/versions, and potential impact.

Maintainers aim to acknowledge private reports within **3 business days** and coordinate disclosure until a patched release is available.
