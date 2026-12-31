# Onio

Smart monitoring for onion storage.

## Layout

- `src/app/(marketing)` — landing, blog, legal pages
- `src/app/(auth)` — sign in, sign up, password recovery
- `src/app/(app)` — signed-in warehouse app
- `src/components` — UI, marketing, auth and warehouse views
- `src/content` — blog posts, FAQ and legal copy
- `src/lib` — account, i18n, Supabase and site helpers
- `public/brand` — logo marks
- `firmware` — starter module firmware
- `supabase` — draft schema

## Local setup

Copy `.env.example` to `.env.local`, add the Supabase URL and publishable key, then run `npm run dev`.
