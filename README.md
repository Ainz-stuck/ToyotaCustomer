# Toyota customer site (Next.js)

Built from the Figma export. Works in two modes with no code changes:

- **Placeholder mode** (default): no keys set. Vehicles, login, bookings, saved items, and inquiries use demo data kept in the browser. No real email is sent.
- **Live mode**: copy `.env.example` to `.env.local`, fill in the Supabase and server-only values, then restart.

```bash
npm install
npm run dev
npm test
```

## Plug in Supabase
1. For a fresh project, run `supabase/schema.sql` in the SQL Editor. For a project using the earlier schema, run `supabase/migrations/20261211000000_hardening.sql` and then `supabase/rate-limit.sql`. Keep "Confirm email" enabled in Auth. Leaked-password protection is unavailable on the current Free plan; enable it in Auth settings if the project is upgraded.
2. Run `supabase/toyota-lineup.sql` to sync the Toyota Philippines model names and official catalog images ([source](https://toyota.com.ph/vehicles), checked December 2, 2026). New models are added as reservation-only until dealership stock is confirmed. Existing dealership prices are preserved; reference specifications are added separately and labeled with their source.
   The lineup also includes provisional Philippine starting prices and key specifications from [Zigwheels Philippines](https://www.zigwheels.ph/new-cars/toyota), checked December 2, 2026; Hilux Fleet uses Toyota Philippines data. These are references, not dealership offers, and may differ from Toyota's official [price list](https://toyota.com.ph/price-list): verify before use and clear `catalog_source` when replacing a reference with verified dealership pricing. The Land Cruiser FJ price is not announced. The customer catalog displays each published vehicle's price, year, category, seating, summary, and variants; records without a price show “Price on request.”
3. Project Settings > API: copy the Project URL and anon public key into `.env.local`.
4. Keep the service role key server-only in `SUPABASE_SERVICE_ROLE_KEY`. It is used by the test-drive endpoint and must never use a `NEXT_PUBLIC_` name.
5. Authentication > Providers: keep Email sign-in enabled. Test-drive submissions require an authenticated customer account.
6. Auth > URL Configuration: add your site URL (and http://localhost:3000) to the redirect list.
7. Optional: set `NEXT_PUBLIC_ADMIN_URL` so the "Staff portal" link opens the admin app.

The public catalog uses a security-invoker view and row policy. Anonymous visitors can read only published, available or reserved vehicles, and cannot write to or read private inventory columns.

Test-drive requests are written by the server only for authenticated customers; direct browser inserts are blocked by RLS. Requests are limited to 3 per email and 10 per client IP per fixed 15-minute window. Preferred schedules use Philippine time (UTC+8).

Database policy checks are in `supabase/tests/security.test.sql`; run them with `supabase test db` against the local Supabase stack after applying the schema and lineup scripts.

## Where things live
- `src/lib/utils/api.ts`: browser-side backend calls
- `src/app/api/test-drive/route.ts`, `src/app/api/inquiries-services/route.ts`: server-side auth, rate-limit, booking, inquiry, and cancellation routes
- `src/components/layout/CustomerShell.tsx`: shared portal layout, navigation, session handling, and password-recovery flow
- `src/components/views/*`, `src/components/auth/AuthFlow.tsx`: App Router page views and authentication screens

## Not built yet
Mark-notification-as-read UI action and test-drive form prefill from profile.
