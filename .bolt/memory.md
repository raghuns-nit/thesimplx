# Project memory

## Product intent & audience

- Platform connecting customers to merchants via WhatsApp enquiries.
- Customers submit an enquiry form with optional image attachment; message opens in WhatsApp (`wa.me` click-to-chat).
- Merchants view and manage submitted enquiries (including attachments) via an admin screen.
- Admin panel also includes product/inventory management and stock import from an external system.
- External system is the master source for stock; imports always replace current quantities.

## Brand personality & voice

- Not yet defined; tone appears utilitarian and transactional given WhatsApp/business enquiry context.

## Visual design & UX direction

- Framework: Vite + React.
- Tailwind-style responsive breakpoints in use (e.g., `sm` = 640px).
- Hero supporting text hidden on phone-sized screens (`< 640px`); visible on tablet+.
- Logo sizing adjusted to prevent distortion; logo content kept intact.
- Admin inventory list uses click-away inline editing for Price and Stock columns.
- Admin product Add/Edit screen includes a Stock Code field (maps to external system item code).
- Admin tabs include Inventory, Stock Import, Activity Logs, and others.
- Stock Import tab: Excel (.xlsx) / CSV upload with preview (matched, combined, unmatched, invalid rows) before applying.
- Activity Logs now split into two pill-toggle views with entry counts and per-view empty states:
  - **Login**: only sign-in records, blue badges.
  - **Other Changes**: product/category/brand/settings/enquiry updates, orange badges.

## Decisions, constraints & rationale

- Backend uses Supabase storage; attachments stored in a private `enquiry-attachments` bucket (no public URLs by design).
- WhatsApp `wa.me` links support text only — signed URL (24h) for images included in message text.
- Stock import mode is always Replace; nothing changes until user clicks Apply in the preview.
- Many-to-one code mapping: multiple external codes can map to one product; quantities are summed and logged as a combined update.
- Unmatched/invalid rows are skipped and reported, never fatal to the import.
- Stock Code must be unique per product; duplicate detection warns during import preview.
- Audit trail is append-only — survives manual stock edits so full history is retained.
- Sign-in events are now logged (previously not recorded) with date/time and signed-in email; older entries remain valid.
- Stock log entries include inline detail: file name and change summary; per-product lines show old → new quantity and source code(s).

## Open questions & assumptions

- Signed URL validity is 24h; behaviour after expiry not addressed.
- Whether longer-lived links or alternative image delivery needed for future iterations.
- No explicit branding, design-system, or accessibility requirements established yet.
- Log retention policy and pagination/limits for large log histories not yet discussed.
- No logout-event logging; only sign-ins are captured so far.