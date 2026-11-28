# 90 TikTok posts: brideonfilm + afterdark, both for brides

**Status, 2026-11-28 (the user's decisions that day):**
- **Both accounts target brides.** afterdark's party posts are gone; its 11
  party wake-up clips are in `Personas - marketing/afterdark/wakeup-reels-party/`.
- **90 posts, 45 per account, one a day:** 39 slideshows + 6 videos (one a
  week) each. After 30 days we read the results.
- **Each face lives on one account:** brideonfilm shows Mara and Liv
  (alternating, 35 clips), afterdark only Juno (17 clips). Nobody meets the
  same woman on both accounts, and the 30 days test one recurring face
  against two. A clip returns on its account only with another frame (34+
  days later on brideonfilm, 17 on afterdark), is a video at most once, and
  no hook is used twice across both accounts.
- **Posting: hybrid now, full automation later.** Postiz sends daily TikTok
  drafts; you post (AI label on, trending sound). In parallel, TikTok's
  audit of the developer app for Direct Post; once approved, posts go out
  by themselves with licensed music in the file and the AI flag set
  through the API.
- **No web-demo screenshots:** the app beats wait for your new recordings.
- **Clips: 52, all made, no more needed:** 22 new ones and the 30 selfie
  clips of 2026-11-21 (`Personas - marketing/test/`). The 8 that failed on an
  empty MiniMax balance were skipped.
- Posts and clips: `marketing/posts/tiktok-60/posts.mjs`. Faces:
  `Personas - marketing/tiktok-60/clips/{mara|liv|juno}-NN/frame-1..3.jpg`,
  made by `web/scripts/hooks.mjs`; one contact sheet per account beside them.

Original plan (60 posts, one a day per account) follows.
**Mostly photo slideshows**: about 23 slideshows and 7 videos per account. MiniMax makes every AI asset. Hooks are worded as **advice or
POV**, never as "I did this", and every post carries the AI label
(`marketing/CLAUDE.md` rules 1–4).

## What the references do (analysed from 20 screenshots)

Accounts: Flora (Scene) and youth.days / Bride Archive (Once). The hits are
7.7K likes with **5.4K saves**, 18.4K likes with **15.6K saves**, and 1.2M
likes with **219K saves**. They are saved more than they are shared, so
the content works as *an idea to keep for my wedding*.

**The six-beat arc** (the same in every slideshow and every video):

| # | Beat | What is on screen | Why it holds |
|---|---|---|---|
| 1 | **The face** (4–5 s, or slide 1) | A woman crying or close to tears, as a selfie. Setting: a plane, a car at sunset, or the venue. The ring is visible and a hand touches her face. | The emotion comes before the explanation, so the viewer has to find out *why*. |
| 2 | **The object** | A QR code placed beautifully: a napkin with hydrangea and "Scan this", petal cones on the ceremony chairs, an easel sign "TAKE 24 PHOTOS EACH". | Decor that brides save as an idea. It has nothing to do with the app yet. |
| 3 | **The magic** | Lock Screen Live Activity: name, "9h 50m left", the 37 · **36** · 35 roll counter. | "nothing to download". LEFT's App Clip has exactly this. |
| 4 | **The constraint** | The camera with a big shot counter, flash · 0.5x · 1x · 2x. | "36 shots like a real disposable." |
| 5 | **The wait** | The album locked: blurred tiles, "Reveal in 21h 43m". | Anticipation. This is LEFT's developing gallery (blurhash + countdown). |
| 6 | **The payoff** | Developed album: a couple photo full-bleed, "4,686 Photos · 357 Joined", grid. | Big numbers and "moments I didn't know happened". |

**Craft details that carry it:**
- Text is TikTok's **native text box**: white rounded box, black sans, 2–3
  lines, an emoji at the end (😭 💕 👀 🤯). It reads as a person, not an ad.
- The brand is **never named in the slides**; it shows only in the app UI.
  Captions are hashtags only (`#wedding #weddingtiktok #bridetobe`).
- App shots are **a phone held in a hand** in a real place (curtains, a
  restaurant), never a flat screen recording.
- Every line opens a loop that the next slide closes: "the most brilliant
  idea…" → "On every table…" → "We scanned it and…".
- The house rule "Scan the QR & NO NUDE please" is printed on every sign:
  a real detail that makes it feel lived.

## How LEFT maps onto it

| Beat | LEFT asset | Who makes it |
|---|---|---|
| 1 Face | Mara / Juno / Liv (weddings); afterdark personas (parties) | Me (MiniMax image-01 / Hailuo) |
| 2 Object | AI table/sign/chair scenes **with our real QR** composited in | Me (AI scene + real QR overlay) |
| 3 Magic | **App Clip Live Activity** on the Lock Screen | You: record it |
| 4 Constraint | 13 camera, "17 left", counter rolling | You: record it |
| 5 Wait | Developing gallery, countdown, blurred tiles | You: record it |
| 6 Payoff | Developed album hero + grid (Lena & Tom demo film) | You: record it |
| End | App Store page / leftmoment.com | You: recording or screenshot |

Slideshows use **stills** of beats 3–6 (I cut frames from your recordings
and put them into a hand-held-phone mockup photo). Videos use the
recordings themselves, with zoom-ins on the counter, the countdown and the
numbers.

## Hooks (advice/POV versions of the reference lines)

Weddings (brideonfilm):
1. Brides, please do this at your wedding 😭 → the idea nobody tells you about
2. the wedding idea that made our whole family cry 😭 (no "I": the face is a mood, the text is the idea)
3. POV: the album opens the morning after your wedding 😭
4. everyone says "no phones at weddings"… do the opposite. best idea ever 🥹
5. POV: you see your wedding through 120 pairs of eyes
6. brides-to-be, you need this before your big day 😭
7. POV: your guests caught every moment you missed 💕
8. wedding idea: give every guest a disposable camera. on their phone 📸
9. instead of hiring a second photographer… do this
10. POV: nobody can see the photos until the next morning 🔒

Second lines (beats 2–6), reworded per post:
- "put a little QR code on every table 👀" / "on every chair" / "at the entrance"
- "guests scan it and their phone turns into a disposable camera. nothing to install 🤯"
- "24 shots each, like a real disposable 📸"
- "the photos stay hidden until the party is over 🔒"
- "the next morning: hundreds of photos you never knew existed 😭💕"

Parties (afterdark), same arc, party faces (laughing, hungover the morning after):
- POV: the photos from last night just developed 😭
- birthday idea: nobody sees the photos until the morning
- POV: 10 shots each for the whole night
- tag the friend who'd waste all their shots by 10pm

## Production plan

**Phase A (now, no recordings needed): the hooks**
- 45 face stills for slideshows (image-01, persona as subject reference,
  realism suffix from `accounts/bride-on-film.md`).
- 15 face clips, 5 s, for videos (the existing `reels.mjs` pipeline plus new
  shot lists). Tears in about half, laughing or "OMG" in the rest.
- About 15 "object" scenes: tables, chairs, signs, a guest book, an empty
  space where the QR goes.
- Cost estimate, 2 takes each: 120 stills × ~$0.0035 ≈ $0.40, plus 30 clips
  × $0.20–0.45 = $6–13.50, plus 20 % retries ≈ **$8–17**.

## Sound

The references used "Young And Beautiful" (Lana Del Rey), "I've Seen It"
(Olivia Dean) and "Ordinary" (Alex Warren). These are chart songs, so they
**are not put into the files** (rule 5). Each post's `NN.txt` names a
**sound to pick in the TikTok app** when you post the draft: one of the
reference songs or a current trend sound. TikTok slideshows get their
sound in the app anyway.

Risk: brideonfilm and afterdark promote LEFT. On a **business account**,
TikTok offers only the Commercial Music Library, so these songs are not
available. On a **personal account** they are available, but using them in
promotional content is not covered by TikTok's music licence: the sound can
be muted or the post taken down. A `trend-researcher` run before each week
lists the current trend sounds, with commercial-library alternatives next
to them.

**Phase B (after your recordings): assembly**
- `slideshow` renderer: 6 slides at 1080×1920, native text boxes, LEFT look
  on the stills, the real QR composited into the object scenes.
- `video` editor (ffmpeg): face 4 s → object 1.5 s → recordings with
  punch-in zooms → end card (App Store / website), music from
  `marketing/music/`, text synced to beats.
- Each post goes into `autopost/inbox/{account}/NN.mp4` (or `NN/` with
  slides) + `NN.txt` caption.

**Phase C: posting**
- `autopost.config.json`: brideonfilm 19:00, afterdark 20:30, US Eastern.
- TikTok via Postiz lands as a **draft**: you open it, turn on the **AI label**,
  and post. Slideshows: Postiz supports TikTok photo posts; check it on the
  first one.

## What I need from you (screen recordings, 5–8 s each, iPhone)

| File | What |
|---|---|
| `lockscreen.mov` | Lock Screen with the clip's Live Activity (counter + countdown) |
| `camera.mov` | 13: one shot, counter rolls 17 → 16 |
| `developing.mov` | developing gallery, blurred tiles + countdown, slow scroll |
| `album.mov` | developed album (Lena & Tom), hero then scroll, open one photo |
| `qr.mov` | 09: the QR, or a second phone scanning a printed card |
| `appstore.mov` | the App Store page, scrolled once |
| `website.mov` | leftmoment.com on the phone, scrolled once |
| **in-hand** (optional, big win) | 2–3 of the above filmed with a second phone, phone in hand, real room |

## Open point

- `marketing/CLAUDE.md` says never write "no download". Since the App Clip
  (iPhone) and the web camera (everyone else), guests really do not install
  anything. Proposal: allow "nothing to install" / "no app needed for
  guests". Your call.
