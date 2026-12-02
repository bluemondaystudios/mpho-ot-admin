# Mpho Lefophane OT Administrative: build context

(The app is called **Mpho Lefophane OT Administrative**: “Administrative” under the name, as for KN Physio and Omnacare.)

Handoff document for **Mpho Lefophane OT Administrative**, the in-house patient records, treatment, billing and practice records system for **Mpho Lefophane Occupational Therapy**. It's built by Blue Monday Studios (GitHub org `bluemondaystudios`) **from the KN Physio Administrative code** (`bluemondaystudios/knphysio-admin` 1.3.0, commit `afd5a07`, itself built from Vitastar Records), the same starting point Omnacare used, reusing its stack, CI and conventions. Decisions below were made with the developer; don't reopen them unless the developer asks. Items marked **[CONFIRM]** still need an answer.

---

## 1. The practice and the people

- **Practice:** Mpho Lefophane Occupational Therapy, a one-therapist practice with rooms at **Intercare, The Tramshed**, Cnr Francis Baard & Lilian Ngoyi, Pretoria, 0002, and **mobile services**: therapy at the client's home, school or workplace (“Care that meets you”). 066 134 2941 · mpholefophane@icloud.com. Practice number **[CONFIRM]**.
- **Occupational therapist:** Mpho Lefophane. HPCSA number **[CONFIRM]**.
- **Services (from the website):** paediatric rehabilitation, infant and early intervention (developmental delay, prematurity, ASD, ADHD, CP, Down syndrome); school assessments and learning difficulties (handwriting, school readiness, sensory processing); mental health rehabilitation (individual and group); physical rehabilitation; home modifications; assistive devices; functional capacity and medico-legal assessments.
- **Clients:** children (with a parent or guardian) and adults; cash and medical aid.
- **Public website:** https://mpholefophaneot.co.za, from repo `bluemondaystudios/mpholefophaneot` (React + Vite, GitHub Pages). Bookings come by phone, WhatsApp and email (no online booking).
- **Users:** Mpho (clinician, admin; login **[CONFIRM email]**) and the developer (reception, admin, `admin@bluemondaystudios.co.za`; can't read clinical notes).
- **Separate from the other practices:** separate repo, separate database; each practice is its own responsible party under POPIA.
- **Developer:** Blue Monday Studios. Explain choices in plain language; the developer shares updates with a non-technical client.

## 2. The product

Custom software paid for **once**, with no software subscription, and **no third-party accounting or billing software**: invoicing, claims, payments, expenses and the tax-year pack are all in the app. Everything KN Physio 1.3.0 has (patients, medical aid, visits, clinical notes, documents, treatment plans and outcome scores, home programmes, referring practitioners and report letters, billing and claims, expenses, tax-year pack, diary, backup), adapted for occupational therapy. The only running cost is database hosting, which the practice pays directly to Supabase.

**Non-goals (for now):** electronic claim submission (needs a switching house; claims go through each scheme's portal and are tracked here), payroll, full accounting, a patient portal (KN Physio Go is not part of this app), lab integrations.

**VAT:** a setting, off (not VAT-registered), as in KN Physio: off prints **INVOICE**; on prints **TAX INVOICE** with the VAT number and 15%, frozen per invoice.

## 3. Decisions

| Decision | Choice | Why |
|---|---|---|
| Base code | KN Physio Administrative 1.3.0, before KN Physio Go (as Omnacare) | One therapist with mobile visits is the closest match; the patient app isn't wanted here |
| App type and layout | PWA; bottom tabs on phones, a left rail from 900px | Mpho moves between rooms, homes and schools |
| Repo | `bluemondaystudios/mpho-ot-admin` (public: code only) | No patient data or secrets ever go in Git |
| Address | `admin.mpholefophaneot.co.za` (custom domain set in GitHub Pages, DNS check passed) | Separate origin from the public site |
| Hosting | GitHub Pages via Actions (Pages source must be **GitHub Actions**) | Free |
| Backend | A new Supabase project in the practice's name, free plan to start, Pro once relied on. Project ref **[CONFIRM]** | As KN Physio: on free, the in-app Backup is the only copy |
| Users | Staff allowlist with role `clinician`/`reception` and an admin flag; sign-ups off | Same model as the other practices |
| Visit types | At the practice, **home visit**, **school visit**, **workplace visit**, video call, phone call (`encounter_kind` gained `school_visit` and `work_visit` in `0001_init.sql`). Default: at the practice | Mobile OT is core to the service |
| Sign-in | Email + password; authenticator code is the in-app switch (`require_mfa`), off to start | Turn it on once real records are in |
| Numbers | Patient files `ML-00001`, invoices `INV-0001` **[CONFIRM prefixes]**. Payment terms 30 days **[CONFIRM]**. Diary 08:00–17:00, one-hour slots **[CONFIRM hours]** (all changeable in Settings) | |
| Wording | “Patients” kept throughout for now (shared code and medical aid language) **[CONFIRM: or “clients”, as OTs often say]**; OT wording in the visit types, letters, home programmes, ICD-10 list, scales and expenses | |

## 4. Architecture

Same as Vitastar (and EDRAM): a React + Vite + TypeScript PWA on GitHub Pages; Supabase for Auth, Postgres and Storage. **Business rules live in the database** (`supabase/migrations/0001_init.sql`), not only in the UI:

- **Access:** `is_staff()`, `is_clinician()` and `is_admin()` all require an active staff row **and** `mfa_ok()` (`aal2`, or the practice has `require_mfa` off). `whoami()` works before MFA, so the app can tell someone they aren't set up yet.
- **No self-escalation:** nobody can change their own role, admin flag or active state (`guard_staff`). An admin therefore can't make themselves a clinician to read notes.
- **Clinical information** (`patient_clinical`, `clinical_notes`, `documents`) has **no table grants**. It's read and written only through security-definer functions, which check the role and **log each access** in `access_log`:
  - `patient_clinical_record(patient_id)` → `{summary, notes}`; others' unsigned drafts stay private
  - `save_clinical_summary(...)`, `save_note(...)`, `sign_note(id)`, `delete_draft_note(id)`
  - `add_document(...)` registers a file and returns its `storage_path`; **then** the app uploads to that path
  - `patient_documents(patient_id)`: clinicians see everything (logged); reception sees administrative kinds only
  - `log_document_open(id)`: call it before opening a file
- **Signed notes are permanent.** Corrections are addenda (`amends_note_id`). The database sets `signed_at`.
- **Documents are never changed or deleted.** Storage bucket `patient-files` is private. Uploads are allowed only to registered paths; reception can open administrative kinds only. Bucket `receipts` holds expense slips.
- **Billing**, as in EDRAM: gap-free numbers from the hidden `counters` table; issued invoices frozen; void with a reason (blocked while payments or claims exist); payments and claims only on issued invoices; totals and VAT calculated by the database. A `medical_aid` invoice needs a membership of the same patient and an ICD-10 code on every line.
- **Logs:** `audit_log` records every change. Rows from clinical tables are flagged `clinical`, and admins see those only if they're also clinicians. `access_log` records every look at clinical information. Both are readable by admins only.
- **Never deleted:** patients (archive), medical aid memberships (end-date with `valid_to`), expenses (soft delete), documents, and files.

## 5. Tech stack

React 19, Vite, TypeScript (strict), React Router (**hash router**), `@supabase/supabase-js` v2 (PKCE), TanStack Query, react-hook-form + zod, jsPDF + autotable, fflate, vite-plugin-pwa, Vitest. Fonts: DM Sans (text) and Playfair Display (headings), as on the website, bundled with `@fontsource` so the PWA works offline. Plain CSS with custom properties.

**Brand tokens** (from mpholefophaneot.co.za, its Tailwind palette): navy `#33465F` (main action, `--navy`), deep navy `#1E2A39` (top bar, sign-in, `--navy-deep`), coral `#E28A52` (accent, `--gold`), `#FBE6D9`, teal `#437D6A`, cream paper `#FFFDF9`, line `#E8E2D8`. Token names are kept from Vitastar so the CSS is shared. Logo: `src/assets/logo.png` (the heart mark cropped from the website's `logo.jpg`, 320px; the name is set in type beside it). Icons: `node scripts/make-icons.mjs`.

**Access-log noise:** every load of `patient_clinical_record` is logged, so its query has `staleTime` 60s and no refetch on window focus. Don't add refetches casually.

**Forms:** save errors are shown from the mutation's error state; wrap `mutateAsync` in `attempt()` (src/lib/attempt.ts) so a failed save never becomes an unhandled rejection.

**Gotchas carried over from EDRAM:** jsPDF can't draw the special spaces `Intl` uses in `en-ZA` amounts (use `plainSpaces`); inputs at 16px or more; `inputmode` for amounts and phones. **MFA re-checks** are keyed on the session's `aal`, not the token: the browser refreshes the token when you return from the authenticator app, and keying on the token restarted enrolment with a new QR code (fixed in 1.0.1; `e2e/phase0.cjs` guards it). **Also:** Supabase returns the MFA QR code as an unencoded SVG data URL; `safeSvgDataUrl()` re-encodes it. **Supabase refuses `DELETE`/`UPDATE` without `WHERE`** (safeupdate), even inside functions: use `where true` to mean every row. `db_tests.sql` checks every function for it, and the fake refuses a `WHERE`-less delete (migration `0011_icd10_import_fix.sql` fixed the ICD-10 import).

## 6. Repo layout

```
src/lib/            supabase, money, dates, phone, roles, idle, greeting (+ tests)
src/features/auth/  sign-in, MFA enrol/challenge, RequireAuth, StaffContext, idle sign-out
src/features/       dashboard, patients, billing, more (later: clinical, appointments, expenses, reports, settings, staff)
src/ui/             AppShell, Logo, Icon, Sheet, EmptyState, PageHeader, Field
src/styles/         tokens.css, base.css, app.css
supabase/migrations 0001_init.sql (schema and rules), 0002_grants.sql (exact rights for `authenticated`; nothing for anon)
supabase/tests      supabase_stub.sql (fake auth/storage; NEVER run on the real project), db_tests.sql
scripts/            db-test.sh, make-icons.mjs
e2e/phase0.cjs      headless walkthrough of sign-in and MFA against a fake Supabase, saves screenshots/
e2e/phase1.cjs      patients, medical aid, documents, settings, staff, as doctor and reception (uses e2e/fakeSupabase.cjs)
e2e/phase2.cjs      visits, clinical summary, notes, addenda, ICD-10, access log, and reception's limits
e2e/phase3.cjs      ICD-10 import, price list, cash and medical aid invoices, claims, payments, PDF, void, VAT
e2e/phase4.cjs      expenses, reports, export pack and backup (opens the ZIPs and checks their contents)
e2e/phase5.cjs      diary: booking, clash warning, check-in, registering a caller, cancel/delete, week view, hours
e2e/phase6.cjs      treatment plans and outcome scores with charts
e2e/phase7.cjs      activity library, home programmes, PDF and sending
e2e/phase8.cjs      referring practitioners, referred-by, progress and discharge letters
(The walkthroughs' test patients and wording come from Vitastar and KN Physio; they check the shared features.)
```

## 7. Setup (developer)

Step by step: **[SETUP.md](SETUP.md)**. The database goes in as one paste: `supabase/setup/all-migrations.sql` (generated by `npm run build:setup-sql`; `npm run test:db` checks it's up to date and passes every check), then `supabase/setup/add-first-staff.sql` (put Mpho's login email in). From a phone, use `supabase/setup/run-from-github.sql`: it downloads `all-migrations.sql` pinned to a commit and runs it in one transaction. **When migrations change, update the commit hash in that file** to the commit that last changed `all-migrations.sql`.

## 8. Security and law (general guidance, not legal advice)

- **POPIA:** health information is special personal information. Providers may process it for treatment (s32). The practice is the responsible party; Supabase is an operator (s21 agreement: its DPA). Report breaches (s22). No patient data in Git, logs, analytics or error trackers.
- **HPCSA record-keeping (Booklet 9):** generally at least 6 years after the last visit; for minors, until age 21; longer in some cases. Nothing is ever deleted. **[CONFIRM with the practice]**
- The browser only has the publishable key. `noindex`, `robots.txt` with `Disallow: /`, and `no-referrer`.

## 9. Phases

**Inherited from KN Physio Administrative 1.3.0** (and through it Vitastar Records): sign-in (authenticator switch), roles, patients and medical aid, documents, visits, clinical summary, notes (sign, addenda), access log, billing and claims, ICD-10 import, price list, expenses, tax-year reports and export pack, backup, appointments diary, treatment plans and outcome scores, home programmes (library, PDF, WhatsApp), referring practitioners and progress/discharge letters. See the KN Physio and Vitastar CLAUDE.md files for how each works; the code is the same except for the changes below.

- **Phase 0 (done, 1.0.0): the Mpho Lefophane OT version.** Copied from KN Physio 1.3.0 (`afd5a07`, which includes the ICD-10 import fix). Rebranded (name, heart-mark logo and PWA icons, navy/coral/cream, DM Sans and Playfair Display, PDF colours). Practice defaults (name, Intercare Tramshed address, phone, email, no practice number yet, `ML-` file numbers, 30-day terms, footer “Care that meets you.”, diary 08:00–17:00). **School visit** and **workplace visit** visit types (labels, icons, diary, WhatsApp reminder “your school visit from …”). OT ICD-10 starter list (children's development and learning, mental health, neuro and physical rehab, hand, work/insurance, Z50.7). Outcome scales: COPM performance and satisfaction, Barthel, Lawton IADL, MoCA, QuickDASH, PSFS, TUG; range-of-motion list led by the upper limb and hand. Home programme library grouped by OT skill area (fine motor, handwriting, visual perception, sensory, gross motor, hand & arm, daily living, cognition, coping & wellbeing, general; `exercises.body_area` check in `0009_exercises.sql`) with a starter list of 27 activities for Mpho to review and reword. Letters say “occupational therapy” and sign as “Occupational Therapist”; letter hints, referrer professions (teachers, school psychologists, paediatricians, case managers, attorneys) and the patient form's “Parent / guardian or next of kin” suit children. Expense labels for a mobile OT (travel first, therapy materials, test forms and assessment kits, HPCSA/OTASA). Database checks, 177 unit tests and all nine walkthroughs pass.
- **Next (confirm first):** a school and grade on the patient record, school/teacher reports, visit routes for mobile days (as Omnacare phase 2), group programmes for mental health, FCE/medico-legal report templates, importing existing records.

## 10. Working conventions

Work on a feature branch; open a PR and merge only when the developer asks. Before pushing: `npm test`, `npm run typecheck`, `npm run test:db` (local Postgres 16), and the walkthroughs (`VITE_SUPABASE_URL=https://fake.supabase.co VITE_SUPABASE_PUBLISHABLE_KEY=test npm run build`, `npx vite preview --port 4173`, then `node e2e/phaseN.cjs`), with screenshots at 390×844 and 1366×768. Send the developer screenshots of new screens. Keep secrets out of chat, the repo and logs.

## 11. Open questions for the practice

1. Supabase project (ref) and Mpho's login email.
2. Practice number (BHF/PCNS), HPCSA number, and bank details for invoices.
3. File and invoice prefixes, payment terms, and working hours for the diary.
4. Which OT tariff codes and fees are used most (for the price list), and how claims go to medical aids from medical aids today.
5. Which assessments and outcome measures Mpho uses (e.g. Beery VMI, Sensory Profile, COPM), and the wording of the home-programme activities.
6. Existing records to import (paper, spreadsheets)?
7. A higher-resolution logo (the website's is 1182×922 JPEG).
