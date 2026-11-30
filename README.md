# Toyota customer site (Next.js)

Built from the Figma export. Works in two modes with no code changes:

- **Placeholder mode** (default): no keys set. Vehicles, login, bookings, saved items, etc. use fake data kept in the browser.
- **Live mode**: copy `.env.example` to `.env.local`, fill in the two Supabase values, restart. Everything connects automatically.

```bash
npm install
npm run dev
```

## Plug in Supabase
1. Run `supabase/schema.sql` in the Supabase SQL Editor (keep "Confirm email" enabled in Auth).
2. Project Settings > API: copy the Project URL and the anon public key into `.env.local`.
3. Auth > URL Configuration: add your site URL (and http://localhost:3000) to the redirect list.
4. Optional: set `NEXT_PUBLIC_ADMIN_URL` so the "Staff portal" link opens the admin app.

Never put the service_role key in this project.

## Where things live
- `src/lib/api.ts`: every backend call (the only file that talks to Supabase)
- `src/components/CustomerApp.tsx`: session handling and password-recovery redirect
- `src/components/CustomerPortal.tsx`, `AuthFlow.tsx`: the Figma screens

## Not built yet
Inquiry conversation view (replies), mark-notification-as-read, vehicle photos, "remember me", test-drive form prefill from profile.
