# autopost — videos to TikTok and Instagram through Postiz

Decided with the user (2026-11-24): [Postiz](https://postiz.com) (open source),
self-hosted **on the laptop**, free. A finished video goes into `inbox/`, one
command schedules it, and from then on:

- **TikTok:** at the slot time the video lands in the TikTok app as a **draft**
  (you get a notification). Open it, add the sound, turn **AI-generated
  content** on, post. TikTok drops drafts after 24 h.
- **Instagram:** at the slot time it is **published** as a Reel with the
  caption. Nothing to do.

The laptop must be **on and awake at the slot times** (Docker and the tunnel
start with Windows). A post due while it was off goes out late or fails —
check the Postiz calendar after a trip.

## Every week

1. Put finished videos into `inbox/{account}/`, e.g. `inbox/afterdark/07.mp4`,
   with the caption in `07.txt` next to it (optional; the account's hashtags
   from `autopost.config.json` are added under it). Name order = posting order.
2. ```powershell
   cd marketing/autopost
   node autopost.mjs schedule --dry
   ```
   shows which video gets which slot. Then without `--dry` to send.
3. `node autopost.mjs status` shows what is queued and when it runs out.

Every video gets the account's next free time from `times` (one post per
time per day: `["12:00", "18:30"]` is two a day). Scheduled files move to
`scheduled/{account}/` and are recorded in `state.json`.

## Setup (once, about an hour)

### 1. The laptop

- Docker Desktop → Settings → General → **Start Docker Desktop when you sign
  in** on.
- Windows → Settings → System → Power → **sleep when plugged in: Never**.

### 2. A public address: Cloudflare Tunnel (free)

TikTok and Instagram fetch each video from Postiz over HTTPS, and their
logins redirect back to it, so Postiz needs a public address.
`leftmoment.com` is on Cloudflare already.

1. dash.cloudflare.com → **Zero Trust → Networks → Tunnels → Create a tunnel**
   → Cloudflared → name `postiz`.
2. Copy the Windows install command it shows
   (`cloudflared.exe service install eyJ…`) and run it in an **admin**
   PowerShell. The tunnel now starts with Windows.
3. **Public hostname:** subdomain `postiz`, domain `leftmoment.com`, service
   `http://localhost:4007`. Save.

### 3. Postiz

```powershell
cd marketing/autopost
copy .env.example .env
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Put that string into `.env` as `JWT_SECRET`, then:

```powershell
docker compose up -d
```

The first start downloads ~2 GB and takes a few minutes. Open
https://postiz.leftmoment.com, **create your account**, then set
`DISABLE_REGISTRATION=true` in `.env` and run `docker compose up -d` again —
the page is public, nobody else should be able to sign up.

Postiz → **Settings → Public API** → copy the key into `.env` as
`POSTIZ_API_KEY`.

### 4. TikTok developer app

1. developers.tiktok.com → log in (any TikTok account) → **Manage apps →
   Connect an app**.
2. App details: name `LEFT`, category Photo & Video, website
   `https://leftmoment.com`, terms `https://leftmoment.com/terms`, privacy
   `https://leftmoment.com/privacy`.
3. Products: **Login Kit** and **Content Posting API**. Scopes:
   `user.info.basic`, `video.upload`. Direct Post is not needed.
4. Login Kit → redirect URI:
   `https://postiz.leftmoment.com/integrations/social/tiktok`.
5. **URL properties → verify** `https://postiz.leftmoment.com/` (TikTok only
   pulls videos from verified addresses). Choose the DNS TXT record and add it
   in Cloudflare DNS.
6. Client key and secret into `.env` (`TIKTOK_CLIENT_ID`,
   `TIKTOK_CLIENT_SECRET`).
7. Use the **Sandbox** first: add your TikTok accounts as target users and
   test one draft. For real use, **submit the app for review** (a form; it
   asks for a short screen recording of the flow in Postiz). Until TikTok
   audits the app, **at most 5 TikTok accounts** can receive uploads in 24 h.

### 5. Instagram developer app

Each Instagram account must be a **Creator account** (Instagram → Settings →
Account type and tools → Switch to professional account → Creator). It still
looks personal; the category label can be hidden.

1. developers.facebook.com → **Create app** → use case **"Manage messaging &
   content on Instagram"** → Instagram API with Instagram Login.
2. **App roles → Roles → Add people → Instagram Tester** for every account;
   accept the invite in each account (Instagram → Settings → Website
   permissions → Tester invites). The app can stay in development mode: it
   only ever posts to accounts that have a role on it, so no App Review.
3. API setup with Instagram business login → **Business login settings** →
   redirect URL:
   `https://postiz.leftmoment.com/integrations/social/instagram-standalone`.
4. Instagram app ID and secret into `.env` (`INSTAGRAM_APP_ID`,
   `INSTAGRAM_APP_SECRET`), then `docker compose up -d`.

### 6. Connect the accounts

Postiz → **Add Channel** → TikTok, then **Instagram (Standalone)**, once per
account. To add a second account of the same platform, log out of the first
one on tiktok.com / instagram.com in that browser first.

```powershell
node autopost.mjs accounts
```

lists every channel with its id. Put the ids into `autopost.config.json`,
one block per account (copy the `afterdark` block for the next one):

```json
"afterdark": {
  "tiktok": "clx…",
  "instagram": "clx…",
  "times": ["18:30"],
  "hashtags": "#lastnight #morningafter"
}
```

Leave `tiktok` or `instagram` empty to skip that platform for an account.

## Limits to know

- **Instagram's API cannot set the "AI info" label.** Rule 4 in
  `marketing/CLAUDE.md` wants it on every AI post. Either add it right after
  the post goes out (edit post → AI label, if your app offers it), or leave
  `instagram` empty for AI-only accounts and post those by hand.
- TikTok's draft keeps only the video and a title (the first caption line,
  90 characters); paste the rest of the caption in the app if you want it.
- Sounds added by the API are not TikTok's library sounds, which is why the
  sound is added in the app.
- The laptop is the server: if it is off, nothing posts.
- `docker compose logs -f postiz` when a post fails; Postiz's calendar shows
  the error on the post.
