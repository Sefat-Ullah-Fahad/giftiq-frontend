# Security Summary

**Reviewed Files**: 22 core application, API, database, and configuration files (plus full `src/` and `backend/src/` static pattern scan)
**Issues Resolved**: 9

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Account Linking & Admin Promotion | `backend/src/middleware/auth.ts` | 79–105 | Accounts were matched by email and granted initial admin access without verifying email ownership, and revoked tokens were not checked. | High | Fixed | Required verified email (or Google sign-in) before linking unlinked records or promoting `INITIAL_ADMIN_EMAIL`, and enabled revoked-token checks on `verifyIdToken(token, true)`. |
| Profile Sync Spoofing | `backend/src/routes/auth.ts` | 18–30 | The account sync route accepted client-supplied `authProvider` and could overwrite an existing phone number. | High | Fixed | Preserved the server-derived sign-in provider and blocked `/api/auth/sync` from overwriting an already-registered phone number. |
| Order History Data Exposure | `backend/src/routes/orders.ts` | 21–27 | `GET /api/orders/mine` matched orders by phone number in addition to account ID, allowing phone-based exposure of other users' orders. | High | Fixed | Scoped order history strictly to the signed-in user's `user_id`. |
| Order Price Tampering | `backend/src/routes/orders.ts` | 42–60 | Missing or unavailable item IDs fell back to client-submitted `unitPrice` values, allowing manipulated totals. | High | Fixed | Always calculate prices from live database records and reject missing/unavailable boxes, ready-made sets, products, or variants with HTTP `400`. |
| Unvalidated Admin Payloads | `backend/src/routes/admin.ts` | 320–858 | Multiple admin write routes (boxes, papers, ribbons, ready-made sets, cards, categories, coupons, delivery, settings, messages) accepted unvalidated request bodies and route IDs. | Medium | Fixed | Added strict schema validation with allowed fields, hex color checks, URL checks, ID format checks, length bounds, and `0–100%` coupon caps. |
| Public Coupon Enumeration & Abuse Protection | `backend/src/routes/public.ts`, `backend/src/index.ts` | 25–96 | Public `/api/catalog` exposed all coupon codes and usage counts, `/api/health` exposed internal auth config status, and public routes had no rate limits. | Medium | Fixed | Removed coupons from public catalog responses (admins load them via `/api/admin/overview`), trimmed `/api/health`, added in-memory rate limiters, strict security headers, and a `512kb` JSON cap. |
| PostgreSQL TLS Verification | `backend/src/db/pool.ts` | 14–22 | When SSL was enabled, certificate verification was disabled (`rejectUnauthorized: false`) and queries had no timeout. | Medium | Fixed | Verified TLS certificates by default (`PG_SSL_REJECT_UNAUTHORIZED !== 'false'`) and added a 15-second query timeout. |
| Unsafe Dynamic URLs & Local Token Storage | `src/components/VisualAsset.tsx`, `src/components/orders/OrderDetailCard.tsx`, `src/lib/api.ts`, `src/lib/backendConfig.ts` | 25, 550, 44, 3 | Wrapping paper URLs were interpolated directly into CSS `url(...)`, `tel:` links weren't character-filtered, preview tokens used `localStorage`, and API base URL scheme wasn't validated. | Medium | Fixed | Added centralized `sanitizeImageUrl`, `sanitizeCssUrl`, and `sanitizeTelHref` helpers, validated `http:`/`https:` on API URLs, and kept preview tokens in JS memory only. |
| Backend Dependency Updates | `backend/package.json` | 20–22 | Backend audit flagged `zod` (`<4.6.6`, High — oversized collection memory exhaustion) and transitive `uuid` via `firebase-admin@13.2.0` (Moderate). Frontend audit reported `0` issues across 411 packages. | Medium | Needs Follow-Up | Mitigated immediately via strict `.max()` bounds on every array/string schema, `512kb` body cap, and rate limiting. Upgrading to `zod@4` and `firebase-admin@14` requires a planned major-version upgrade. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| API Keys & Secrets | `.env.example`, `backend/.env.example`, `backend/src/lib/firebaseAdmin.ts` | Database credentials, Firebase Admin private keys, and admin email configuration load strictly from server `process.env` and are never sent to the browser. |
| Database Queries | `backend/src/routes/*.ts`, `backend/src/db/seed.ts` | All PostgreSQL queries use parameterized placeholders (`$1, $2, ...`) with transactions and row locks (`FOR UPDATE`) for stock and coupon updates. |
| Safe Rendering | `src/**/*.tsx` | No `dangerouslySetInnerHTML`, `innerHTML`, `outerHTML`, `document.write`, `eval`, or `new Function` usage exists anywhere in the codebase. |
| Browser Security Headers | `next.config.mjs`, `backend/src/index.ts` | Sets `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security`, removes framework fingerprint headers, and keeps strict API CORS allowlisting without wildcards. |
| Synthetic Phone Email Recognition | `src/lib/avatar.ts` | Properly hides both `@phone.giftiq.local` and `@phone.giftiq.app` internal identifiers from user profile displays. |

---

## PoC Verification

### Unverified Email Attempting Account Takeover / Admin Escalation
#### Summary
| Field | Value |
|---|---|
| Issue Type | Authentication Account Linking & Role Escalation |
| Impact | High |
| Affected File | `backend/src/middleware/auth.ts:86–134` |
| Test Scenario | A caller presents a Firebase ID token with `email = "<INITIAL_ADMIN_EMAIL>"` and `email_verified = false` (or a different UID sharing an existing user's email). |

#### How It Was Fixed
Lookups now match strictly by authoritative `firebase_uid` first, only link unlinked (`firebase_uid IS NULL`) accounts when email ownership is verified, and only grant `INITIAL_ADMIN_EMAIL` admin privileges when email is verified. Token verification also checks revocation (`checkRevoked = true`).

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Unverified token arrives at `requireAuth` (`backend/src/middleware/auth.ts:154`) | Token parsed and revocation-checked via `verifyIdToken(token, true)` |
| 2 | `isEmailVerified(decoded)` evaluates `false` (`backend/src/middleware/auth.ts:53–58`) | `shouldBeInitialAdmin` evaluates `false` |
| 3 | Lookup by `firebase_uid` misses; unlinked email fallback is skipped (`backend/src/middleware/auth.ts:110`) | Existing account is untouched; caller cannot hijack it or gain admin role |

#### Conclusion
**Fix Verified** - Unverified or colliding email tokens can no longer link to existing accounts or claim administrator privileges.

---

### Tampered Order Price & Missing Product ID
#### Summary
| Field | Value |
|---|---|
| Issue Type | Server-Side Price Integrity Bypass |
| Impact | High |
| Affected File | `backend/src/routes/orders.ts:44–84` |
| Test Scenario | `POST /api/orders` with `{"items":[{"id":"x","type":"single-product","title":"Gift","quantity":1,"unitPrice":1}]}` (omitting `productId` or supplying a fake ID). |

#### How It Was Fixed
Removed the fallback to client-supplied `unitPrice` completely and added explicit checks throwing HTTP `400` whenever a referenced box, ready-made set, product, or variant does not exist or is unavailable.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Order payload enters `POST /api/orders` (`backend/src/routes/orders.ts:40`) | Rate-limited and schema-validated |
| 2 | Item enters server pricing loop (`backend/src/routes/orders.ts:65–72`) | Missing/invalid `productId` hits `throw new HttpError(400, ...)` |
| 3 | Transaction rolls back and error handler returns HTTP `400` | **Handled Safely** |

#### Conclusion
**Fix Verified** - Every order total is computed strictly from live PostgreSQL catalog prices, preventing zero-price or manipulated orders.

---

### Phone-Based Order History Enumeration
#### Summary
| Field | Value |
|---|---|
| Issue Type | Broken Object-Level Access Control |
| Impact | High |
| Affected File | `backend/src/routes/orders.ts:26–36`, `backend/src/routes/auth.ts:28–42` |
| Test Scenario | An attacker calls `POST /api/auth/sync` with a victim's phone number and then requests `GET /api/orders/mine`. |

#### How It Was Fixed
`/api/auth/sync` no longer overwrites an existing phone number or trusts client-supplied `authProvider`, and `GET /api/orders/mine` queries orders strictly by `WHERE user_id = $1`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Attacker sends victim's phone to `POST /api/auth/sync` | Ignored if caller already has a phone; uniqueness enforced otherwise |
| 2 | Attacker calls `GET /api/orders/mine` (`backend/src/routes/orders.ts:29`) | SQL query filters solely by `WHERE user_id = $1` |
| 3 | Response contains only the attacker's own orders | **Handled Safely** |

#### Conclusion
**Fix Verified** - Callers can never access another customer's order history through phone matching.

---

### CSS URL & `tel:` Link Injection
#### Summary
| Field | Value |
|---|---|
| Issue Type | Unsafe Dynamic URI / Style Handling |
| Impact | Medium |
| Affected File | `src/lib/safeUrl.ts`, `src/components/VisualAsset.tsx:22`, `src/components/orders/OrderDetailCard.tsx:550` |
| Test Scenario | A wrapping paper URL such as `https://example.com/a.jpg");background:url(javascript:alert(1)` or a `tel:` value containing non-phone characters. |

#### How It Was Fixed
All image URLs pass through `sanitizeImageUrl` (requiring `http:`, `https:`, or single-slash relative paths without quotes, backslashes, newlines, or embedded credentials), CSS `url(...)` values escape special characters, and `tel:` links strip all characters outside `+\d-() `.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Malformed URL reaches `sanitizeCssUrl` (`src/lib/safeUrl.ts:24`) | `sanitizeImageUrl` rejects strings containing `"` or `\` and returns `''` |
| 2 | `getWrappingPaperStyle` skips `backgroundImage` and renders plain swatch color | **Handled Safely** |
| 3 | `sanitizeTelHref` strips any non-phone characters before constructing `tel:` | **Handled Safely** |

#### Conclusion
**Fix Verified** - Untrusted URLs and phone strings cannot break out of CSS styles or link schemes.
