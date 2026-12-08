# Authentication setup

Sign-in and account creation use Supabase Auth. The application does not include credentials or create a Supabase project automatically.

1. Create a Supabase project and enable Email authentication.
2. Copy `.env.example` to `.env.local`.
3. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` using the project's API settings. The publishable/anon key is intended for browser use; never put a `service_role` key in this application.
4. In Supabase Auth URL settings, allow the local callback `http://127.0.0.1:4173/auth.html` and add the deployed auth page URL for production.
5. Start the app with `npm run dev`. Register an account through Create account, then use Sign in. If email confirmation is enabled, confirm the message sent by Supabase before signing in.

When Supabase settings are absent, the sign-in button opens the sample workspace in demo mode and does not authenticate an account; account creation remains unavailable. Configured workspace sessions are checked against Supabase and can be ended from the profile menu. This client-side page gate is not a substitute for server-side authorization on future private APIs; protect application data with appropriate Supabase Row Level Security policies.
