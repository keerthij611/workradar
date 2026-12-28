# WorkRadar

A manager's morning decision queue across Slack, Jira, GitHub and Email. Demo data only.

**Live app:** https://workradar-xi.vercel.app

**Design:** https://claude.ai/artifact/QsdXNSki1FSroGfWmGueRg

## Sign in
Press **Use the demo account**, or create an account with an email or mobile number and a password. Accounts are kept in your browser only; nothing is verified or sent. This is a demonstration, not real security.

## Run it
Needs Node 20.16 or later (22 recommended).

    npm install
    npm run dev        # http://localhost:3000

It works with no keys: changes are saved in the browser. The opening summary was written by AI in advance; after changes it is written by rules.

## Optional keys (.env.local)
Copy `.env.example` to `.env.local`.

**Supabase (saves actions in a database)**
1. In your project, open SQL Editor, paste `supabase/schema.sql` and run it.
2. Authentication > Sign In / Providers: turn on "Allow anonymous sign-ins".
3. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.

**Gemini (AI summary)**
Create a key at https://aistudio.google.com and set `GEMINI_API_KEY`.

Restart the app after changing keys. The Activity page says where changes are saved.

## Put it online (Vercel)
1. Upload this folder to a GitHub repository. `.env.local` must not be uploaded.
2. In Vercel: Add New > Project, pick the repository.
3. Add the three variables above under Environment Variables, then Deploy.

## Test
    npm test                                        # rules and AI checker
    BASE_URL=http://localhost:3000 npm run test:browser   # needs the app running and Microsoft Edge

## Documents
`docs/`: PRD (PDF), AI workflow (PDF), demo script, screenshots.
