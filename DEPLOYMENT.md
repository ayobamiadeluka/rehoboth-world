# Rechobothworld deployment checklist

## Environment variables
Set these in the hosting provider's environment settings for Preview and Production:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or the legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY` supported by the app)
- `NEXT_PUBLIC_APP_URL`

Do not expose `SUPABASE_SERVICE_ROLE_KEY` or `PAYSTACK_SECRET_KEY` in any `NEXT_PUBLIC_` variable. Payment integration remains deferred in this release; do not enable checkout until the business owner configures and verifies Paystack.

## Supabase Auth
1. Set the production Site URL to the deployed domain.
2. Add the production domain and required preview domains to the Auth redirect allow-list.
3. Enable leaked-password protection in Supabase Auth security settings.
4. Confirm the private `profile-avatars` and `course-resources` buckets and their access policies remain private and owner/enrolment restricted.
5. Keep administrator role in trusted `app_metadata`; do not grant admin access using editable `user_metadata`.

## Before production
1. Run `npm install` and commit the lockfile.
2. Run `npm run build` and `npm run lint` locally.
3. Configure environment variables in the hosting provider; never upload `.env.local` to source control.
4. Deploy a Preview first and complete the smoke tests below.
5. Promote to Production only after the Preview checks pass.

## Smoke tests
- Sign in as a student; verify profile edits and JPG/PNG/WebP avatar upload, refresh and sign back in.
- Confirm a student cannot open an Arena or learning room without an active course enrolment.
- Confirm an active student can open lesson resources and submit a published assignment before its deadline.
- Confirm expired/not-yet-started enrolments and overdue assignments are rejected.
- Confirm duplicate assignment submissions are rejected and grading is restricted to administrators.
- Submit a course review as an eligible student; verify it remains pending until an administrator publishes it.
- Verify a real certificate code and an invalid code using the public verification page.
- Confirm admin analytics reflect lesson completion across active enrolled learners.
- Check consultancy, partnerships, insights, course management and dashboard navigation.
- Confirm the production browser receives the configured security headers.

## Scope note
This release completes platform hardening and deployment preparation. Paystack checkout, payment activation and subscription billing are intentionally not implemented in this batch.