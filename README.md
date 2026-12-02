# Mpho Lefophane OT Administrative

Patient records, treatment, billing and practice records for **Mpho Lefophane Occupational Therapy** (Pretoria; at the rooms and at home, school or work). It's an installable web app (PWA) backed by Supabase, built by Blue Monday Studios from KN Physio Administrative 1.3.0 (itself built from Vitastar Records). Invoicing, medical aid claims tracking, payments, expenses and the tax-year pack are built in: no other accounting or billing software is needed.

The full specification and decisions are in [`CLAUDE.md`](CLAUDE.md). **Setting it up:** [`SETUP.md`](SETUP.md).

## Run it locally

```bash
npm ci
cp .env.example .env.local      # fill in the Supabase URL and publishable key
npm run dev
```

## Checks

```bash
npm run typecheck
npm test                        # unit tests (Vitest)
npm run test:db                 # database rules on a throwaway PostgreSQL 16 (uses PGHOST, PGUSER, PGPASSWORD)
```

`npm run test:db` must end with `ALL TESTS PASSED`. It uses a fake stand-in for Supabase's auth and storage, so **never** point it at the real project.

Walkthroughs (headless browser, fake Supabase): `VITE_SUPABASE_URL=https://fake.supabase.co VITE_SUPABASE_PUBLISHABLE_KEY=test npm run build`, `npx vite preview --port 4173`, then `node e2e/phase0.cjs` … `node e2e/phase8.cjs`. Screenshots go to `screenshots/`.

## What's protected, in plain words

- Only staff can get in, with a password and (once switched on) a code from an authenticator app.
- Only clinicians (Mpho) see clinical notes and clinical documents; the developer's account can't.
- Every time someone opens a patient's clinical record or a document, it's logged.
- Signed notes, documents, patients and issued invoices can't be deleted or quietly changed.
