# Pehno

**Pehno** (Hindi for "wear it") is AI virtual try-on for fashion **creators and brands**: creators make try-on photos and videos with outfits from any brand, without physical samples. Brands see which designs people want before they manufacture them.

Core loop: design → creator content → viewer tries it on → pre-order → brand manufactures.

---

## Status

| Flow | Status |
|---|---|
| Creator: wardrobe (add items from any brand), Studio (photo **or video** + multi-brand outfit → look), save as post | ✅ built (mock AI) |
| Creator: **Live mirror** — outfits drawn on you in real time through the camera (AR), then capture a photo or 5 s clip for the AI | ✅ built (free, runs in the browser) |
| Public post page with "Virtually styled · AI" label and product links | ✅ basic version |
| Brand: upload designs, approve/reject creator posts, dashboard | ⏳ next |
| Viewer: "Try it on me" on a post, tracked pre-order link | ⏳ after brand |
| Real login (Cognito), DynamoDB, S3, real try-on AI | ⏳ when we deploy (needs your OK) |

Right now **everything runs on your Mac for free**: no AWS, no API keys.

---

## Setup (one time)

1. **Node 22**: this project needs Node 20+ (installed via nvm). The `.nvmrc` file pins it.
   ```bash
   nvm install 22
   nvm alias default 22
   ```
2. **Install packages**
   ```bash
   cd ~/Desktop/PEHNO
   nvm use
   npm install
   ```
3. **Settings file**: copy the example and add a random secret:
   ```bash
   cp .env.example .env.local
   openssl rand -hex 32   # paste the output after SESSION_SECRET=
   ```
   `.env.local` is git-ignored, so secrets never get committed.

## Run locally

```bash
npm run dev
```
Open http://localhost:3000.

**Try it:**
1. Click **I'm a creator** → type any handle (e.g. `riya.styles`). Dev login has no password.
2. **Wardrobe** → add a few clothing items (product photo + brand + link).
3. **Live mirror** → **Start camera** → allow camera access → pick items → they follow your body live. Then **Capture photo** or **Record 5s**. *Or* use **Studio** to upload a photo/video you already have.
4. On the result page → **Save as post** → **Posts** → **Open public link**.

The mock AI doesn't really dress you: photos get a placeholder with the outfit pinned on the side, and videos play back with the outfit overlaid. Swapping in a real provider later changes only `src/lib/tryon/`.

**How the live mirror works:** Google's free MediaPipe body-tracking model runs *inside your browser* and finds your shoulders, hips, knees and ankles about 30 times a second. The app cuts the plain background off the product photo and stretches it onto your body. Nothing is sent anywhere until you press Capture/Record. That capture is your *raw* camera image (without the overlay), and it goes to the try-on AI, which makes the realistic version.
- It looks like a well-fitted sticker, not real fabric. That's expected: real AI try-on is too slow for live video at our budget. It's best for tops, kurtas and dresses seen from the front. Sarees and side views are rough, and footwear/accessories aren't drawn yet.
- Product photos on a **plain white background** give the cleanest cut-out.
- **On your phone:** browsers only allow the camera on `localhost` or HTTPS. Run `npx next dev --experimental-https -H 0.0.0.0`, then open `https://<your-Mac's-IP>:3000` on the phone (same Wi-Fi) and accept the certificate warning.
- The model files live in `public/mediapipe/`. `npm install` creates them automatically (`scripts/setup-mediapipe.mjs`), so they aren't in git.

**Reset local data:** stop the server and delete the `.data/` folder.

Other commands: `npm run lint` (code style check), `npx tsc --noEmit` (type check), `npm run build` (production build).

---

## How the code is organised

```
src/
  app/                  pages; each folder is a URL
    login/              dev login (pick creator/brand)
    creator/            dashboard, wardrobe/, studio/, jobs/[jobId]/, posts/
    brand/              brand dashboard (next step)
    creator/mirror/     live AR mirror (camera + body tracking + capture)
    p/[postId]/         public post page
    api/files/          serves uploaded files locally (replaced by S3 signed links on AWS)
  components/ui.tsx     shared UI: buttons, cards, "Virtually styled" badge, media viewer
  lib/
    types.ts            THE DATA MODEL: User, Garment, TryOnJob, Post, Approval, AnalyticsEvent
    db/                 database adapter: local.ts (JSON file) → dynamo.ts later
    storage/            file adapter: .data/uploads → S3 later
    tryon/              try-on AI adapter: mock.ts → real provider later
    ar/                 live mirror: fit.ts (where to draw each garment), cutout.ts (remove photo background)
    auth/session.ts     dev login cookie (signed) → Cognito later
    analytics.ts        records views / try-ons / clicks + per-garment counters
.data/                  your local database + uploads (git-ignored)
```

**Adapters.** The app never talks to DynamoDB, S3 or an AI API directly. It talks to a small interface (`db`, `storage`, `getProvider()`). Locally those are free stand-ins; on AWS we plug in the real thing with a setting in `.env.local` (`DATA_BACKEND`, `TRYON_PROVIDER`).

**Rules built in:**
- Every result and post carries the **"Virtually styled · AI"** label, and it can't be removed (ASCI disclosure).
- Posts that use items from a **brand on Pehno** stay private until that brand approves them. Posts using only creator-added items publish right away.
- Uploads are type- and size-checked (photos 10 MB, videos 50 MB). Uploaded files can't run scripts.
- Viewer try-on photos will auto-expire after 24 h (`expiresAt`) for privacy.

---

## AWS plan (nothing created yet; we'll do this together, after your OK)

Before any deploy: check `aws configure`, then create a **$20 budget alert**.

Region: **ap-south-1 (Mumbai)**. Deploy tool: **SST** (infrastructure as code; turns this Next.js app into Lambda + CloudFront).

| Resource | What it's for | Expected monthly cost at MVP scale* |
|---|---|---|
| AWS Lambda | runs the pages + backend on demand (no always-on server) | $0 (free tier: 1M requests/month) |
| CloudFront | CDN in front of the app | $0 (free tier: 1 TB/month) |
| S3 (private bucket) | photos, videos, results, via signed links | ~$0–0.50 |
| DynamoDB (6 tables, on-demand) | the data model above | ~$0–1 |
| Cognito | real sign-up/login, creator and brand roles | $0 (free up to 10k monthly users) |
| CloudWatch Logs | error logs | $0 (5 GB free) |
| AWS Budgets | $20 alert | $0 |
| **Total AWS** | | **≈ $0–2 / month** |
| Try-on AI (third party, pay-per-use) | the real generation | per use: roughly $0.02–0.10 per photo; video costs much more per second. **To compare before choosing.** |

\* Estimates for a handful of test users. Check them on the AWS pricing pages before we deploy. Your ~$140 credits cover this many times over. The real cost driver is the AI provider, so every `TryOnJob` records `costUsd`.

**Change needed at deploy time:** Lambda caps request bodies at about 6 MB, so uploads will go straight from the browser to S3 (presigned upload links) instead of through the server.

---

## Next steps

1. **Brand flow**: brand uploads designs (with "unreleased" watermark), approves/rejects creator posts, dashboard of views / try-ons / clicks per design.
2. **Viewer flow**: "Try it on me" on public posts (upload photo → see result), tracked `/go/...` link to buy/pre-order.
3. **Pick the real try-on API**: compare cost per image, quality on Indian ethnic wear, and video support. Add it behind `src/lib/tryon/` (needs your OK, since it's paid).
4. **AWS**: `aws configure`, $20 budget alert, then SST + DynamoDB + S3 + Cognito adapters (needs your OK).
5. Live mirror upgrades: better cut-outs (AI background removal), sleeves that follow your arms, sarees/dupattas, footwear.
6. Later: real video try-on, body scan + fit, C2PA provenance metadata, payments.

Open questions: try-on provider; domain, social handles and IP India trademark check for "Pehno".
