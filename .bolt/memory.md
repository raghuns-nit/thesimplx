# Project memory

## Product intent & audience

- Platform connecting customers to merchants via WhatsApp enquiries.
- Customers submit an enquiry form with optional image attachment; message opens in WhatsApp (`wa.me` click-to-chat).
- Merchants view and manage submitted enquiries (including attachments) via an admin screen.
- Admin panel includes product/inventory management, stock import from an external system (master source for stock), and admin user management.

## Brand personality & voice

- Not yet defined; tone appears utilitarian and transactional given WhatsApp/business enquiry context.

## Visual design & UX direction

- Framework: Vite + React.
- Tailwind-style responsive breakpoints in use (`sm` = 640px); hero supporting text hidden on phone screens.
- Logo sizing adjusted to prevent distortion.
- Admin inventory list uses click-away inline editing for Price and Stock columns.
- Admin sidebar tabs include Inventory, Stock Import, Activity Logs, Admin Users, and others.
- Stock Import tab: Excel (.xlsx) / CSV upload with preview (matched, combined, unmatched, invalid rows) before applying.
- Activity Logs split into two pill-toggle views (Login / Other Changes) with entry counts and per-view empty states; blue badges for logins, orange for other changes.
- Activity Logs now has a filter bar in both views: From/To date pickers, User dropdown (built from who performed actions), Action dropdown, "Search Details" text box across action/user/details, Reset button, and "Showing X of Y entries" counter. Logs show a Details column describing what changed.
- Admin Users tab: lists admin accounts (email, creation date, "You" marker for signed-in account); "Add Admin User" opens a form with email + password (typed twice, min 6 chars).

## Decisions, constraints & rationale

- Backend uses Supabase storage; attachments in a private `enquiry-attachments` bucket (no public URLs by design).
- WhatsApp `wa.me` links support text only — signed URL (24h) for images included in message text.
- Stock import mode is always Replace; nothing changes until user clicks Apply in the preview.
- Many-to-one code mapping: multiple external codes can map to one product; quantities summed and logged as a combined update.
- Unmatched/invalid rows are skipped and reported, never fatal.
- Stock Code must be unique per product; duplicate detection warns during import preview.
- Audit trail is append-only — survives manual stock edits.
- Log entries now include a `details` column with plain-language change descriptions, mostly old → new value format (e.g. `Stock for "Kajaria Grey 600x1200": 12 → 40`); product/category/brand create/delete name the item (new products include generated SKU); enquiries, settings, and admin-user creation also described.
- Log list retains the 500 most recent entries (up from 200) to support filtering.
- Sign-in events logged with date/time and signed-in email; older entries remain valid.
- Admin user creation done via an edge function callable only by a signed-in admin (server-side privilege required); creation is logged in Activity Logs ("Other Changes").
- New admin accounts are auto-confirmed — no email verification step; users can sign in immediately with set credentials.

## Open questions & assumptions

- Signed URL validity is 24h; behaviour after expiry not addressed.
- No explicit branding, design-system, or accessibility requirements established yet.
- Log retention policy and pagination/limits for large log histories not yet discussed (500-entry cap is a stopgap).
- No logout-event logging; only sign-ins are captured.
- No roles/permissions model yet — all admin accounts have equal access; no ability to delete or edit admin accounts, only create.
- Password policies beyond min 6 chars not defined; no password reset flow yet.