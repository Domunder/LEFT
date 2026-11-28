# Bride on Film — `brideonfilm`

Decided 2026-11-21 with the user, after analysing `@lazybrideclub` (Once's
niche account): **one hook family, many variants, an AI bride for 2–4 s, then
the real app.** Replaces `left.weddings` on TikTok (rename the empty account
instead of a new one — TikTok wants one phone number per account).

## Profile

- **Handle:** `brideonfilm` (fallbacks: `bride.on.film`, `brideonfilm.club`)
- **Name:** Bride on Film
- **Bio:**
  ```
  wedding ideas for brides who want the real photos 🤍
  a film camera for your guests · by LEFT 📷 leftmoment.com
  ```
- **Link:** `https://leftmoment.com/wedding?utm_source={tiktok|instagram}&utm_campaign=brideonfilm`
- **Picture:** one still of Persona A (below), veil, soft light, laughing —
  not the LEFT logo. A real-looking face reads as a person: that is why the
  bio names LEFT.

## The rules that make this allowed

`marketing/CLAUDE.md` rules 1–4 apply. In short:

1. **The bio names LEFT and links leftmoment.com** — as Once does on
   @lazybrideclub. Without it the account is an undisclosed ad.
2. **The hook is a POV or an idea, never "I did this at my wedding".** The
   bride does not exist; a first-person claim from her is a fake
   testimonial (FTC 16 CFR 465, EU UCPD, Swiss UWG).
3. **Every post carries the platform's AI label** — TikTok: *More options →
   AI-generated content*; Instagram: *Advanced settings → AI info*. The post
   file says `ai_generated: true`.
4. **Fully generated faces only.** Never a face cloned from a real person's
   photo (stock, Instagram, a celebrity look-alike).

## The video (8–12 s, 1080×1920, sound off works)

| Part | Length | What |
|---|---|---|
| Hook | 2.5–4 s | AI bride close-up, a real mood (laughing, nervous, smug, surprised — tears rarely); hook text centred in the lower third |
| App | 5–7 s | your screen recording (below), a second short line on top |
| End | 1 s | LEFT mark on `#101010`, "free up to 50 guests" |

Text style like the reference: white, small, 2–4 lines, thin black outline,
centred at about 60 % height (inside the safe area: 320 px from the bottom).

## Personas (Mara is the account; Juno and Liv are spares)

**The user, 2026-11-21 (final):** all three, rotating. Every clip is a
**selfie video** — she films herself at arm's length, shaky, off-centre,
real phone quality — with one reaction (smile, laugh, head tilt, a few
happy tears, now and then a silent "OMG"). Never talking. Made in a video
tool's reference mode from the original persona picture, one prompt per
clip. Shot lists in `posts/brideonfilm/`.

Generate the reference sheet **once**, keep it, and pass it as the reference
image to every later image. Never change the description.

**Persona A — "Mara"** (main)
> photorealistic portrait of a 29-year-old woman, olive skin, dark brown hair
> in a sleek low bun with a centre part, natural brows, light freckles, warm
> brown eyes, minimal makeup with a glossy lip, simple white satin
> strapless wedding dress, small diamond engagement ring, shot on 35mm film,
> soft natural light, slight grain, candid, not a celebrity

**Persona B — "Juno"** (variety, ~1 in 4 posts)
> photorealistic portrait of a 31-year-old woman, fair skin with pink cheeks,
> wavy copper-red shoulder-length hair, green eyes, light freckles, a long
> sheer veil, off-shoulder lace wedding dress, thin gold band, shot on 35mm
> film, soft window light, slight grain, candid, not a celebrity

**Persona C — "Liv"** (variety, ~1 in 4 posts)
> photorealistic portrait of a 27-year-old woman, light tan skin, long
> honey-blonde hair in loose undone waves with face-framing pieces, blue-grey
> eyes, straight nose, a few sun freckles, dewy skin, soft pink blush, a
> square-neck white crepe wedding dress with thin straps, a short veil
> pinned at the back, small gold hoop earrings, a thin gold engagement ring,
> shot on 35mm film, warm golden-hour light, slight grain, candid, not a
> celebrity

Step 1, reference sheet (one call each): *"character reference sheet of
{persona}: front, three-quarter left, three-quarter right, profile, neutral
background"*. Pick the best, save it as `marketing/personas/{a|b|c}.png`.

## Scenes (the variable — the face stays)

Image prompt = `{persona}` + scene + **realism suffix**. Video prompt = the
motion line + "subtle, natural movement, handheld phone camera". The
reference's winners were the car at sunset and the getting-ready robe.

**Realism, not drama** (the user, 2026-11-21): tears in at most 1 of 4
posts. Most brides on a wedding day are laughing, nervous, tired, bored in
the chair, giggly with friends. Real-looking beats beautiful.

**Realism suffix** (append to every scene image):
> shot on an iPhone front camera, vertical, slightly off-centre framing,
> mixed indoor light, natural skin texture with pores, flyaway hairs,
> imperfect background, no retouching, not cinematic

Avoid: perfect symmetry, studio lighting, glowing skin, slow-motion,
dramatic camera moves, more than one emotion change per clip.

| # | Mood | Scene (image) | Motion (video, 4 s) |
|---|---|---|---|
| 1 | laughing | getting ready in a silk robe, hair in large rollers, holding an iced coffee, messy hotel bathroom | talks to someone off camera, bursts out laughing, looks back at the lens |
| 2 | deadpan | in the make-up chair, half her make-up done, eyebrows raised | looks into the camera, slow blink, tiny shrug |
| 3 | nervous | in the car on the way to the venue, morning light, holding the bouquet | deep breath, puffs her cheeks, nervous half-smile |
| 4 | smug | garden ceremony, stone columns, guests in the background, golden hour | glances sideways, raises an eyebrow, smirks |
| 5 | surprised | edge of a hotel bed the morning after, dress over a chair, phone in hand | scrolls, stops, eyes widen, covers her mouth, laughs |
| 6 | giggly | bridesmaids squeezed into the frame in matching robes, champagne | everyone laughs at something, she shushes them, grins at the camera |
| 7 | tired | venue steps at night, heels in her hand, veil crooked | sits down, exhales, tired happy smile |
| 8 | dancing | dance floor late at night, veil off, flushed cheeks, phone flash | dancing, notices the camera, points at it, laughs |
| 9 | eye roll | at the dinner table, candles, someone giving a long speech off frame | glances at the camera, tiny eye roll, presses lips to not laugh |
| 10 | talking | in the back seat of a car after the ceremony, pink sunset through the window | talks casually to the camera like a voice note, small hand gestures |
| 11 | caught off guard | eating a slice of wedding cake with her hands in the kitchen | caught mid-bite, freezes, laughs with her mouth full |
| 12 | emotional | close-up, eyes wet, ring hand near her face (the 1-in-4 tear scene) | one tear, she laughs it off and waves at the camera |

Match the mood to the hook: "no phones wedding" → smug, deadpan, eye roll;
the reveal → surprised, emotional; missions → giggly, laughing;
the constraint → nervous, talking.

Every scene ends in **one still frame and one 4 s clip**; generate 2 takes
and keep the more natural one. 12 scenes × 3 personas = 36 hook clips —
enough for six weeks and more with the hooks rotating over them.

## Hooks (text on the hook, then the line over the app)

Family **"no phones wedding"** (the reference's family — the main one):

1. POV: everyone told you to do a "no phones wedding"… so you did this instead → *10 shots each. nobody sees them until the morning.*
2. POV: your wedding planner said "no phones" and you chose the opposite → *every guest gets a roll. the film develops after the party.*
3. "no phones wedding" or this? → *a disposable camera in every guest's phone*
4. POV: you skipped the "no phones wedding" and the guests still talk about it → *limited shots. one reveal.*
5. POV: your guests hated the no-phones rule, so you found the middle ground → *10 shots, then the phone goes back in the pocket*
6. the "no phones wedding" tip nobody tells you about → *phones yes. scrolling no.*
7. POV: the groom secretly said yes to phones at the wedding → *but only 10 shots each*

Family **"the reveal"**:

8. POV: the morning after your wedding, 312 photos you've never seen → *the whole film develops at once*
9. POV: you find the photo of your dad crying that nobody showed you → *taken by a guest. developed the next morning.*
10. POV: your wedding through 80 pairs of eyes → *everyone's photos, one album*
11. POV: the photographer missed it. your aunt didn't. → *every guest shoots on the same film*

Family **"the game"**:

12. POV: every guest gets a secret photo mission → *"a photo with someone you've never met"*
13. POV: table 3 and table 9 met because of a photo mission → *free missions for every guest*
14. wedding idea your guests will actually talk about → *secret photo missions*

Family **"the constraint"**:

15. POV: 10 shots each. for the whole wedding. → *you choose what's worth it*
16. POV: grandma has 2 shots left and she's saving them → *limited rolls, analog look*

Write new variants by changing **one** thing: who said it (planner, mum,
maid of honour, groom), the number (10, 16, 24), or the moment (car,
getting ready, morning after).

**Caption** (short, then hashtags):
`save this for your wedding 🤍 free up to 50 guests — link in bio`
`#weddingideas #weddingtok #nophoneswedding #unpluggedwedding #bridetobe`

## Your screen recordings (record once, reuse for weeks)

iPhone → Control Centre → Screen Recording, on the test event `DEVTEST`,
with real photos in it. Each 5–8 s, one action, no fumbling, Do Not
Disturb on. Save as `marketing/screens/{name}.mov`:

| Name | What |
|---|---|
| `qr` | 09: the QR on screen (filmed by a second phone scanning it is even better) |
| `camera` | 13: viewfinder, "17 left", one shot, the counter rolls to 16 |
| `missions` | the "Missions 1/3" capsule → the list → arm one → "Next photo: …" |
| `developing` | the developing state with the countdown |
| `reveal` | the reveal playing (reset `left:reveal-seen` to replay it) |
| `album` | scrolling the developed album, opening one photo |
| `looks` | 03: swiping through Golden, Chrome, Faded, Mono |
| `create` | 05.1: roll size 10, "free" |

Hook family → screen: no-phones and constraint → `camera`; reveal →
`reveal` or `album`; game → `missions`.

## Tools and cost

| Step | Cheapest by hand | Automated (one API key: fal.ai) | Cost |
|---|---|---|---|
| Persona + scene stills | Gemini app (Nano Banana) or ChatGPT image — free tiers | Nano Banana 2 with the reference image, or Flux Kontext | ~$0.03–0.08 per image |
| 4 s hook clip | Hailuo or Kling app, free daily credits | Hailuo 02 (~$0.04–0.08/s) or Kling 3 (~$0.11/s) image-to-video | ~$0.20–0.45 per clip |
| Assembly (hook + screen + end card + text) | CapCut | `web/scripts/` + ffmpeg (to be built) | $0 |
| Posting | by hand, AI label on | by hand | $0 |

About **$0.30–0.60 per video**, ~$10–20 for 30 videos. Prices checked
2026-11-21 from third-party roundups — verify on the model's fal page.
Veo on fal was retired 2026-11-17; do not build on it.

## Cadence and reading

One video a day, 18:00–21:00. Same hook family all week, the scene and
wording vary. Read after 48 h: views, % watched to the end, saves, shares,
profile visits. The reference's pattern was one hit (51.6K) among
1.5–5K posts — judge a week, not a post. A hook that hits is re-cut on
three other scenes and the other persona the next week.
