# Medicine Tracker

[Open the web app](https://superb-youtiao-3fae33.netlify.app/)

Medicine Time helps people plan doses, set reminders, and review their medication history. The Android and web clients share an Expo SDK 58, React Native, and TypeScript codebase. Supabase provides authentication and data storage.

## Features

- Schedule daily medicines or select individual dates.
- Record taken and skipped doses and filter the history.
- Download or share a 7-day or 30-day dose report.
- Keep a health journal and save articles.
- Configure reminders and display preferences per device.

## Run locally

Use Node.js 22.13+ or a newer LTS release, npm, and a Supabase project for development.

1. Run `npm ci` from the repository root.
2. Copy `.env.example` to `.env.local`. Set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` from your development project. Client variables are visible in the app. Never put a service role key here.
3. In a **new** Supabase database, run [schema.sql](supabase/schema.sql) followed by [health.sql](supabase/health.sql). The [schedule migration](supabase/add_schedule_dates.sql) is for older installations.
4. Configure Supabase Auth email redirects for your development URL. Deploy the [delete-account function](supabase/functions/delete-account) separately to enable account deletion.
5. Run `npm run web` for the browser or `npm start` for the Expo development server.

## Quality checks

```sh
npm run lint
npx tsc --noEmit
node --test --test-isolation=none tests/*.test.mjs
```

Use synthetic data when testing. Verify notification permissions, sound, and background delivery on a physical device before relying on reminders.

## Web deployment

Set the two public Supabase variables before running `npx expo export --platform web`. Publish only the resulting `dist/` directory to Netlify. The [redirect rules](public/_redirects) support direct visits to login, signup, and tracker routes. Verify email confirmation and password recovery against the production URL after deployment.

Medicine Tracker is a tracking aid. Follow the medication instructions provided by your healthcare professional.
