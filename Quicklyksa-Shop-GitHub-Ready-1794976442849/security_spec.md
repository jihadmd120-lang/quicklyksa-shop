# Quicklyksa Shop — Security Specification & Threat Model

## 1. Data Invariants & Access Boundaries

1. **Default-Deny Catch-All**: Every path not explicitly matched under `/databases/{database}/documents` denies all `read` and `write` operations.
2. **Verified Admin Identity**: Administrative mutations across `products`, `categories`, `homepageSections`, `buyingGuides`, `ads`, `retailerLinks`, `customPages`, `mediaLibrary`, `settings/public`, and `admins` require:
   - `request.auth != null`
   - `request.auth.token.email_verified == true`
   - Either a bootstrapped verified admin email (`jihadmd120@gmail.com` or `admin@quicklyksa.com`) OR an existing `/admins/{request.auth.uid}` role document.
3. **Draft vs. Published Isolation (Zero-Trust Queries)**:
   - Unauthenticated visitors and non-admin users can ONLY `get` or `list` documents in `products`, `categories`, `homepageSections`, `buyingGuides`, `retailerLinks`, and `customPages` when `resource.data.isPublished == true`, and in `ads` when `resource.data.isActive == true`.
   - `mediaLibrary` and `admins` are never publicly listable (`mediaLibrary` requires verified admin; `/admins/{uid}` allows `get` only for own UID or admin, never `list`).
4. **Public Singleton Configuration & Secret Isolation (`/settings/public`)**:
   - `/settings/public` is publicly readable via `get` only (`allow list: if false`).
   - Rules strictly reject any payload containing `adminPassword` or `adminEmail` keys (`!('adminPassword' in data) && !('adminEmail' in data)`).
5. **Relational Integrity & Anti-Orphan Reviews**:
   - A `review` in `/reviews/{reviewId}` must reference an existing published `productId` (`exists(/databases/$(database)/documents/products/$(data.productId))` and `get(...).data.isPublished == true`) and require verified signed-in identity (`isVerifiedUser()`) with strict key, rating (`1..5`), and string-size bounds, OR admin write.
6. **Temporal & Structural Immutability**:
   - `id`, `serverCreatedAt` are immutable once created (`incoming().id == existing().id`, `incoming().serverCreatedAt == existing().serverCreatedAt`).
   - `serverCreatedAt == request.time` on `create`; `serverUpdatedAt == request.time` on both `create` and `update`.
   - Document IDs must pass `isValidId()` (`^[a-zA-Z0-9_\-]+$`, `1..128` chars). Every string field enforces `.size() <= MAX`; every list field enforces `.size() <= MAX` plus element type checks.

---

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return `PERMISSION_DENIED`)

1. **Unauthenticated Product Creation**: Anonymous visitor attempts `setDoc(doc(db, 'products', 'fake-1'), { ...validProduct })` -> Denied (`isAdmin()` requires verified admin auth).
2. **Email Spoofing Without Verification**: Attacker obtains token with `email == 'jihadmd120@gmail.com'` and `email_verified == false` -> Denied (`request.auth.token.email_verified == true` enforced).
3. **Self-Assigned Admin Escalation**: Authenticated non-admin user attempts `setDoc(doc(db, 'admins', uid), { uid, email, role: 'admin', ... })` -> Denied (`admins` write requires existing `isAdmin()`).
4. **Draft Data Scraping via Unfiltered List Query**: Unauthenticated client executes `getDocs(collection(db, 'products'))` without `where('isPublished', '==', true)` -> Denied by `allow list: if resource.data.isPublished == true || isAdmin();`.
5. **Secret Credential Exfiltration / Injection on `/settings/public`**: Admin or attacker attempts to write `{ adminPassword: 'secret', adminEmail: 'admin@quicklyksa.com', ... }` into `/settings/public` -> Denied (`!('adminPassword' in data) && !('adminEmail' in data)`).
6. **Shadow / Ghost Field Injection**: Write payload to `products/{id}` includes valid fields plus unexpected ghost key `{ isOfficialPartnerOverride: true }` -> Denied (`data.keys().hasOnly(...)`).
7. **ID Poisoning / Path Mismatch**: Create `products/abc-1` with `{ id: 'different-id', ... }` or invalid ID `../hack` -> Denied (`isValidId()` regex + `data.id == docId`).
8. **Immutable Field Mutation (`serverCreatedAt` Tampering)**: Update existing `products/prod-1` attempting to alter `serverCreatedAt` or `id` -> Denied (`incoming().id == existing().id && incoming().serverCreatedAt == existing().serverCreatedAt`).
9. **Client Timestamp Forgery**: Create `buyingGuides/guide-99` passing a backdated `Timestamp.fromDate(new Date('2020-01-01'))` in `serverCreatedAt` or `serverUpdatedAt` -> Denied (`== request.time`).
10. **Value Poisoning / Resource Exhaustion**: Update `buyingGuides/guide-1` with a `content` string exceeding 40,000 chars or `price: -50` or `images` list exceeding 12 items -> Denied (numeric range, list `.size()`, and string `.size()` limits in `isValid[Entity]`).
11. **Orphan Review Creation**: Authenticated user attempts to create `/reviews/rev-1` pointing to non-existent or unpublished `productId: 'non-existent'` -> Denied (`exists` + `get` parent product check).
12. **Blanket List of Admin Media Library / Admins Registry**: Non-admin executes `getDocs(collection(db, 'mediaLibrary'))` or `getDocs(collection(db, 'admins'))` -> Denied (`mediaLibrary` requires `isAdmin()`; `admins` `list` is `false`).
