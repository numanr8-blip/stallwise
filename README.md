# Stallwise

Keyword research, listing grades, shop analysis and AI listing copy for Etsy sellers.
"Stallwise" is a working name. Change it in `lib/config.ts`.

## Run it

Needs Node 22.13 or later.

    npm install
    cp .env.example .env.local
    npm run dev

With no keys it runs on invented data, labelled as sample data everywhere it appears.

| Setting | Turns on |
| --- | --- |
| `ETSY_KEYSTRING`, `ETSY_SHARED_SECRET` | Real keyword, listing and shop data |
| the two above, plus `APP_URL` and `TOKEN_KEY` | Sellers connecting their own shop |
| `ANTHROPIC_API_KEY` | The listing writer, niche and product ideas, brand builder, listing audit and review insights |

Tests: `npm test`. Set `TEST_DATABASE_URL` to a throwaway libSQL server to run them against that, with
`--test-concurrency=1`. It is wiped. Types: `npm run typecheck`.

## Put it online for free (Vercel and Turso)

For personal, non-commercial use, which is what Vercel's free plan allows.

1. Create a free database at https://app.turso.tech and copy its URL (`libsql://...`) and a token.
2. At https://vercel.com/new import this repository. Under Environment Variables add `TURSO_DATABASE_URL`,
   `TURSO_AUTH_TOKEN` and `SIGNUP_CODE` (a long password you make up), then deploy.
3. Open the address Vercel gives you and create your account with that code.

`vercel.json` runs the app in Mumbai (`bom1`). If your database is elsewhere, change it to the nearest Vercel region.
The tables are created on first use. Accounts made with a signup code get the Pro limits.

## Put it online on a paid server (Render)

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/numanr8-blip/stallwise)

`render.yaml` sets up a paid server with a disk. Signup is locked: find `SIGNUP_CODE` on the service's
Environment page in Render and enter it when you create your account. Add API keys on the same page.
`APP_URL` defaults to the Render address, so set it only for a custom domain.

## Where things are

- `lib/scoring.ts`: demand, difficulty and opportunity formulas
- `lib/grade.ts`: the A to F listing rules
- `lib/bulk.ts`, `lib/names.ts`, `lib/policy.ts`: bulk clean-up, shop names and shop policy, all run in the browser
- `lib/etsy.ts`: Etsy client (4 requests a second, retries short rate-limit waits)
- `lib/shops.ts`: connecting a seller's shop, encrypted tokens, refresh
- `lib/claude.ts`: the one place that calls Claude
- `lib/writer.ts`: the listing writer prompt and output checks
- `lib/ai-forms.ts`, `lib/ai-tools.ts`, `lib/history.ts`: the other AI tools (form, prompt and result) and their saved results
- `lib/usage.ts`: daily limits per plan
- `app/actions.ts`: every server action

Data is in one SQLite file by default. With `TURSO_DATABASE_URL` set it is in a hosted Turso database instead,
which hosts that keep no files, such as Vercel, need. `lib/db.ts` handles both.

## Connecting shops

The app asks Etsy for `shops_r` and `listings_r` only, so it can read a shop and its unpublished listings
and can change nothing. Register `APP_URL/etsy/callback` exactly on the Etsy app page; Etsy requires https.
Sign-ins are encrypted with `TOKEN_KEY` and deleted when a seller disconnects. Etsy ends a sign-in after
90 days without use, and the seller then has to connect again. If two servers refresh at once, the loser uses the winner's token.

## Before launch: Etsy's API terms

Read https://www.etsy.com/legal/api in full. The points that shape this product:

- Etsy must approve the app's purpose before the key works, and commercial use is requested separately.
- Section 5, item 25 forbids using the API to collect Etsy content "for purposes of analytics" without
  written authorisation. The keyword finder and shop analyser plausibly fall under this. Ask developer@etsy.com.
- Item 24 forbids automated analysis or scraping of Etsy data without written authorisation.
- Items 15 and 16 restrict marketing messages and order messages to Etsy members, so buyer email and
  follow-up features are left out.
- Listing content may be shown for at most 6 hours. The cache here lasts 1 hour. Saved keywords keep scores only.
- The terms and privacy policy are drafts. Have a lawyer check them. See "Legal pages" below.
- If Etsy member data is exposed, or you suspect it was, tell dpo@etsy.com and the affected sellers
  promptly, and within 24 hours of finding out.
- Give Etsy and connected sellers at least 30 days' notice before shutting the app down.

## Legal pages

`app/terms` and `app/privacy` describe what this code does today. Set `OPERATOR_NAME`, `SUPPORT_EMAIL` and
`GOVERNING_LAW` to remove the draft warning. Signup needs a ticked box and records which version was
accepted. When a page changes in substance, change `TERMS_VERSION` in `lib/config.ts` and everyone is asked again.
Update the privacy policy in the same change as anything that stores or sends new data.

Ask the lawyer about: liability wording for your customers' countries, consumer cancellation rights once
you charge, whether you need an EU or UK representative, transfers of data between countries, naming your
hosting provider and its backup period, and a data processing agreement with sellers.

## Not built yet

Revenue analytics (needs the extra `transactions_r` permission, so sellers would reconnect), payments, password reset and email verification,
logo and banner images, step-by-step product guides.
