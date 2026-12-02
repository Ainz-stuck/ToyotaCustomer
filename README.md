# Toyota customer site (Next.js)

Built from the Figma export. Works in two modes with no code changes:

- **Placeholder mode** (default): no keys set. Vehicles, login, bookings, saved items, and inquiries use demo data kept in the browser. No real email is sent.
- **Live mode**: copy `.env.example` to `.env.local`, fill in the Supabase, server-only, and Turnstile values, then restart.

```bash
npm install
npm run dev
npm test
```

## Plug in Supabase
1. For a fresh project, run `supabase/schema.sql` in the SQL Editor. For a project using the earlier schema, run `supabase/hardening.sql` instead. Keep "Confirm email" enabled in Auth.
2. Run `supabase/toyota-lineup.sql` to sync the Toyota Philippines model names and official catalog images ([source](https://toyota.com.ph/vehicles), checked December 2, 2026). New models are added as reservation-only until dealership stock is confirmed.
3. Project Settings > API: copy the Project URL and anon public key into `.env.local`.
4. Keep the service role key server-only in `SUPABASE_SERVICE_ROLE_KEY`. It is used by the test-drive endpoint and must never use a `NEXT_PUBLIC_` name.
5. Configure a Cloudflare Turnstile widget for your site and add its site and secret keys to `.env.local`.
6. Auth > URL Configuration: add your site URL (and http://localhost:3000) to the redirect list.
7. Optional: set `NEXT_PUBLIC_ADMIN_URL` so the "Staff portal" link opens the admin app.

Test-drive requests are written by the server only after Turnstile verification; direct browser inserts are blocked by RLS. Preferred schedules use Philippine time (UTC+8).

## Where things live
- `src/lib/api.ts`: browser-side backend calls
- `src/app/api/test-drive/route.ts`: server-side CAPTCHA validation and test-drive writes
- `src/components/CustomerApp.tsx`: session handling and password-recovery redirect
- `src/components/CustomerPortal.tsx`, `AuthFlow.tsx`: the Figma screens

## Not built yet
Inquiry conversation view (replies), mark-notification-as-read, "remember me", and test-drive form prefill from profile.
