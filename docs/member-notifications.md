# Member messaging and Web Push

The existing Web Push subscription, service worker, VAPID keys and 30-second scheduled dispatcher are reused. No WonderPush account is needed.

## Deployment order

1. Review and apply `supabase/migrations/20261129085616_member_messaging_and_bulk_settings.sql`.
2. Deploy the application code. Keep the existing Supabase, VAPID and scheduler environment variables.
3. Verify the scheduled endpoint returns HTTP 200 and the new tables have RLS enabled. Do not send a real broadcast as a deployment test without choosing its recipients and content.

The schema adds contact conversations, recipient inboxes, a retryable device-delivery queue, and administrator RPCs for bulk access and quotas. Existing household data and vault contents are retained. Ordinary members can only read their own notifications and conversations. Administrator checks run in the database, including when calling RPCs directly. Bulk locking skips the acting administrator; invalid batches roll back atomically.

## User behavior

- A persistent top banner requests Web Push until permission is granted and this device is registered. A rejected permission shows instructions for enabling notifications in device/browser settings. iPhone users need the Home Screen app.
- Administrator announcements and replies remain in the bell inbox and top banner until explicitly read. Clearing read notifications preserves unread items.
- Update announcements open the existing startup updater. The updater checks for a waiting service worker before offering installation.
- Settings → Contact opens conversations with administrators. Administrators can reply in their Contact tab.
- Administration → Manage multiple records supports a single recipient, selections across result pages, or all members/homes. Numeric member quotas apply to homes they own.

## Android appearance

Text autosizing is normalized to 100%, while pinch zoom remains available. Category add buttons remain visible on mobile. The app no longer reopens its startup splash for ordinary loading blockers after entry. Android/Chrome's own installed-PWA launch screen is controlled by the platform and can still show the app icon at cold launch.

Vault fields use masked text on browsers supporting `-webkit-text-security`, with a password-field fallback elsewhere. This keeps vault editing separate from account-password autofill; actual device password-manager behavior still needs Android/iOS verification.

## Validation

Run `node --test tests/*.test.mjs` and `npm run build`. The database tests use synthetic users in an isolated PGlite instance and do not send push messages to real members.
