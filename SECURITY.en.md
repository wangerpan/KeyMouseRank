[简体中文](SECURITY.md) · [English](SECURITY.en.md)

# Security Policy

KeyMouseRank is built around strict read-only local counting and minimal data sharing. This document summarizes our auditable privacy boundaries, supported releases, and vulnerability disclosure process.

---

## Auditable Privacy & Security Boundaries

You can verify these guarantees directly in the source files below:

| Security Control | Implementation Details | Source Reference |
| --- | --- | --- |
| **Read-Only Input & Secure Input Silence** | macOS uses `CGEvent.tapCreate(..., options: .listenOnly)` and drops events whenever `IsSecureEventInputEnabled()` is `true` (e.g., password fields); Windows uses Raw Input and suspends on lock/sleep events | [`App/Activity.swift`](App/Activity.swift), [`Windows/src-tauri/src/win_input.rs`](Windows/src-tauri/src/win_input.rs) |
| **Local aggregates** | Per-app statistics are off by default. Opting in permits encrypted local storage of minimal app identity, rules and daily totals. Per-app key counts, shortcuts and duration require additional consent. Explicit exclusions also retain minimal matching rules. History stays until manually cleared. App data is excluded from uploads and personal exports. Raw keystroke sequences, event timestamps and pointer trails are never stored or uploaded. | [Local protection](App/AppPrivacy.swift), [Privacy rules](docs/v1.7.0/privacy_rules.md) |
| **Stopwatch and review** | Drafts and receipts are encrypted locally. Favorite categories are encrypted separately. Filters, comparisons and totals are transient. No task data or preferences enter sync, backups, sharing, groups, widgets or logs. Clearing receipts keeps the draft and favorites. Wiping local history removes all three. | [macOS](App/TaskReview.swift) · [Windows](Windows/src-tauri/src/task_query.rs) · [Verification](docs/v1.7.3/implementation.md#english-summary) |
| **Local weekly reports** | Weekly reports read local daily aggregates by Beijing date. The dedicated preview uses dates, coverage and four global totals. Only keystrokes are initially selected. Individual keys, characters, applications and tasks stay out. Switching weeks, hiding or replacing history invalidates the preview. Copy and save recheck the source and authorization revision. Changing the selection or closing the window cancels pending output. | [Weekly views](Windows/src/components/insightMetrics.ts), [Mac projection](App/ShareView.swift), [Windows projection](Windows/src/components/ShareCard.tsx) |
| **Windows app identity** | Authenticode checks use cached chain and revocation data. Unverified apps are omitted from app counts. An update, reinstallation or signer change cannot inherit key-level grants based on the name. Only a digest bound to local installation and file evidence is retained. Certificates and full paths are not saved. | [Verification](Windows/src-tauri/src/publisher.rs), [matching](Windows/src-tauri/src/win_identity.rs) |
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
| `v1.3.x` | Upgrade to `v1.7.4` recommended |
| `v1.2.x` | Supported |
| `v1.1.0` | Upgrade to `v1.7.4` recommended |
| `v1.0.0` and older | Unsupported |

---

## Reporting a Vulnerability

If you discover a privacy or security issue (such as unintended event capture, unauthorized group data access, credential exposure, or recovery-code bypass), **please do not open a public GitHub issue**.

Please report it privately via:

- **GitHub Security Advisories (Preferred)**: Open a [private security advisory](https://github.com/wangerpan/KeyMouseRank/security/advisories/new) with reproduction steps, impacted files/versions, and potential impact.

Maintainers aim to acknowledge private reports within **3 business days** and coordinate disclosure until a patched release is available.
