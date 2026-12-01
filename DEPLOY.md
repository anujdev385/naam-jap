# Deployment guide (free tiers)

This app runs in two modes:

- **Local only (default):** no account, no backend. All data stays on the device in IndexedDB.
- **With cloud sync (optional):** Supabase stores backups and syncs across devices after sign-in.

Both use only free tiers: Vercel Hobby for hosting and Supabase Free for the database and auth.

---

## 1. Put the code on GitHub

```bash
cd naam-jap
git add -A
git commit -m "Naam Jap MVP"
# Create an empty repository on github.com, then:
git remote add origin https://github.com/<your-user>/naam-jap.git
git push -u origin main
```

## 2. Deploy to Vercel (free)

1. Go to https://vercel.com, sign in with GitHub, and choose **Add New → Project**.
2. Import the `naam-jap` repository. Framework preset: **Next.js** (detected automatically).
3. Leave the build settings as they are (`npm run build`, output `.next`).
4. Click **Deploy**. You will get a URL such as `https://naam-jap.vercel.app`.

The app works immediately at that URL in local-only mode.

## 3. Create the Supabase project (only for cloud sync)

1. Go to https://supabase.com and create a free project. Choose a region close to your users.
2. Open **SQL Editor → New query**, paste the contents of `supabase/migrations/0001_init.sql`, and run it.
   This creates the tables and the Row Level Security policies. Check that **Table Editor** shows `mantras` and `jap_records` with RLS enabled.
3. Open **Project Settings → API** and copy:
   - **Project URL**
   - **anon public** key (not the `service_role` key, which must never reach the browser)

## 4. Connect the app to Supabase

In **Vercel → Project → Settings → Environment Variables**, add:

| Name | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | your Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | your anon public key |

Then open **Deployments → Redeploy** so the new values are built in.

## 5. Allow the sign-in link to return to your app

In Supabase, open **Authentication → URL Configuration**:

- **Site URL:** `https://naam-jap.vercel.app` (your real URL)
- **Redirect URLs:** add `https://naam-jap.vercel.app/profile` and `http://localhost:3000/profile` for local testing.

Without this step the magic-link email will not return the user to the app.

## 6. Test the cloud flow

1. Open the app, go to **Profile**, enter your email, and click **Send sign-in link**.
2. Open the link from the email. You should land back on **Profile** and see "Signed in as …".
3. Go to **Settings** and switch on **Cloud sync**.
4. Record some Jap, then press **Sync now** on the Profile page.
5. Open the app on a second device (or a private window), sign in with the same email, enable cloud sync, and press **Sync now**. Your counts should appear.

## 7. Install as an app (PWA)

- **Android (Chrome):** open the URL, then **⋮ → Install app** (or accept the banner).
- **iPhone (Safari):** **Share → Add to Home Screen**. iOS does not show an install banner.
- **Desktop (Chrome/Edge):** use the install icon in the address bar.

The first visit must be online so the service worker can cache the app. After that it opens and records Jap without internet.

---

## Local development

```bash
npm install
cp .env.example .env.local   # optional: fill in Supabase values
npm run dev                  # http://localhost:3000
npm test                     # unit tests
npm run build && npm start   # production check
```

## Notes and limits

- **Reminders** work only while the app is open. Background push notifications need a push service, which is outside the free MVP.
- **Haptic feedback** is not available on iOS Safari; the setting simply has no effect there.
- **Data stays on the device** unless cloud sync is on. Clearing browser site data deletes it, so use **Settings → Export my data** for backups.
- Cloud sync uses last-write-wins by timestamp. Two devices counting the same mantra on the same day produce two records, and both are included in the totals.
