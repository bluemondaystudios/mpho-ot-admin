# mpho-ot-admin

Private practice-admin app for **Mpho Lefophane Occupational Therapy** — clients, schedule, SOAP session notes and invoicing. Same stack and brand as the public site (React 18 + Vite + Tailwind), backed by Supabase.

## Features
- **Today** — today's and next-7-days appointments, outstanding balance, and past appointments still marked "scheduled" that need closing off.
- **Schedule** — Monday–Sunday week view; book home / school / workplace / rooms / virtual visits (address pre-fills from the client's address or school).
- **Clients** — demographics, guardian & school (paeds), referral, diagnosis + ICD-10, medical aid details, POPIA consent flag, status (active / waitlist / discharged).
- **Session notes** — SOAP + goals, optionally linked to an appointment.
- **Invoices** — draft → issued → paid/void. New invoices auto-fill with the client's completed, un-invoiced sessions. Tariff & ICD-10 per line, medical-aid or private bill-to, part payments, print / save-as-PDF.
- **Settings** — practice details (HPCSA, BHF practice no., VAT, banking) printed on invoices; service catalogue with default durations, prices and tariff codes.

## Run locally
```
npm install
npm run dev
```
With no Supabase keys the app runs in **demo mode**: fictional data in the browser's localStorage, no login.

## Connect Supabase
1. Create a project (choose a region close to South Africa, e.g. `eu-west`/`af-south` where available).
2. **SQL Editor** → paste and run `supabase/migrations/0001_init.sql`.
3. **Authentication → Providers → Email**: keep email enabled, **turn off "Allow new users to sign up"**.
4. **Authentication → Users → Add user** for Mpho (and anyone else), then grant access in the SQL editor:
   ```sql
   insert into public.staff (user_id, full_name)
   select id, 'Mpho Lefophane' from auth.users where email = 'her@email';
   ```
   Row Level Security blocks everything for users not in `staff`.
5. **Authentication → URL Configuration**: set Site URL to the deployed admin URL and add `<url>/reset-password` as a redirect URL.
6. Copy `.env.example` to `.env.local` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (Project Settings → API). The anon key is safe in the browser; never use the `service_role` key here.

## Deploy
Any static host works (`npm run build` → `dist/`). It is a single-page app, so the host must rewrite unknown paths to `/index.html` (Netlify `_redirects`, Vercel rewrites, Cloudflare Pages does this by default). Set the two `VITE_SUPABASE_*` variables in the host's build settings. Keep it on its own subdomain (e.g. `admin.mpholefophaneot.co.za`); the page is marked `noindex`.

## Structure
- `src/lib/db.js` — data layer; Supabase or `localDb.js` (demo) behind the same API
- `src/lib/invoicing.js` — draft-invoice creation from unbilled sessions
- `src/pages/*` — one file per screen; `src/components/*` — forms and shared UI
- `supabase/migrations/` — schema, RLS policies, invoice-number sequence

## Compliance notes
This holds health information (special personal information under POPIA). RLS restricts all data to staff; also enable MFA for staff accounts in Supabase, and keep signed consent forms on file — the app only records that consent exists.
