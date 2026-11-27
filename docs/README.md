# Rechobothworld Limited Platform

A Next.js + Supabase starter for the Rechobothworld Limited learning and business platform.

## Current state

This ZIP contains the project foundation, branded public pages, dashboard route placeholders, initial TypeScript helpers, and an initial Supabase schema. It is **not yet a production-complete LMS**. Authentication flows, role-protected routes, course CRUD, exams, project review, certificate PDF generation, Paystack webhooks, subscriptions and opportunity applications must be implemented and tested in subsequent milestones.

## Requirements

- Node.js 20.9+ (Node.js 24 is suitable)
- npm
- Supabase project
- Paystack business account for live payments (later milestone)

## Run locally

1. Extract the ZIP.
2. Open the extracted `rechobothworld` folder in VS Code.
3. In the terminal run:

   ```powershell
   npm install
   ```

4. Copy `.env.example` to `.env.local`.
5. Add your Supabase project URL and anon key to `.env.local`.
6. Start the app:

   ```powershell
   npm run dev
   ```

7. Visit http://localhost:3000.

The public landing page can be viewed before Supabase is configured. Database-backed functionality will require credentials.

## Supabase setup

1. Create a Supabase project.
2. Open SQL Editor.
3. Review `supabase/schema.sql`.
4. Run it in a development project.
5. Configure Storage buckets and access policies separately.
6. Add the project URL and anon key to `.env.local`.

Do not put the Supabase service-role key or Paystack secret key in client-side code. Do not commit `.env.local`.

## Brand

The starter uses a proposed palette:
- Purple: `#5B2C83`
- Deep purple: `#28133D`
- Gold: `#D4AF37`

Replace the temporary “R” mark with the official Rechobothworld Limited logo when the owner supplies it. Adjust the palette to the official brand guide if provided.

## Key business rules captured

- Admin manages courses; companies do not publish directly.
- Students can apply to admin-approved opportunities.
- Individual course purchases and subscriptions are planned.
- Course access has an admin-defined duration.
- Course content is structured into modules and lessons.
- Quick tests, module exams, milestone projects and portfolio submissions contribute to the course score.
- Certificate threshold is 70% for every course.
- Students may resubmit projects after feedback.
- Exams are timed and do not use camera monitoring.
- Certificates need unique public verification codes.
- Paystack is the intended payment provider.

## Before production

- Implement and test all RLS policies.
- Implement secure role assignment and admin provisioning.
- Verify Paystack transactions server-side and process signed webhooks idempotently.
- Never grant course access based only on a browser redirect.
- Add file type/size validation and private storage policies.
- Add exam timing enforcement and secure grading on the server.
- Review privacy, retention, backups, accessibility and deployment settings.
- Complete acceptance testing with the client.
