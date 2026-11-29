# left.afterdark — week 1: the roll and the reveal

Core only (the user, 2026-11-23): every post is about LEFT's two ideas —
**a limited roll** and **nothing visible until the morning after**. No
puzzles, no games. When and where each goes out: `marketing/plans/afterdark-week1-posting.md`.

| Day | Post | What | Pictures |
|---|---|---|---|
| 1 | `ad-1` | pov: 3 shots left and it's only 10pm | `pov-1` |
| 2 | `ad-2` | the friend who used all 10 shots by 9pm | `char-1` |
| 3 | `ad-3` | carousel: the photos from last night developed and i have questions | `dev-1` … `dev-5` |
| 4 | `ad-4` | the friend whose whole roll is the dog | `char-2` |
| 5 | `ad-5` | carousel: how my 10 shots actually went | `roll-1` … `roll-6` |
| 6 | `ad-6` | carousel: birthday idea — nobody sees the photos until the next morning | `idea-1` … `idea-3` |
| 7 | `ad-7` | the friend who takes every photo and is in none of them | `char-3` |

Every picture is AI (gpt-image-2): **every post carries the platform's AI
label.** Invented people only — no celebrity, look-alike or copied face; no
readable text in the scene; no phone screen showing an app.

## The pipeline (all in `web/`)

```
npm run party-pics -- all            # 2 variants per picture → stock/afterdark-ai/raw/candidates/{name}/sheet.jpg
npm run party-pics -- --pick dev-3 1 # the chosen variant → raw/
npm run worn                         # raw/ → stock/afterdark-ai/*.jpg, the old-snapshot look
npm run social -- afterdark-week1    # slides with text, graded in the post's LEFT look → queue/afterdark-week1/{id}/
npm run social-video -- afterdark-week1   # → queue/afterdark-week1/{id}/video.mp4 with music
```

- **party-pics** reads each post's `## Pictures` section (`### raw/{name}`
  + a ```` ```prompt ```` block) and puts the style block below in front.
  OpenAI key: `OPENAI_API_KEY` in `marketing/.env`. Options: `--n 4`,
  `--quality low|medium|high`, `--force`, `--dry`. Week 1 (18 pictures × 2,
  medium) used 49k image output tokens.
- **The file name picks the snapshot look** in `worn`: `.flash` (point-and-shoot
  at night), `.blur` (someone moved), `.soft` (no flash, murky), `.stamp`
  (orange date stamp). gpt-image-2 already draws flash, so a picture whose
  faces come out white under `.flash` gets `.soft` instead (char-1 did).
- **social-video**: one slide → 7 s with a slow push-in; carousels 2.8 s a
  slide with cross-fades. The music comes from `marketing/music/{mood}/`,
  the mood from the post's `## Sound` line (`music: upbeat|funny|warm`).
  Licensed tracks only, logged in `marketing/music/LICENSES.md`.

## Style blocks

`party-pics` uses `style-soft` for a picture whose name has `.soft`, else
`style-flash`.

```style-flash
Amateur flash photo taken at a real house party around 2014 with a cheap compact camera. Harsh on-camera flash, faces a bit overexposed, dark background, slightly tilted, awkward crop. Candid, nobody posing. Ordinary-looking people in their twenties, normal clothes, messy room. Not cinematic, not professional, no bokeh.
```

```style-soft
Amateur snapshot taken at a real house party around 2014 with an old smartphone, no flash: dim warm room light, grainy, a little blurry, slightly tilted, awkward crop. Candid, nobody posing. Ordinary-looking people in their twenties, normal clothes, messy room. Not cinematic, not professional.
```

Words that make pictures glossier — never use them: beautiful, cinematic,
8k, professional, detailed, golden hour, model, aesthetic. Ask for a
"plain unbranded" camera: unprompted, the model draws a well-known film
brand's colours.
