# Khaled AI LinkedIn Manager

A private, mobile-friendly Next.js + Supabase LinkedIn publishing manager.

**Read the detailed Arabic installation instructions:** [README_AR.md](README_AR.md).

## Quick start

1. Copy `.env.example` to `.env.local` and fill your own credentials.
2. Execute `supabase/schema.sql` in Supabase SQL Editor.
3. Create one Supabase Auth user with the email set in `OWNER_EMAIL`. Disable public signups.
4. Install packages with `npm install`, then `npm run dev`.
5. Set up a LinkedIn Developer app with OpenID Connect + Share on LinkedIn, and configure callback `${APP_URL}/api/linkedin/callback`.
6. Deploy to Vercel and configure private GitHub Actions secrets for the scheduled workflow.

**Limitations:** Requires your own accounts, live OAuth authorization and deployment to work on mobile. AI requires an API key. This release can render MP4 files through an optional Shotstack integration (API key and credits required). Automatic video uploads to LinkedIn are NOT implemented. LinkedIn engagement metrics can be manually imported from CSV; automatic LinkedIn Analytics, follower growth and push notifications are not integrated. Scheduled GitHub Actions runs can be delayed. No fake data is shown.

## November 2026 changes

- Arabic/English AI multi-draft assistant (`/api/assistant`): saves at most five drafts, never approves or publishes.
- User-imported CSV engagement metrics (`/api/analytics`) with computed recommendation slots and no synthetic figures.
- Audit history (`post_events`) and month/week drag-to-reschedule (`reschedule_post` RPC).
- Rerun `supabase/schema.sql` when upgrading from v1, after backup.

- Optional Shotstack MP4 rendering (text cards, AI visuals, narration/music if enabled; costs credits), with persistent render job tracking. Stage mode is watermarked. No direct LinkedIn video upload.
- In-app notification activity feed and saved render status.
