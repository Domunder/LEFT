@AGENTS.md

# LEFT — project guide

A disposable camera for events — weddings, parties, trips. Guests join by link or
QR with no sign-up, each gets a **limited roll of photos** ("17 left"), every
picture gets an analog look, and nothing is visible until the event ends and the
group's film is **developed** together.

**Photos only.** No video capture, no microphone, no video storage — that is a
product decision (the retro feel) and a cost decision (storage). Do not add it.

**Positioning:** the same idea as the app ONCE, far cheaper. The low price is the
acquisition lever; revenue comes later from physical products (Phase 2).

## Where the project stands

LEFT was a group-*video* app (one shared time budget, clips played back to back).
It is being reframed. **Read `docs/MILESTONES.md` first** — it is the plan.

- **Done (M0):** all video capture, playback, budget UI and the Live Activity are
  deleted.
- **Done (M1):** one baseline migration (`supabase/migrations/`) with rolls,
  photos, the reveal in RLS and the pricing (four tiers since
  `20261115010000_price_tiers.sql`); regenerated types; `lib/photos.ts`,
  `lib/storage.ts`, `lib/roll.ts`, `lib/tiers.ts`; onboarding 03 is the film/look
  picker and 05.1 picks group and roll. Verified against a local stack with SQL
  (roll, idempotent claim, reveal, storage policies, paid path).
- **Done (M2), run on a device (2026-11-15, by the user — "everything
  worked"):** the look pipeline (one Skia shader,
  `lib/look-shader.ts`), real look previews on 03, the camera
  (`(capture)/camera`) and the durable upload queue (`lib/upload-queue.ts`).
  The viewfinder is `components/ui/film-camera.tsx` (rewritten after a crash
  with `SkiaCamera`). Not individually confirmed by that test: the LED flash
  actually firing, the memory gauge staying flat, landscape photos, app-kill
  and no-signal behaviour.
- **Done (2026-11-15), built and run on an iPhone: the upgrade to Expo SDK 58**
  (RN 0.88, React 19.3, Reanimated 4.7, Worklets 0.13, Gesture Handler 3,
  Skia 2.14). Android has not been built.
- **Done (M3), run on a device (2026-11-15):** the album (`(library)/album/[id]`) with
  its "developing" state and the reveal, the shared `PhotoViewer`, save /
  share / moderation / "develop now", the library with real covers, and
  the `Glass` primitive (Liquid Glass on iOS 26+). See "Album, viewer and
  glass (M3)" below.
- **Done (2026-11-15), not run on a device: glass and motion in the remaining
  screens** — the camera's controls are glass (outside the viewfinder again
  since 2026-11-16), buttons give on press-in (`PressScale`), sheets drag (`SheetDrag`), the toast and
  10's chips move on springs. JS only, no new build. See "Album, viewer and
  glass (M3)" and the camera section.
- **Done (M4, 2026-11-16), verified against the local stack, never on a
  device:** push notifications — "developed" and a reminder an hour before the
  end. See "Notifications (M4)" below. **Needs a new native build**
  (`expo-notifications`, `expo-sharing`).
- **Done (M6 parts, 2026-11-16):** the 6-month retention purge (verified
  locally), legal texts rewritten for photos (an **unreviewed draft**), usage
  statistics and error reports behind an env key, cleanup. What is left needs
  accounts, a domain or a device — `docs/LAUNCH.md` is the ordered runbook.
- **Done (2026-11-16), server half verified against the local stack over
  HTTP, client half not run on a device: the security review.** See "Security
  review (2026-11-16)" below. **`linkIdentity` was rewritten and has never run
  on a device.**
- **Built (2026-11-16), branch `feature/web-camera`, run against the local
  stack in a desktop browser with a synthetic camera — never on a phone: the
  web camera.** See "The web camera" below.
- **Built (2026-11-16), same branch, first compiled on EAS 2026-11-18 (in
  TestFlight), never run on a device: the App Clip.** A SwiftUI target that a scanned
  invite opens without installing the app. See "The App Clip" below. **Needs
  a new native build** (the clip, the App Group, `@bacons/apple-targets`).
- **In progress (2026-11-17, merged into `feature/web-camera`): missions.** Server
  verified against the local stack with SQL; the migration is on the hosted
  project since 2026-11-18; screens built (typecheck and
  lint clean), **never run on a device**; the mission notifications are not
  built. See "Missions" below.
- **Built (2026-11-21): the SEO blog** — `leftmoment.com/blog/`, Markdown
  articles in `web/src/content/blog/`, two a week from the backlog in
  `marketing/seo/keywords.md`, written by the `blog-writer` agent and
  **published unread** (the user's decision). `web/scripts/check-blog.mjs`
  fails the build on a wrong price, a competitor's name, an external or dead
  link. Rules: `marketing/seo/README.md`. **Covers since 2026-11-30 (the
  user: no bare stock photos):** `web/src/components/BlogHero.astro` draws one of
  six compositions around the `Phone` mock (`hero` in the front matter:
  camera with the counter written huge, missions with a stack of cards,
  developing with locked prints, album with a fan of signed prints, viewer
  over a strip of film, invite with a QR table card), live on the article's
  page. A first version — the same photo as a print and on the phone, over
  its own blur — was rejected ("don't show same pictures twice", "original
  ideas"): the other pictures on a cover are dealt by `coverExtras()`
  (`web/src/blog.ts`) so that neither a cover nor two covers repeat one. `npm run blog:heroes` photographs it into
  `web/src/assets/blog-heroes/{slug}.jpg` for the blog's front page and the
  social card; an article without that file falls back to its plain photo
  there. **Whether the cloud routine has a Chrome to make the file is
  unknown** — run the script locally if a card on `/blog/` is a bare photo.
- **Built (2026-11-23): the demo** — `leftmoment.com/j/TRYLEFT`, a private
  demo moment per visitor, and a floating "Try LEFT" badge on the website.
  Server verified against the local stack over HTTP, the web half walked in a
  desktop browser; the App Clip half (with its new album) **never compiled**,
  the app's `(guest)/demo` never run. **Not on the hosted project yet.** See
  "The demo" below.
- **In progress (2026-11-28), branch `feature/1.3.0`: version 1.3.0** — the
  plan is "Version 1.3.0" in `docs/MILESTONES.md` (from an analysis of
  once.film; similar features in LEFT's own form, not a copy). Built, **never
  run on a device**: step 1 (`lib/haptics.ts` is the only importer of
  `expo-haptics`; onboarding cross-fades, headlines arrive through `Rise`)
  step 2, the five languages — see "Languages" below — step 3, the
  invitation (see "The invitation" below; its migration is local only),
  step 4, the new 05.1 (same section), and step 5, the reveal modes (see
  "Reveal modes" below; migration local only), and step 6, the new Landing
  (see "The photo backdrop"), and step 7, the host's event settings sheet
  (see "Event settings" below; migration local only), and step 8, three
  camera details: `RollCounter` is a digit wheel (a strip per place behind a
  one-line window; reduced motion keeps the cross-fade — the landing's and
  05.1's mock cameras get it too), the photo just taken flies from the
  viewfinder into the "Your shots" tile (`components/ui/shot-flight.tsx`;
  the tile holds its old picture until the print lands), and "3 photos
  uploading" stands in the shutter bar's bottom padding in place of the cloud
  and number beside the invite tile. JS only. **The wheel's digits no longer
  scale with large text** (the window is one fixed line high). Step 9, the
  guest book, is built too (see "The guest book" below; migration local
  only), with the "Original" look in place of Chrome and a "Contact support"
  row on 20 (mailto `support@leftmoment.com`).
  **All five 1.3.0 migrations are on staging since 2026-11-28** (pushed with
  `npm run db:push:staging`, the new doors checked there over HTTP as a
  guest; `types/database.ts` is generated from staging) — where a section
  below says "local only", read "local and staging". **On production since
  2026-11-29** (every migration through `photo_access` and the
  `upgrade-event` function, `npm run db:push:prod`) — read "on staging, not
  on production" anywhere below as history.
- **Next:** the user's items in `docs/LAUNCH.md`; in code: "Report photo"
  (Apple 1.2), a CAPTCHA token for anonymous sign-in, the first Android build.

## How we work together

Step by step, and deliberately: the user prompts → **Claude thinks and asks
clarifying questions** (`AskUserQuestion` for anything genuinely ambiguous — the
user prefers being asked over being surprised) → the user gives the go → only
then is code written.

- **One screen at a time**, finished functionally, not just visually.
- **Read the design before designing a solution.**
- **If the design is wrong or incoherent, say so and fix it.** Flag the change;
  never deviate silently.
- Agents in `.claude/agents/`: `supabase-backend` (schema, RLS, RPCs),
  `screen-builder` (one screen end to end), `launch-auditor` (read-only audit),
  and for marketing `trend-researcher`, `content-strategist`, `content-writer`,
  `prospect-finder`
  (rules in `marketing/CLAUDE.md`, plan in `marketing/STRATEGY.md`).

## Spec authority

| Source | Role |
|---|---|
| `mobile/design/LEFT App.dc.html` | The prototype. Pixel-accurate for the screens that still exist. |
| `mobile/design/README.md` | The written handoff — tokens, type, motion. |
| `docs/LAUNCH.md` | The launch runbook (German): everything only the user can do, in order. |

**The visual language is final**: `#101010` dark, off-white `#f0ede8`, Newsreader
headlines with italic emphasis, DM Serif numerals, Inter UI, pill buttons, glass
panels, the travelling ambient glow. Recreate with React Native primitives —
never port HTML/CSS.

**These frames predate the reframe and are not valid specs any more:**
03 Format · 05.1 film length/pricing · 10.1 budget info · 13 Camera (rebuilt in M2) · 14 Processing ·
17 Clip detail · 18 toast copy · 19 Lockscreen. New screens for them are designed
in the existing language, applying the `apple-design` skill, and every decision
is flagged to the user.

Deviations already decided (do not re-litigate):

- **Auth is the app's entry, not the end of onboarding.** Landing (01) carries
  Google, Apple and Join. `lib/entry.ts` decides where a signed-in user lands.
- **Email/password was dropped.**
- **The prototype renders headlines in Georgia** because Newsreader is missing
  from its font `<link>`. The app is right.
- **Invite links are `https://leftmoment.com/j/{CODE}`, not `left://`** — a custom
  scheme renders as dead text in WhatsApp/iMessage. No manual code entry anywhere.
- **What RN cannot draw is approximated and documented in place** (radial/conic
  gradients, view blur).
- **02 asks only for the event’s name** (2026-11-28, the user; the seven
  event-type pills are gone). Four suggestion pills fill the field ("Anna’s
  wedding", "Anna’s birthday", "Weekend trip", "Summer party", with the
  host’s first name) and carry the type the server still needs (the mission
  library is matched to it); a name typed freely is `other`. French does not
  elide "de Anna". **Not seen on a device.**
- **03 is a stack of prints over a row of look tiles** (2026-11-28, the user,
  from a reference; the two-by-two `LookCard` grid is deleted). Three sample
  prints at the top in the chosen look (`components/ui/look-stack.tsx`,
  tokens `LookPicker`), four tiles with a swatch and the name, one line about
  the look. Picking a look sends the front print to the back on a spring;
  reduced motion changes only the look. **Not seen on a device.**
- **Onboarding screens switch at once and their content slides in**
  (2026-11-28, the user, after the cross-fade of 1.3.0 step 1 and then
  `simple_push` both showed the old and the new screen blended): the Stack’s
  `animation` is `none`, and `Rise` brings each block in from the right on a
  spring (`Transitions.arrive`), driven by a shared value, not a layout
  `entering`. Going back replays nothing. **03’s look pictures sometimes
  stayed blank until the next render**, cause not found: `LookPreview` keys
  its canvas on its size and repaints 120 and 600 ms after it first can draw.
  **Not seen on a device; the blank pictures are unconfirmed as fixed.**
- **Screens carry states the artboard does not draw** — loading, error, empty,
  permission-denied, roll empty, event ended.

## Design principles (apple-design)

Applied to every new or rebuilt screen:

- **Respond on press-in.** Shutter, pills and tiles react on touch-down; commit on up.
- **Springs, not timed curves, for anything touched.** Critically damped by
  default; bounce only when a flick carried momentum (viewer dismiss, sheets).
- **Interruptible, 1:1 gestures** with velocity handoff and rubber-banding — the
  album viewer (swipe, pinch, drag-to-dismiss) is where this matters most.
- **Spatial consistency.** A photo opens from its tile and returns to it.
- **Harmony.** Shutter animation, haptic and (optional) sound on the same frame.
  Haptics only for meaningful moments: shutter, last shot, reveal.
- **Materials.** Glass for floating chrome over the viewfinder and album; never
  glass on glass.
- **Reduced motion / Dynamic Type** respected: cross-fades instead of travel,
  layouts that survive large text.
- **Delight is the reveal.** The one moment that gets real choreography is the
  film developing. Everything else stays quiet.

## Stack

Expo **SDK 58** / React Native 0.88 / React 19.3 / TypeScript 6 / expo-router with
typed routes and the React Compiler. Backend: Supabase (Postgres, Auth, Storage,
Realtime, edge functions). Purchases: RevenueCat, four consumable SKUs, one
purchase per event.

- Versioned docs: https://docs.expo.dev/versions/v58.0.0/. `expo-image` has no
  `resizeMode="repeat"`, so tiling needs RN's own `<Image>`.
- Add native packages with `npx expo install`.
- **SDK 58 changes that bit during the upgrade:** expo-router no longer ships
  React Navigation (`ThemeProvider`, `DarkTheme`, `useIsFocused` come from
  `expo-router`); `expo-file-system`'s `move`/`copy`/`write` are async
  (awaited in `lib/upload-queue.ts`); `expo-media-library`'s default export is
  the new object API (`MediaLibrary.Asset.create(uri)` saves a file);
  `StyleSheet.absoluteFillObject` is gone (`absoluteFill`); view refs are typed
  `ViewInstance` / `TextInputInstance`.
- **Three React Compiler lint rules are off** in `eslint.config.js`
  (`immutability`, `refs`, `set-state-in-effect`): they flag Reanimated's
  `shared.value = x` and patterns in the device-tuned camera files. Revisit in M6.
- Gesture Handler 3 deprecates the builder API (`Gesture.Pan()`), which the
  camera's pinch and `PhotoViewer` use. It works; migrate both together.
- **`expo-video` is unused since 2026-11-16** (the backdrop became a photo
  slideshow) but stays installed with its config plugin: removing it changes
  the native build. Prune it with the next build.

## Architecture

```
mobile/src/
  app/                    expo-router routes
    index.tsx             01 Landing
    (onboarding)/         02 Event · 03 Film (look) · 04 Ending · 05.1 Group + roll
    (auth)/               Your name · Keep your film · Start your own
    (legal)/              Terms · Privacy
    (host)/               09 Invite · 10 Your group
    (guest)/              11 Name · 12 Waiting
    (capture)/            13 Camera · Your shots (roll)
    (library)/            15/16 Moments (list of cards) · album/[id] (developing → reveal → album)
    (modals)/             08 Join (the QR scanner) · Delete account
    settings.tsx          20 Settings
    +native-intent.ts     invite link -> 11
  components/ui/          shared primitives
  constants/              theme.ts, typography.ts — all design values; looks.ts
                          (the looks and their shader recipes)
  hooks/                  use-camera-session (event + roll + queue for 13), …
  lib/                    supabase, auth, auth-errors, entry, events, photos,
                          storage, roll, tiers, purchases, realtime, invite,
                          event-end, film-status, film-tint, zoom,
                          look-shader, upload-queue, notification-prefs, push,
                          analytics, my-shots, album, covers, motion,
                          clip-handoff
  types/database.ts       generated — `npm run db:types` at the root
mobile/targets/clip/      the App Clip (SwiftUI) — see "The App Clip"
mobile/plugins/           with-worklets-headers, with-app-clip
supabase/
  migrations/             baseline, price tiers, notifications, service_role
                          grants, retention, photo reports, security hardening
  functions/              create-event, delete-account, restore-purchases,
                          revenuecat-webhook, send-notifications,
                          purge-expired-events
  seed.sql
web/                      leftmoment.com (Astro, static) — web/README.md
docs/                     MILESTONES.md, LAUNCH.md
```

Vocabulary: an event is a **film**; a guest's allowance is their **roll**; an
event ends by being **developed**. "Film" in file names (`film-poster`,
`film-status`) is that metaphor, not video — keep it.

## The camera and the looks (M2)

- **One shader, two callers.** `lib/look-shader.ts` holds the only SkSL; a look
  is a recipe in `constants/looks.ts` (`LOOK_RECIPES`). `LookPreview` draws it on
  03's cards over `assets/images/look-sample.jpg`, `developPhoto()` runs it
  offscreen over a capture and encodes original (long edge 3600, JPEG 90) +
  thumbnail (1080, JPEG 78). Change a look in the recipe and both follow.
  Recipes are provisional.
- **Sharpness (2026-11-19, the user: "the photos look soft").** Every resize of
  a photo is bicubic (`RESAMPLE`, Mitchell): linear filtering with mipmaps
  blended in the half-size level on the 0.75x shrink and softened every print.
  The capture asks for `qualityPrioritization: 'quality'` (Deep Fusion, Smart
  HDR), in the clip too. Originals went from 3000 to 3600 px, thumbnails from
  640 to 1080. **Not seen on a device.**
- **The looks are colour schemes, not effects** (decided 2026-11-15): warm
  (Golden), cool (Chrome), washed out (Faded), black and white (Mono) — muted
  and clean, with only a trace of grain, vignette and lens fringing (`LENS`) in
  the print. **The viewfinder draws no grain at all**, only the colour.
- **The viewfinder shows the film, natively, at screen resolution**
  (2026-11-19, the user, replacing the Skia viewfinder of 2026-11-15, which
  copied 1024x768 frames through JS and looked soft full screen). The camera
  is `react-native-vision-camera` 5; `components/ui/film-camera.tsx` hands
  each frame (`FHD_4_3`, 1440x1920 like the clip; the preview-size cap was
  dropped the same day, it gave softer frames) to VisionCamera's
  `FrameRenderer` and disposes it, and `<NativeFrameRendererView>` shows it.
  **LEFT patches that renderer** (`mobile/patches/react-native-vision-camera+5.2.4.patch`,
  applied by `patch-package` on `postinstall`): it draws each frame through
  the clip's Metal shader into a `CAMetalLayer`, aspect-fill, the camera's
  buffer as a texture without a copy. The look reaches it through the App
  Group's UserDefaults (`left.viewfinder.look`, JSON of `liveLookUniforms()`,
  written with `ExtensionStorage`) because the renderer's spec has only
  `renderFrame`. **A VisionCamera upgrade must carry the patch over.** Mono's
  viewfinder is black and white. Seen on a device 2026-11-19 (build 18):
  "way better".
- **No Skia GPU call on the camera thread — ever.** `SkiaCamera` (from
  `react-native-vision-camera-skia`) shades frames on the GPU on the camera's
  GCD queue and crashed the app about 20 s after the camera opened
  (2026-11-15: `EXC_BREAKPOINT` on `com.margelo.camera.frame` in
  `GrResourceCache`, under `JsiSkImage::makeNonTextureImage`). RN Skia keeps one
  GPU context per *thread*, and that queue changes threads. Do not go back to
  `SkiaCamera`, `Skia.Surface.MakeOffscreen` or `MakeImageFromNativeBuffer` in a
  frame worklet. The package is still installed (removing it changes the native
  build); prune it in M6.
- **`expo-camera` stays for one thing: 08's QR scanner** (and its config plugin
  writes the camera permission string). Do not put overlays with
  `mixBlendMode` over a camera preview: on iOS they paint over the picture.
- **`react-native-worklets` is Expo 58's own version (0.13) again** — the pin
  to 0.8.3 and the `expo.install.exclude` entry are gone. VisionCamera 5.2.4
  against Worklets 0.13 / RN 0.88 builds and runs on iOS (2026-11-15). `@react-native/metro-config`
  is a dev dependency only because Worklets lists it as a peer — keep it on
  RN's version.
- **`plugins/with-worklets-headers.js` is load-bearing for the iOS build.**
  Without React-Core's private header path on the `VisionCameraWorklets` pod,
  EAS fails with `'React/RCTMessageThread.h' file not found` / `could not build
  module 'RNWorklets'` (seen 2026-11-15 with worklets 0.7.4).
- **Zoom stops are real lenses only.** The back camera is the phone's virtual
  multi-lens device; `lib/zoom.ts` turns its `zoomLensSwitchFactors` into stops
  and labels them as ratios to the wide lens (0.5× / 1× / the telephoto's true
  factor). One lens and the front camera get no stops — the control hides,
  pinch still zooms. After a pinch the stops give way to one lit pill with
  the live zoom ("1.2×", as the system camera does; the user, 2026-11-18); a
  tap on it returns to 1× and the stops. **Not seen on a device.**
- **Flash** (`fire` / `lightTorch` in `camera.tsx`): the LED is lit as a torch
  through the camera controller `Camera.flash.leadMs` before the exposure and
  read back; the front camera turns the viewfinder white instead. The camera's
  own `flashMode: 'on'` is only requested when the torch could not be confirmed
  lit — the library drops that request silently when the photo output does not
  list the mode. **The flash was not individually confirmed in the 2026-11-15
  device test** (it had never fired before it); `[camera] fire` and `[camera] torch` log every step in
  dev.
- **The shutter is ready when the session runs *and* was configured for the
  selected camera** (`onStarted`/`onStopped` plus `onConfigured` in
  `camera.tsx`). `onStarted` does not fire again after a flip — the running
  session is only reconfigured — so gating on it alone left the shutter dead.
- **The frame worklet must never throw, and `film-camera.tsx` and `camera.tsx`
  are `'use no memo'`.** An exception leaving the worklet aborts the app
  (margelo/react-native-vision-camera#4219); the React Compiler breaks worklets
  passed to the camera (#3748). With the compiler off, everything handed to the
  camera hooks needs a stable identity (`useMemo`/`useCallback`).
- **Frames arrive upright: `enablePhysicalBufferRotation` is always on**, for
  both cameras, and the front camera's are mirrored natively (`mirrorMode`).
  Constant on purpose: changing it recreates the frame output, its queue and
  its worklet runtime on every flip. The preview is pinned to `'up'`
  (portrait-locked app); the photo output follows the phone
  (`useOrientation('device')`), so a sideways phone takes a landscape picture.
  Selfies are saved mirrored, as previewed.
- **Metal is fine on the camera thread; Skia is not.** The patched renderer
  draws on VisionCamera's frame queue — Metal devices, queues and pipelines
  are thread-safe, unlike Skia's per-thread GPU context. `[camera] frame`
  logs the real frame size in dev.
- **Photos are captured at 4:3, up to 3024x4032**, as JPEG (`usePhotoOutput`).
- **`GrainOverlay`'s tiled image does not repeat reliably over a large area**
  (seen as one tile top-left over the viewfinder). Nothing uses it any more;
  the component is kept on purpose.
- **Superseded 2026-11-18 (the user): the viewfinder is full screen** (top edge
  to the shutter bar, bottom corners rounded); header and flash · zoom · flip
  are glass over it, with soft scrims. Prints are centre-cropped to the frame's
  aspect (`cropAspect` through `enqueueShot` → `developPhoto`). **Not seen on a
  device.** The older note follows for history:
- **Every camera control sits outside the viewfinder** (decided 2026-11-16 by
  the user, after seeing the 2026-11-15 version with the chrome floating in
  the picture on a device — do not move it back in): the roll counter in the
  header under the event's name, flash · zoom · flip in a row under the frame,
  "Your shots" · shutter · invite in the bottom row. The controls keep the
  glass look (`GlassButton`, `Glass` tiles) although they sit on the dark
  page. Only the status note is drawn inside the frame. **The new arrangement
  has not been seen on a device.**
- **A guest can see their own frames before the reveal** (decided 2026-11-15,
  replacing "no preview at all"): `(capture)/roll`, from the tile left of
  the shutter, which shows the last photo taken. Both read `lib/my-shots.ts`:
  uploaded rows + frames still in the queue. Others' stay hidden — RLS.
- **Any member can invite from the camera** (decided 2026-11-15): the tile
  right of 13's shutter opens 09 with `from=camera` — QR, link, back to the
  camera, without the host's "See who's joined". Members can read their
  event's `invite_code` (RLS), so no server change.
- **The shutter only enqueues.** `enqueueShot()` moves the capture into
  `Paths.document/shots/` and writes the entry to AsyncStorage; develop → claim →
  upload → `markPhotoUploaded` happen in the queue, each step recorded and
  repeatable. `startUploadQueue()` runs from the root layout and re-drains on
  reconnect, on foreground and with backoff.
- **Shooting works offline** (decided). The counter is the server's last count
  minus unclaimed queued frames (`useCameraSession`), floored at zero, so the roll
  cannot be overdrawn. Frames still unclaimed when the event ends are counted
  and uploaded since 2026-11-21 (they used to be refused and dropped).
- `developPhoto()` is synchronous on the JS thread (a few hundred ms per frame).
  If the shutter feels sticky during bursts, move it to a worklet runtime.
- Skia must never be touched at import time — keep it inside functions.

## Album, viewer and glass (M3)

- **One material: `components/ui/glass.tsx`.** `Glass` is Liquid Glass
  (`expo-glass-effect`) on iOS 26+, a blur with a tinted fill elsewhere, and a
  solid surface under "Reduce Transparency". `GlassButton` is the round or
  capsule control on it. Glass only over imagery (viewer, album grid, film
  posters, the Films backdrop) — never glass on glass, and never animate a
  glass view's opacity (fade a wrapper). `GlassPanel`, `CircleIconButton`'s
  `glass` variant, the zoom selector and the toast draw on `Glass` since
  2026-11-15; the camera's close button is glass too, and so are its controls
  around the viewfinder (nothing is glass *over* the viewfinder any more). `PillButton`'s `glass` variant is a flat fill, no
  blur: it sits inside glass panels and on the solid sheet.
- **Press feedback is `components/ui/press-scale.tsx`.** `PressScale` is a
  `Pressable` that springs towards a smaller scale on touch-down (`Press`
  tokens, `Springs.press`) and commits on release; `PillButton`,
  `CircleIconButton`, `AuthButton` and `ShareButton` are built on it. Its
  `style` is a plain style, not Pressable's function form. Glass controls use
  `GlassButton`.
- **Sheets drag: `components/ui/sheet-drag.tsx`.** `SheetDrag` wraps a bottom
  sheet's surface (`Sheet`, 08's panel): 1:1 with the finger, rubber band
  upwards, release projects the flick and either leaves with its velocity or
  settles (`SheetMotion`). The surface must be drawn `SheetMotion.overdraw`
  past the screen edge by its owner. `Sheet` takes `locked` while its action
  runs. `@gorhom/bottom-sheet` is still unused.
- **The toast and 10's member chips move on `Springs.settle`**; under reduced
  motion they cross-fade. A chip only springs in for someone who joined after
  the roster was first shown (`arriving`).
- **One viewer: `components/ui/photo-viewer.tsx`**, for "Your shots" and the
  album. An overlay inside the screen that owns the grid (not a route, not a
  `Modal`) so the tile's rect and the viewer share a coordinate space. It
  opens from the tile and returns to the *current* photo's tile (`originFor`;
  the grid scrolls it into view in `onIndexChange`). One pan picks its axis
  after `Viewer.slop`: sideways pages, down drags away, on a zoomed photo it
  pans. Release hands velocity to the spring and lands where the flick was
  going (`lib/motion.ts`: `project`, `rubberband`). Gesture state lives in
  shared values — a plain object captured by two gesture callbacks is two
  private copies.
- **Springs are tokens** (`Springs` in `theme.ts`): `settle` (critically
  damped) by default, `momentum` only after a release, `press` for touch-down.
- **`PhotoTile` + `useTileRegistry`** (`photo-tile.tsx`) are the grid half:
  press-in feedback and the tile rects.
- **The album is one route with two states**, decided by `isDeveloped()`.
  **Before the reveal it is a gallery** (2026-11-23, the user, replacing
  `DevelopingFilm`'s "Nothing to see yet"): `DevelopingHero` (the event
  image, a large countdown, "N photos so far", Camera and the host's
  "Develop now" as glass capsules), then every photo three to a row — the
  viewer's own sharp and openable, everyone else's a **blurhash** smudge
  with the photographer's name and a small countdown (`HiddenPhotoTile`),
  refreshed every 30 s. The smudge is computed on the device from the
  thumbnail and sent with `mark_photo_uploaded(…, p_blurhash)`;
  `event_gallery()` hands members id, author, size and blurhash — never a
  path — so the reveal still holds in RLS (migration
  `20261123000000_gallery_before_develop.sql`). The web camera and the App
  Clip have the same gallery (`blurhash` npm package; `Blurhash.swift`).
  Tapping a moment still opens the camera while shots are left, the gallery
  once the roll is used up. **Not seen on a device; the clip never
  compiled.**
- **A developed album opens with `AlbumHero`** (`album-hero.tsx`; decided
  2026-11-16 by the user, from a reference, replacing the three-column grid
  under a small title): one of the album's photos, drawn at random per visit,
  full-bleed and going dark towards the event's name, the two counts and
  "Save all" · "Share"; under it the prints (three to a row since
  2026-11-21). The hero shows the thumbnail first and the original over it,
  it stretches on overscroll, and a tap opens it in the viewer. The back
  button and ••• float. **Not seen on a device.**
- **No reveal animation** (2026-11-21, the user, replacing the veils that
  cleared one after another: the album was locked while they played). A
  developed album is usable at once; its first open on a phone gives one
  haptic and fires `reveal_seen` (`left:reveal-seen:{id}`). `RevealVeil` and
  `Album.reveal` are deleted. The "delight is the reveal" principle now lives
  in the developing state and the push, not in a choreography.
- **A developed album's tiles open as their own blurhash** (2026-11-29, the
  user: on slow internet the photos visibly popped in one by one):
  `PhotoTile`'s `blurhash` (the row's, stored at upload) is expo-image's
  placeholder, and the photo fades over it in `PhotoTile.fadeMs` (320).
  Photos uploaded without a blurhash still start grey. **Not seen on a device.**
- **An album opens at once** (2026-11-29, the user's recording: spinner,
  then everything, then the guest book row pushing the photos down).
  `lib/album.ts` keeps loaded albums and the thumbnails' signed URLs in
  memory for the run (`cachedAlbum`; emptied on any sign-in or sign-out, so
  no URL reaches the next person on the phone), dedupes loads, and reuses a
  signed URL for 45 min, so a refresh is not a cache miss for every tile.
  Moments prefetches the latest `Table.prefetchAlbums` developed albums and
  their first thumbnails. The album starts from memory and refreshes behind
  it; a first load shows a spinner only after `Album.spinnerAfterMs`.
  `GuestbookTeaser` stands from the first frame (its line follows, the last
  count is remembered). **Not seen on a device.**
- **Tilted prints are drawn smooth: `components/ui/smooth-edges.tsx`**
  (2026-11-29, the user saw the stair-steps of white paper on black). iOS
  does not antialias a rotated view's edge; `SmoothEdges` rasterizes the
  paper with a 1 pt transparent margin inside the rotated view, so the
  rotation filters it. The rotated view keeps the transform and the shadow
  and has no background; the paper goes inside. Used by `Polaroid` (off
  while untilted or writable), `PrintPile`, `LookStack` and the creation
  print. **Not seen on a device.**
- **Event settings' list dissolves at both edges** (`ScrollEdged`, as on 20;
  the user asked for a blur too — a real progressive blur needs a masked
  native view, see `ScrollEdge`).
- **The album grid is three to a row** (2026-11-21, the user), the
  photographer's name small on each print, a glass target badge on a mission
  photo. The hero's "Save all" and a new "Share" (the moment's invite link,
  which opens the album for members) are two small glass capsules under the
  counts, replacing the full-width white pill. **Not seen on a device.**
- **Save and share** go through `lib/album.ts`: the original is downloaded
  once into the cache, saved with `MediaLibrary.Asset.create`, shared with RN's
  own `Share` on iOS and `expo-sharing` on Android (lazily required; **never
  run**). Owner or host can delete (`deletePhoto`, RLS).
- **08 is the QR scanner itself** (2026-11-21, the user: on the sheet it was
  not clear the "Scan QR Code" card could be tapped). "Scan the host's QR
  code." at the top, a glass note at the bottom that a link, tapped in
  messages, opens LEFT. No sheet, no slideshow behind it. Not seen on a device.
- **08's scanner, redrawn (2026-11-29, the user: "more fancy"):** the picture
  is dimmed around a clear rounded square (one view with a very wide border),
  four corner brackets breathe around it, and a glass button under it
  switches the torch (a travelling line of light and the "Got a link
  instead?" note were removed the same day — the user). A read code closes the
  brackets, shows a check with a success haptic, and the screen moves on
  `found.holdMs` later. Tokens `JoinSheet.scanner`. **Not seen on a device.**
- **Rename and delete (2026-11-21, the user):** a long press on a Moments
  card or the album's ••• opens one menu (`hooks/use-moment-actions.ts`).
  The host opens "Event settings" (1.3.0, see that section; it replaced
  Rename and "Change image") and deletes for everyone after a system alert; the row goes by RLS
  ("host can delete"), cascades take the rest, a purchase stays consumed, and
  the files are left to the daily orphan sweep. A guest only gets "Remove
  from Moments", hidden on that phone (`lib/hidden-moments.ts`) until they
  join again. A deleted moment's album reads "This moment was deleted."
  (`EventGoneError`). **Not seen on a device.**
  **Since 2026-11-29 (the user: "remove a step") the host has no menu:** the
  long press and the album's top-right button (a settings icon for the host,
  ••• for a guest) open Event settings, and "Delete event" is its last row
  (`useConfirmDelete`; the counts are read from the roster on the tap).
- **`(auth)/keep` is reached when an anonymous guest leaves a developed album**
  (once, unless declined) — after the photos, never in front of them.
- **A member can report someone else's photo** (2026-11-16, required by both
  stores): the flag in the album viewer, where the host and the photographer
  have the bin instead. `reportPhoto()` → `report_photo()` → `photo_reports`,
  which no client can read. Nothing notifies the operator and the photo stays
  visible until someone acts — the daily query is in `docs/LAUNCH.md` §11.
  The copy promises a look within 24 hours. **Not seen on a device.**
- **Seven changes of 2026-11-16 (the user's list), none seen on a device:**
  the camera's countdown is a button to the film's developing state (the only
  way to the host's "develop now" on an unlimited roll, where the roll-empty
  screen never comes); a moment's strip with nothing to show holds sample
  pictures tagged "Sample" (`MomentCard`'s `samples`); the developing state's
  frames are filled per existing photo and blurred past recognition — the
  viewer's own frames, then stand-ins, because RLS hands out nobody else's;
  the Moments list runs to the physical bottom edge and dissolves there
  (`Screen edges={['top']}`, `ScrollEdge`'s `inset`); 09's two buttons are
  drawn on `Glass` (a restyled QR code was tried and reverted the same day
  — the plain square-module code stays, to be safe for scanners); 10 reads
  "3/50 people" and "47 spots left"; Landing has no glass panel — copy and
  buttons stand on the gradient (`VideoOverlay.gradientColors`) so the
  people in the photos stay visible.
- **The library's title is "Moments"** (2026-11-16, the user; was "Your
  Moments"), and its list blurs and dissolves into the page at the top and
  bottom edge instead of being cut off (`components/ui/scroll-edge.tsx`,
  tokens `ScrollEdge`). Since 2026-11-18 it is one smooth gradient in
  `Colors.bg` and no blur: the stacked blurs showed as steps on a device, and a
  real progressive blur needs a masked view (native, new build). The list
  scrolls up under the "Moments" header and fades out behind it, still
  faintly visible. **Not seen on a device.**
- **Moments is a table with a camera and prints on it** (2026-11-29, the
  user, from mocks, after seeing ONCE's home screen — "not the same design",
  "more playful"; it replaces the full-bleed hero and the rows of the next
  bullet, which stays for history — do not go back to them). Tokens `Table`.
  - **Header:** the logo and "LEFT" top left ("Moments" is gone as a title),
    a glass "Join" capsule, the white plus, a profile button to 20.
  - **Every moment that is not developed is a camera card** (`TableCard`):
    the event image drifting slowly, a glass pill ("Live · 01d 23h", a
    button to the developing state; "Not started"), a second pill of the
    same size top right ("17 left", "24 photos each" — the large rolling
    counter was tried and dropped the same day), the name and "18 people". **No button on the card** (the user, the same day,
    after seeing a shutter bottom right): the whole card opens the camera.
    Several open moments stand side by side and snap. With none, the same
    card starts a moment ("Start your moment"). The cards stand under an
    "Active" label, the piles under "Developed".
  - **Developed moments are piles of prints** (`PrintPile`), two to a row:
    three prints askew, with an off-white border (against "without a white
    frame" for the old rows — the mock the user picked has it). A flick
    sideways sends the top print under the others, a tap opens the album, a
    long press the menu; for a short while after the screen appears a pile
    deals its top print to the back by itself (three times, then it lies
    still — the user: it must not move forever). The sample pile carries a
    glass "Sample" badge. Prints arrive from below
    on a spring. **After the last pile, a dashed empty print with a plus**
    (`NewPile`, "New moment") starts a new moment.
  - **A sample wedding album** (`constants/sample-album.ts`, nine bundled
    photos of one wedding, about 600 KB, credits in the folder) is a pile
    while there is no developed moment — also with nothing at all or only a
    running one — and opens `(library)/sample`, which looks like a real
    developed album: `AlbumHero` with one of the photos as the header
    picture (it takes `image` and a `footer` for this), the prints three to
    a row with names, the shared `PhotoViewer`; a glass note stands where "Save all" and "Share" are, and a
    "Sample" badge top right opposite the back button.
  - **A card with a planned start reads "Starts in 2 h"** (2026-11-29, the
    user), "Starting…" once the time has come, and Moments then re-reads
    every `Table.startPollMs` until the server's job has started it.
  - Reduced motion: nothing drifts, pulses, deals or arrives.
  - **Not built from the mock:** a pile opening "from where it lies" (a
    plain push), a freshly developed moment sliding into the piles.
    `MomentHero`, `MomentRow` and `NewMomentCard` are unused, kept.
  - **Not seen on a device** — the pile's gestures inside the vertical
    scroll, glass over the Skia cover, bundled pictures in the viewer of a
    release build in particular.
- **The library: the running moment full-bleed, then rows** (2026-11-21,
  the user, from mockups, replacing the compact cards of 2026-11-16, which
  replaced the full-screen carousel of 2026-11-15 — do not go back to
  either). One moment is in the spotlight, `MomentHero` (`moment-hero.tsx`),
  from the screen's top edge with "Moments" and the buttons floating over it,
  fading into the page — no card, no border: **the first live moment**
  (its latest own photo drifting slowly, "Live now", the shots left, the
  countdown — a tap opens the developing state and the host's "develop
  now" — and "Open camera"), else **one waiting to be started** (the
  soonest to end: the roll, who joined, "Invite & start" for the host —
  the user, 2026-11-21, replacing "a moment in setup does not take it"),
  and **only when every moment is developed, the last developed one**: its
  album's first photo, "Developed", the counts side by side and a
  small glass "Open album" capsule beside them — not the full-width pill,
  which stuck out (the user); a tap anywhere on the photo opens it too.
  Without a photo of its own it shows **an unblurred sample as a mock
  picture** ("for now", the user) — no "Sample" tag on the hero. Every other moment is a `MomentRow`
  (`moment-row.tsx`) on the page: name, "42 photos · 18 people", when
  ("October", "01d 23h left", "Not started"), and a small stack of up to
  three prints (`STACK_SIZE`) **without a white frame** (the user), with a
  **glass** "+N" badge (or "Sample"); a hairline between rows, the developed
  ones under "Developed". Prints are the album's first photos once
  developed, **the viewer's own latest frames** before (RLS returns nothing
  else) — `lib/covers.ts`. The photo count before the reveal is the
  roster's `shots_taken`, summed (`listMyEventSummaries`). A running moment
  opens its camera, or the developing state once the viewer's roll is used
  up. A second running moment is a row and loses the old card's separate
  capsule and strip targets. The top `ScrollEdge` fades in only once the
  hero has scrolled away. **With no moments** the screen is the one large
  `NewMomentCard` stack of sample prints ("Start your moment", join
  capsule) — the only place the stock pictures (`constants/samples.ts`) and
  `PhotoStack` are still used. **Not seen on a device.**
- **04 picks the start and the end on a month calendar** (2026-11-28, the
  user, from a reference — it replaces the screen described in the next
  bullet; `DayStrip` is deleted).
  `MonthCalendar` (one month, "Nov 2026", arrows, a year ahead) pages
  sideways under the finger. Nothing chosen at first: the first tap is a
  one-day event (from now if that day is today, else noon, to 23:59), a second tap on another day makes the range,
  a third starts over. Only the weeks the month has a day in are drawn. Under
  it two small tiles, start left and end right; a tap opens the time sheet,
  **a native iOS sheet** (root route `time-sheet`, `presentation: 'formSheet'`,
  `fitToContents`, grabber; swipe down or tap outside closes it — the user,
  replacing the app's own locked `Sheet` in a `Modal`) with the hour and
  minute wheels (`TimeWheel`; a slider was built and dropped the same day).
  The request and its callbacks travel through `lib/time-request.ts`. The
  line under the tiles reads "The event ends in 5 days." Its Done is off for a time in the past,
  or an end not after the start. The headline names the event.
  Tokens `EndCalendar`. **The start lives on the draft only (`startsAt`):
  the server has no `starts_at`, nothing starts an event on its own, and the
  host still taps "Start the Event".** The automatic start (column, setter,
  cron job, 12 and 10 saying when) is not built. **Not seen on a device.**
- **Superseded 2026-11-28.** 04 Event End is one screen, no popovers (decided 2026-11-15): the
  question, then the answer written large (day, time, "developed in 5 days"),
  and two wheels straight on the screen, no card — `DayStrip` (days sideways, the centred
  day is the choice, days fade and shrink towards the edges) and `TimeWheel`.
  A row of shortcuts was tried and removed the same day (too crowded). The
  wheels mount with the screen, which is only affordable because `Wheel`
  mounts just the rows near its band (a window of ±16 that follows the scroll;
  rows are placed absolutely) and date formatters are built once
  (`labelDays()`) — mounting all ~350 rows and constructing
  `Intl.DateTimeFormat` per day per render made the screen slow to open.
  **Not seen on a device:** whether a very hard fling outruns the window. The month grid, popover and value pill are deleted,
  and so are their tokens.

## The roll model

The server half is `supabase/migrations/20261115000000_baseline.sql`; the camera
and upload queue that use it are described above.

- **Roll size is chosen by the host per event: 5, 10, 16, 24, 36 or ∞.** Stored on
  the event (`null` = unlimited). Every guest gets the same roll.
- **The roll is server-authoritative.** `claim_shot(event, photo_id)` counts under
  a lock on the caller's member row and returns `shots_left` (null = unlimited);
  the client never decrements as truth. The photo id is minted on the device, so
  the claim is idempotent — a retry on bad venue Wi-Fi cannot burn two frames —
  and a frame is never refunded. Refusals carry `hint`: `roll_empty`,
  `event_closed` (`lib/photos.ts` turns them into typed errors). "Unlimited" has a
  fair-use ceiling of 150 per guest (`unlimited_roll_cap()`).
- **One look per event**, picked by the host on 03 (replaces Format). The look is
  baked into the JPEG on the device at capture; the server stores the result.
- **Reveal is enforced by RLS, not by the app.** Until the event is developed a
  member can read only their own photo rows and storage objects.
  `is_event_developed()` is true by status **or by the clock**, so photos become
  readable at `ends_at` to the second; the pg_cron job (`develop_expired_events`,
  every minute) only flips `status` so realtime can tell open apps. The host can
  develop early with `end_event()`. `isDeveloped()` in `lib/events.ts` mirrors it.
- **Uploads must belong to a claimed frame.** The bucket's insert policy checks
  the file name against the caller's `photos` rows:
  `{event_id}/{user_id}/{photo_id}.jpg` and `…_thumb.jpg` (`lib/storage.ts`).
- **Photos can be added from the phone's library** (2026-11-21, the user):
  an "Add" glass capsule in Your shots and in a developed album's top bar
  opens Apple's picker (`expo-image-picker`, required lazily — **needs a new
  native build**) for up to the shots left; any photo, kept without the look
  (`imported` on the queue entry, `developPhoto(…, null)`). **The roll is the
  only limit, also after the end**: `claim_shot()` refuses only `setup` since
  `20261121145855_claims_after_develop.sql` (so camera frames still queued at
  the end now upload too). Not seen on a device.
- **`max_members` is a hard cap** (`join_event` refuses with `hint = 'full'`), and
  joining stays open after the event is developed so a latecomer's link opens
  the album.
- **Uploads are durable.** A captured file is moved somewhere persistent and
  queued before the shutter animation finishes; the queue survives app kills and
  retries (`lib/upload-queue.ts`). (The video version never had this — it was
  its biggest gap.)
- **Design for Phase 2 now:** keep a print-capable original (long edge ~3000px)
  plus a thumbnail, with width/height, author and capture time on the row; go
  through one storage seam (`lib/storage.ts`) so the bucket can move to
  Cloudflare R2; never hard-delete before the retention window.
- **Retention is 6 months after the event was developed** (decided
  2026-11-15, was 12) and it deletes the whole event: files, photo rows, roster
  and the event row. `purge-expired-events` (edge function, woken daily by
  pg_cron) removes the files through the storage API — SQL cannot delete
  files — and then calls `purge_event()`. **"Never earlier" lives in the
  database:** `purge_event()` refuses an event that is not developed, is
  younger than `retention_period()`, or still has objects in the bucket.
- **The event image** (2026-11-21, the user): 03.1 (`(onboarding)/cover`,
  after the look; onboarding is 5 steps now) picks one of the six stock
  pictures or the host's own photo, previewed in the look. 05.1 applies it
  right after the event exists (`applyCover`, best effort). `events.cover`:
  null / `sample-N` / `upload` (file at `photos/{event}/cover.jpg`, so the
  purge and account deletion take it with the photos; members read it any
  time, only the host writes — migration `20261121162520_event_cover.sql`).
  Drawn through the look (`LookPreview`'s `source`) behind 12 and the top of
  09. The host changes it any time through "Change image" in the moment's
  menu (`(host)/cover`, the same `CoverPicker`). **It heads the moment everywhere**
  (the user, 2026-11-21): the Moments spotlight and the album's header draw
  it (`EventCoverImage`) instead of the latest or a random photo. The six stock choices show
  no people (`assets/images/covers/`, also in the web camera and the clip as
  `sample-N.jpg`). **Not yet on the Moments list**: that list was being redesigned in a
  parallel session (`MomentHero`/`MomentRow`) at the time. Not seen on a
  device.
- **12 has no cards** (2026-11-21, the user): the wait with a larger ping,
  "24 photos each" and "Develops Sat, 22 Nov at 23:00" as plain lines, "How
  it works" as underlined text with an icon and chevron, and a glass QR
  button top left that opens 09 (`from=waiting`) for any member.
- **A swipe-through intro after 11** (`(guest)/intro`, 2026-11-21, the user,
  replacing steps that made 12 scroll): once per moment and phone
  (`lib/guest-intro.ts`), then 12. Pages: the roll written huge ("24 —
  photos. That's your whole roll.") over a still of the camera (`MiniCamera`
  in the moment's look); hidden until the end (own print clear, others dark);
  missions, only when on ("up to N", an example); the end date → "Got it".
  Skip at the top. 12 is one screen again: the card, "24 photos each ·
  develops Sat, 22 Nov, 23:00" and a "How it works" link that replays the
  intro. A developed moment skips it. 12 has the sample photo in the
  moment's look fading into the page, two chips (roll, end) and a "How it
  works" row with an icon and a chevron. **Not seen on a device.**
- **"Start the Event" stays** (decided 2026-11-15): the host's tap on 10 moves
  the event from `setup` to `live`; guests wait on 12 until then.
- **A browser guest sees the album on the web** (decided 2026-11-16,
  replacing "no web album" of 2026-11-15) — only through `/j/{CODE}`, only for
  members, by the same RLS. There is still no public or host web album.

- **Pricing (final, decided 2026-11-15, replacing "free up to 100, one SKU"):** free
  up to 50 guests on a finite roll; `left_small` (US$9.99) for the unlimited
  roll in a group up to 50; `left_medium` (US$14.99) up to 100 guests;
  `left_large` (US$19.99) up to 150; `left_unlimited` (US$24.99) up to 200. One purchase per event, paid by the
  host at creation. A purchase unlocks a group size; `create_event()` is the
  authority (`free_max_members()`, `unlock_max_members()` — migration
  `20261115010000_price_tiers.sql`), `lib/tiers.ts` mirrors it for the button,
  and the pay-first-then-create flow in `hooks/use-event-creation.ts` stays.
  05.1 shows the price on the button only; under the choices a paid event says
  "No subscription." and a free one says nothing.

- **Pricing, third version (2026-12-01, the user, after reading once.film's
  list: about $10 under it per size, and its unlimited-shots add-on; branch
  `feature/pricing`, replacing the second version below before that reached
  production — NOT live: on staging since 2026-12-01, not on production;
  store products not created):** free up to 25 guests; **$9.99 up to 50,
  $19.99 up to 100, $39.99 up to 150, $59.99 up to 200, $89.99 "unlimited
  guests"** (a group of 500, `max_event_members()`, drawn as ∞); **the
  unlimited roll adds $9.99 to any group**, the free one included. Migration
  `20261201000000_pricing_3.sql`, verified on staging with SQL as a host in a
  rolled-back transaction (the local stack was not running).
  - **Every combination is a store product**: `left_roll` (25 + ∞),
    `left_50` / `left_small`, `left_100` / `left_medium`, `left_150` /
    `left_large`, `left_200` / `left_unlimited`, `left_500` /
    `left_500_roll`. The four old ids are the combinations *with* the
    unlimited roll on purpose: a released app buys them for "this group, any
    roll", and they still cover that — an old app can never pay for something
    this server refuses.
  - **Everything is levels of $10**: `plan_level()` = `group_level()` + 1
    for the unlimited roll; `product_level()`; upgrades `upgrade_10` …
    `_90`. The tier functions (`tier_product`, `plan_tier`, `tier_level`, …)
    are dropped. `event_plan_quote()` also returns `unlocked_level`,
    `required_level`, `paid`.
  - **App:** `lib/tiers.ts` (`GroupTier` with two products, `tierFor()`
    returns the plan's product, `upgradeFor()` takes `{ level, paid }`);
    05.1 shows the group's price beside the group, "Unlimited photos each ·
    +$9.99" under the rolls, and the sum on the button. Group presets are
    10 · 25 · 50 · 100 · 150 · 200 · ∞ (5 is gone; `lib/roll.ts`). 10's badge
    reads "3 joined" for an unlimited group.
  - **05.1 laid out again the same day (the user: on an iPhone the pricing
    "looks bad"):** each question is a label with its answer at the right
    end of the row, the subcopy and divider are gone, the close-up is
    shorter (`RollSetup.windowShare` 0.46), and **one card adds the price
    up** (`components/ui/plan-receipt.tsx`, tokens `PlanReceipt`,
    `PlanSetup`): the group, the roll ("Included" / "+ $9.99"), a creator's
    discount as its own line, the total with "No subscription." The price
    beside the group and the "· +$9.99" line under the rolls are gone — this
    supersedes the two sentences above about them. In edit mode the total
    reads "To pay now". **Not seen on a device.**
  - **The price card is gone again (2026-12-02, the user, after TestFlight:
    "remove this calculation table"):** `plan-receipt.tsx` is deleted. The
    group's price ("Free", "$19.99") stands at the right end of the Guests
    row, "+ $9.99" at the right end of the roll's row only while ∞ is picked;
    the answers in words and "No subscription." are dropped, the sum is on
    the button. **Until the four old products are repriced the button's sum
    is lower than the parts** (it shows the store's price of `left_small` …).
    **Staging has no `REVENUECAT_SECRET_API_KEY`**: a paid creation there
    fails after the purchase ("reconcile failed") until the secret is set.
    Landing's demo photo `20-mia.jpg` was a landscape picture squeezed to
    2:3; re-cropped from the website's original.
  - **Website:** six plans on the pricing picker, the unlimited roll
    selectable on every one; FAQ, guides and comparisons in all five
    languages; `ROLL_ADD_ON` in `site.ts`.
  - **Release order changed:** create the products → `db:push:prod` (the new
    server understands old and new ids) → release the app → reprice the four
    old products and deploy the website. The released app against the new
    server still offers 26–50 guests as free (refused, no money taken).
  - **Not seen on a device; no purchase ran.** 10's bubbles with hundreds of
    members are untried. The second version's details below are history.

- **Pricing, second version (2026-11-30, the user; branch `feature/pricing`,
  replacing the bullet above — NOT live: migration on staging since
  2026-11-30, not on production; store prices unchanged, website and
  marketing still say the old ones):** free up to
  **25** guests on a finite roll (25 is a group size 05.1 offers); `left_small`
  $9.99 up to 50 guests, any roll (and the unlimited roll in a smaller
  group); `left_medium` $29.99; `left_large` $39.99; `left_unlimited` $49.99.
  Migration `20261130000000_pricing_2.sql`, verified locally with SQL as the
  host. Upgrades are counted in **levels of $10 of list price**
  (`tier_level()`: 1, 3, 4, 5; `purchases.upgrade_steps` now holds levels):
  `left_upgrade_10` / `_20` / `_30` / `_40` — **none exists in a store**.
  Events that exist keep their plan (`event_unlocked_tier()`); an event that
  never paid buys the tier's own product when it grows. **The app no longer
  has the price list built in:** `loadPricing()` in `lib/tiers.ts` reads the
  free limit and the tiers from `pricing()` and the amounts from the store,
  05.1 reads them through `usePricing()`; the constants there are only the
  fallback. The released app still has the old list built in: after the
  switch it shows the old price on the button and offers 26–50 guests as
  free, which the server refuses. **Not seen on a device; no real purchase
  ran.** Release order: new app version out, then store prices,
  `db:push:prod` and the website on the same day.

- **Creator codes (2026-11-30, the user; same branch, NOT live: migration
  on staging since 2026-11-30, not on production; the discounted products
  exist in no store):** a creator or
  photographer gets a code ("ANNA200"); a host types it on 05.1 ("Have a
  code?" → the native sheet `code-sheet`, `lib/code-request.ts`). Migration
  `20261130010000_creator_codes.sql`, verified locally with SQL and, for
  `create-event`, over HTTP. `creator_codes` is the operator's table (no
  client access; rows are added with SQL). `check_creator_code()` answers
  05.1; `create_event()` takes `p_creator_code` and writes
  `events.creator_code` **on paid and free events**, dropping a code that is
  not usable today without an error. A paid event with a code is bought as
  the tier's discounted product, `left_small_c25` / `left_medium_c25` /
  `left_large_c25` / `left_unlimited_c25` (25% off, the price set in the
  stores). **A discounted purchase can only be spent on an event carrying a
  code with that discount** — a trigger on `purchases`, so it holds for every
  door. The discount applies at creation only; a later plan change is sold at
  the list price. The operator reads `creator_code_sales` and
  `creator_code_summary` (service role; the commission there is a US
  estimate at 85% proceeds — pay from the store's own reports). Deal agreed:
  25% off for the host, 50% of what LEFT receives to the creator, 6 months
  for creators, 12 for photographers. **Not built:** a code in the invite or
  a link, the code in Event settings, free top-tier events for creators.
  **Not seen on a device; no purchase ran.**

Statuses: `setup → live → developed`. Clients cannot write `status`, `ends_at`,
`roll_size`, `max_members` or `shots_taken`, cannot INSERT events or photos, and
cannot UPDATE a photo row or DELETE a roster row — `create_event()`,
`claim_shot()` and `mark_photo_uploaded()` are the doors.

## The web camera (2026-11-16)

- **`leftmoment.com/j/{CODE}` is a camera for guests without the app**
  (`web/src/pages/j/index.astro`, `web/src/shoot/`): name → (waiting) →
  camera → developing → album. Phones with the app never see it (universal
  links). Details: `web/README.md`.
- **The app comes first** (2026-11-21, the user): a new guest sees "Join the
  film" with only the store buttons and a quiet "Continue in the browser";
  the name form then carries a note that the browser version is limited,
  with a link back. "Open in LEFT" is gone (universal links and the App
  Clip's card cover it). A guest who already joined in that browser goes
  straight back in. Android gets the same screen ("Coming soon to Google
  Play" until `SITE.playStoreUrl` is set).
- **Same server doors, no migration:** anonymous sign-in, `join_event()`,
  `claim_shot()`, the pinned storage paths, `mark_photo_uploaded()`, RLS for
  the reveal. A door that changes for the app changes in `web/src/shoot/api.ts`
  too.
- **The look is a WebGL port of the SkSL** (`web/src/shoot/look-gl.ts`) fed by
  the app's own recipes (copied by `web/scripts/sync-legal.mjs`). Change the
  shader in both files.
- **Upload queue on IndexedDB** (`web/src/shoot/queue.ts`), the app's order and
  refusal handling. The counter is the server's minus unclaimed queued frames.
- **No push on the web**: a calendar reminder and a 15 s poll.
- **Missions on the web (2026-11-17)**, the guest half only, through the same
  RPCs (`api.ts`): "Are you one of these?" on the join form, the "Missions
  1/3" capsule and the armed "Next photo: …" in the camera, the intro sheet
  once per event, "Mission" in Your shots' viewer (re-tag or "Not a
  mission"), and the caption in the album. The queue tags after the claim
  (claim → tag → upload) and drops a refused tag, never the photo; writes to
  a queued entry merge (`update()`), so a re-tag during the upload survives.
  Run against the local stack with a synthetic camera, online and offline —
  never on a phone. Hosts still plan missions in the app only.
- **The App Clip came second** (decided 2026-11-16): a QR-invoked App Clip
  must stay under 15 MB, which the RN app with Skia and VisionCamera cannot,
  so it is a small native SwiftUI target — "The App Clip" below. On an iPhone
  the clip's card appears over `/j/` (the `apple-itunes-app` meta tag,
  `Base.astro`'s `appClip`); the web camera stays for everyone else.
- **1.3.0 on the web (2026-11-29):** reveal modes (`isOver` / `isRevealed` /
  `isLiveReveal` in `api.ts`; a live reveal shows everyone's photos in the
  gallery while the event runs, a delayed one keeps the smudges after the end
  and no longer falls back to the camera); the invitation on the join form
  through `invite_preview` (cover, host, when, reveal, roll — the old form
  if the call fails) and "Starts …" while waiting; the guest book (teaser
  row in gallery and album, the book, a note or a photo from the phone, edit
  and delete; Caveat via `@fontsource/caveat`; **the web polaroid has no
  look** and no report button); the camera's top right is the missions
  capsule, the countdown pill is gone, and the tile left of the shutter opens
  the gallery at the guest's own photos ("Your shots" as a screen is gone);
  the viewer's delete / report stand top right. Walked in a desktop browser
  against staging on a developed moment (invitation, album, guest book add /
  edit / delete). **Not walked: a running event (camera header, live and
  delayed reveal), a photo polaroid. Never on a phone.**
- **Not seen on a phone:** real camera resolution in Safari/Chrome, the torch
  (only Chrome on Android exposes it), the white front flash, save via the
  share sheet, in-app browsers.

## The App Clip (2026-11-16)

**Since 2026-11-23 the clip has the album and the demo — see "The demo"; that code has never compiled.** **Compiled on EAS since 2026-11-18, never run.** The user is on Windows; the
clip builds only on EAS (the GitHub workflow), and nothing in it has run on a
phone. Its EAS credentials (the clip's own provisioning profile) were set up
interactively once with `eas credentials`; a CI build cannot create them. Decided with the user: shoot + developing (no album in
the clip), hand-off through the App Group, `com.leftmoment.app.clip`,
`@bacons/apple-targets`.

- **Scanning an invite opens a native clip, no install:** name (11) →
  waiting (12) → camera (13) → the developing state with a countdown and
  "Get LEFT" (`SKOverlay`). The album is the full app's. A phone *with* the
  app opens the app (universal link); without either, Safari shows the web
  camera with the clip's card on top.
- **SwiftUI and system frameworks only** (`mobile/targets/clip/*.swift`): no
  React Native, no Supabase SDK, no packages. That is what keeps it far under
  the 15 MB limit for QR invocation (iOS 17+, the clip's deployment target).
  Fonts are the app's (Newsreader, Inter, DM Serif — ~1 MB in `Fonts/`).
  Expected 2–4 MB; App Store Connect shows the real size per build.
- **How it gets into the build:** `@bacons/apple-targets` reads
  `targets/clip/expo-target.config.js`, adds the target (product type
  on-demand-install-capable), the "Embed App Clips" phase and the clip's
  entitlements (`appclips:leftmoment.com`, the App Group, the parent app id).
  **`exportJs: false` is load-bearing** — the package bundles React Native
  into a clip by default. `plugins/with-app-clip.js` then gives the clip the
  app's version (the package hardcodes 1.0; the store rejects a mismatch),
  passes `EXPO_PUBLIC_SUPABASE_URL` and the key into its Info.plist (as
  scheme + host: an unquoted `//` in project.pbxproj reads as a comment), and
  regenerates the looks. **It must stay listed before `@bacons/apple-targets`
  in app.json** — mods run in reverse order, and its Xcode action needs the
  target to exist. `ios.appleTeamId` is set because the package needs it.
- **`targets/clip/Info.plist` is ours, not generated** (the package writes one
  only when none exists, with a storyboard the clip does not have).
  `Assets.xcassets` in that folder *is* generated on every prebuild and is
  gitignored.
- **Same server doors as the app and the web camera** (`Server.swift` mirrors
  `web/src/shoot/api.ts`): anonymous sign-in (`/auth/v1/signup`), refresh,
  `join_event`, `claim_shot`, uploads to the pinned paths with `x-upsert`,
  `mark_photo_uploaded`. No migration. A door that changes for the app
  changes in `Server.swift` too.
- **The looks are a Metal port of the SkSL** (`LookRenderer.swift`), compiled
  from source at runtime (`makeLibrary(source:)`) so the target needs no
  Metal build flags. The recipes, `LENS`, `GRAIN_CELLS` and `PhotoOutput` are
  generated into `LooksGenerated.swift` from `constants/looks.ts` by
  `scripts/sync-clip-looks.mjs` — on every prebuild, and committed. **The
  shader's maths now lives in four places** (SkSL, WebGL, the clip's Metal,
  and the same Metal in the VisionCamera patch); change all four. The maths runs on sRGB-encoded values, as Skia's does: textures are
  `unorm`, never `_srgb`.
- **The viewfinder is 1920x1440** (2026-11-19): `viewfinderFormat()` in
  `Camera.swift` picks the 4:3 format with those video frames that still takes
  12 MP photos, instead of leaving it to the `.photo` preset. **Not seen.**
- **The viewfinder shows the film** (no grain): AVFoundation BGRA frames →
  `CVMetalTextureCache` (no copy) → the shader → a `CAMetalLayer`, drawn on
  the camera's queue. Metal may be used from any thread — the Skia
  per-thread-context crash of the app's camera does not apply here.
- **Photos:** 4:3, at most 12 MP (a 48 MP sensor would only be scaled down to
  the 3000 px print), JPEG, oriented by `RotationCoordinator` (a sideways
  phone takes a landscape picture), selfies mirrored on the connection as
  previewed. `Developer` bakes the look: original 3000 px at 0.88, thumbnail
  640 px at 0.72 — the app's `PhotoOutput`. Back flash is the system flash;
  the front flash is a white screen for `leadMs` (320 ms).
- **The app's 2026-11-18 design, ported (same day, the user; written on
  Windows, never compiled before the next EAS build, never seen):** the
  viewfinder is full screen to the shutter bar, bottom corners rounded, with
  the header (name, "17 left" warming over the last three, "Missions 1/3",
  the "01 d 23 h" countdown → developing) and flash · zoom · flip as glass
  over it on scrims (`CameraTokens` in `Theme.swift`). **Zoom has the lens
  stops and the live "1.2×" pill** (`lib/zoom.ts` ported into `Camera.swift`;
  the start lens is now the wide one on a wide + tele phone too). Prints are
  centre-cropped to the frame (`Developer.develop(cropAspect:)`). Glass is
  `.glass(shape)`: Liquid Glass on iOS 26, a material before, solid under
  Reduce Transparency. Your photos is a full screen like the app's roll;
  11's names are 02's pills with "None of these", and a pick fills the name
  field; copy follows the app's vocabulary. No close button and no invite
  tile in the clip.
- **Three camera changes of 2026-11-19 (the user, after TestFlight), never
  compiled:** the clip stays portrait and, like Apple's Camera, only the
  icons turn upright when the phone is sideways (flash, flip, zoom labels,
  last-shot tile; the header does not turn) — the shutter never moves. While
  a mission is armed the "Missions 0/1" capsule is hidden and "Next photo: …"
  takes its place with a gap under the counter; tapping the note opens the
  list. Your photos' single frame pages sideways through all frames
  (`TabView` page style).
- **1.3.0 in the clip (2026-11-29), written on Windows, never compiled:**
  reveal modes (`EventInfo.isRevealed()` / `waitsFor()`; the album while a
  live reveal runs, the smudge gallery after the end of a delayed one), the
  invitation on 11 through `invite_preview` and "Starts …" on 12, the guest
  book (`Guestbook.swift`: teaser row, book, a photo from the phone
  (`PhotosPicker`) or a note, edit, delete — **no selfie camera, no report,
  system serif italic instead of Caveat**), the compact missions capsule top
  right. **The countdown left the camera's header and stands in Your photos'
  top right**, which leads to the developing state and the host's "Develop
  now". `getEvent` asks for the four new columns and falls back to the old
  list on a 4xx (code 42703 is remembered for the run), so the clip still
  works against a server without the migrations — that fallback was only
  checked against an unknown column, not a real old server. Request shapes
  checked over HTTP against the local stack. Likeliest compile errors: the
  larger view builders in `Screens.swift` (`NameScreen`, `AlbumView`) and
  `Guestbook.swift`'s picker and composer.
- **The app’s look, buttons and gestures in the clip (2026-11-29, the user),
  never compiled:** one set of buttons in `Theme.swift` (`PillButtonStyle`,
  `CircleIconButton`, `GlassButton`, `PressScaleStyle` — scale on
  touch-down); the gallery and album have the app’s hero header and tiles;
  polaroids are written in Caveat (`Fonts/Caveat_500Medium.ttf`,
  `Caveat_400Regular.ttf`, in `UIAppFonts`, about 515 KB, system serif as
  the fallback); `Theme.gutter` is 28. The guest book’s entry viewer is an
  overlay with sideways paging, **drag down to close** (a simultaneous
  `DragGesture` that picks its axis once per touch) and the left-edge swipe;
  sheets are native `.sheet`s on the app’s surface; `EdgeSwipeBack` is on
  the guest book, the composer and the developing screen too — **its 24 pt
  strip takes the taps on the left 16 pt of the left tile column**. Photos
  already shared one `PhotoViewer`. Likeliest compile errors:
  `GuestbookViewer.pullGesture`, `HeroActions`, `PillButtonStyle`.
- **The app's guest book and album changes of 2026-11-29, in the clip
  (the user), written on Windows, never compiled:** the entry viewer has ✕
  top left, "2 / 7" between, the bin top right in `Theme.destructive`, the
  pencil alone at the bottom; the composer has no text field — the print's
  bottom edge is one (`PolaroidView`'s `writing` / `focus`, "Tap to
  write…"), a tap on the print focuses it, the counter is centred; the
  developed album's tiles start as their blurhash (`AlbumPhoto.blurhash`,
  selected from `photos` — the column is on staging and production) and the
  thumbnail fades in over it (`GalleryTokens.thumbFade`). Likeliest compile
  errors: `PolaroidView.handField`'s conditional `.focused`, the
  `GalleryThumb` condition list.
- **Five clip fixes of 2026-11-29 (the user, from screenshots of the clip),
  written on Windows, never compiled:** the guest book's covers pad their top
  bar from the window's inset (`windowTopInset()`; the composer, a cover over
  a cover, had its ✕ and "Add" in the status bar); the developing header has
  only Camera and Develop now as capsules, "Get the LEFT app" is an underlined
  link under the note (three capsules stacked); "Take a polaroid" — a square
  front-camera viewfinder in the look (`PolaroidCameraScreen`, its own
  `CameraController(startPosition: .front)`), developed square and handed to
  the composer; an empty book shows the app's wall (`GuestbookWall`,
  `Samples/guestbook-1/2.jpg`); **"Your photos" is gone** — the tile left of
  the shutter opens the developing state (gallery or album) scrolled to the
  guest's own photo (`ClipModel.focusMine`), as the app's `focus=mine`.
  Every "Your photos" above is history. Likeliest compile errors:
  `GuestbookWall`'s tuple tokens, `focusOwn`'s `ScrollViewProxy` use.
  (These compiled on EAS 2026-11-29, staging build.)
- **The clip's guest screens, redone (2026-11-29, the user, from TestFlight
  screenshots), written on Windows, never compiled:** 11 asks one question,
  "What's your *name?*" — the host's names are wrapping badges under "Tap
  yours if you're here." (`NameBadges`, `FlowLayout` in `Missions.swift`;
  `NameList`'s full-width rows are gone), and "+ Add your name" stands above
  Continue and becomes the field there; no scroll bar. The intro is three
  pages at most: the roll on **the app's iPhone frame**
  (`Samples/iphone-frame.png`, 427 KB; `PhoneMocks.swift`: `PhoneFrame`,
  `CameraMockView` taking three photos by itself, `PhoneStage` cutting the
  phone into the page), missions with "Next photo: …" popping out of the
  same phone (`MissionNoteMock`), and "Developed together" — hidden and
  develop merged, prints plus a pill with the reveal time; the old
  hand-drawn `PhoneMock` is deleted. 12 shows the picture over 78% of the
  screen, the facts as glass chips, "How it works" and "On the list?" as
  glass capsules side by side. The invite sheet fits its content
  (`.height` detent). **Buttons are Liquid Glass on iOS 26** (the user's
  pick): `PillButtonStyle` primary is glass tinted off-white, the others clear
  glass, a disabled primary clear glass with dim text; `CircleIconButton`s
  are glass; before iOS 26 and under Reduce Transparency the old surfaces.
  Likeliest compile errors: `PhoneStage`'s memberwise init with two builder
  closures, `PillBackground`'s availability branches.
  **Later the same day (the user, from the running DEVTEST), never compiled:**
  the mission sheets and the guest book's chooser are as tall as their rows
  (`.height` detents, measured); **the camera has an invite tile right of the
  shutter** (`InviteTile` → the shared `InviteSheet`; "no invite tile in the
  clip" above is history); the gallery's and album's page slides over the
  event image under a fade, not a hard edge (`PageFade`, the header kept
  above it with `zIndex`); the Live Activity shows LEFT's logo
  (`targets/clip-activity/left-logo.png`, template-tinted) instead of the
  `camera.aperture` symbol, in the Dynamic Island and beside the event's
  name on the Lock Screen. The clip's home-screen and notification icon was
  already the app's `icon.png`.
- **Four clip changes after the DEVTEST run (2026-11-29, the user), never
  compiled:** the waiting screen's facts ("24 photos each", "Developed Wed,
  2 Dec, 15:30", a planned start) are plain lines with icons under the
  wait, in the ping's column — as glass chips they read as buttons; "How it
  works" and "On the list?" are larger glass capsules (`GlassButton`'s
  `large`, 48 pt) centred at the foot. The camera's last-shot tile opens the
  gallery at its header again, no scroll to the guest's own photos
  (`focusMine` stays, unused by the tile). Missions use SF `target`
  (concentric rings, as the app's Feather `target`) instead of `scope`,
  also in the Live Activity. In the viewer a marked photo's caption
  "Mission · …" is the button that opens the picker; the separate "Mission"
  button shows only while the photo has none.
- **Swift sources must be saved as UTF-8.** `LEFTClipActivity.swift` was once
  saved through a Windows codepage and showed "itâ€™s" on the Lock Screen.
- **Live Activity (2026-11-18, the user: "stay in the notifications so I can
  tap and see I have 4 more photos").** `targets/clip-activity`: a widget
  extension with Live Activities only, embedded **in the clip** (Apple's
  rule), bundle ID `com.leftmoment.app.clip.activity`, entitlement
  `com.apple.developer.on-demand-install-capable`. `@bacons/apple-targets`
  embeds widgets in the main app; `with-app-clip.js` moves the embed and the
  dependency into the clip on every prebuild. Lock Screen and Dynamic Island
  show the count, the open missions and a self-ticking countdown; a tap
  opens the invite URL, i.e. the clip's camera. Started on entering the
  camera, updated locally on every change (`ClipModel.liveRoll` →
  `LiveRoll.sync`), ended an hour after the clip sees the film developed.
  **No push updates** (needs APNs): with the clip closed only the countdown
  moves; `staleDate` is the event's end. `RollActivityAttributes` is
  duplicated in both targets (`targets/_shared` would also compile into the
  RN app) — keep the two files identical. System serif in the extension, not
  DM Serif (fonts would double in the clip). **Unverified in any way but
  config resolution: Windows cannot prebuild iOS.**
- **Upload queue on files in the App Group folder** (`UploadQueue.swift`,
  `clip-shots/`): the app's order (claim → upload both → mark), its refusal
  handling, retry on reconnect (`NWPathMonitor`), on foreground and with
  backoff. The counter is the server's last `shots_left` minus unclaimed and
  still-developing frames. **Every change to it happens in one step**
  (2026-11-19: it rolled 15 → 14, back to 15 and to 14 again, because the
  frame left "developing" before the queue was re-read): `enqueue()` returns
  the new `UnclaimedCount`, the claim and refusal notifications carry it next
  to `shots_left`, and its `revision` keeps an older count from winning.
  The app's `RollCounter` rolls its digits the way the clip's
  `.numericText()` does (slide and fade, no blur). **Neither seen on a
  device.**
- **Hand-off to the full app: the App Group** `group.com.leftmoment.app`
  (both targets carry it). The clip keeps its session (access + refresh
  token, user id) under `left.clip.session` in the group's UserDefaults and
  re-reads it before every refresh. On the app's first launch
  `lib/clip-handoff.ts` adopts it with `auth.setSession()` — only when the app
  has no session of its own — and deletes it; the root layout runs it before
  its session check. Same user, same roll; the film is in Moments.
  `ExtensionStorage` (from `@bacons/apple-targets`) is the native reader; in
  a build without it, its JS is a no-op.
- **Accepted:** frames still queued in the clip when the app replaces it stay
  in the App Group folder, undrained by the app. A refresh token the clip can
  no longer use (revoked, or rotated by the app) ends that identity; the next
  join is a new member with a fresh roll — the known gap.
- **Back swipes (2026-11-19, the user):** a drag in from the left edge closes
  the viewer (app: mode 4 in `PhotoViewer`, with the screen's own swipe-back
  off while a photo is open; clip: `EdgeSwipeBack`) and, in the clip, takes
  Your photos back to the camera (a full-screen cover has no back swipe of
  its own). **Not seen on a device.**
- **Polling, no realtime:** waiting and camera re-read the event every 15 s
  and on foreground.
- **On reopening, the clip asks for its roster row before the event**
  (`ClipModel.load`): RLS hides the event from a non-member, so a guest whose
  row is gone (deleted account) saw "This invite link doesn’t work any more"
  instead of 11 (2026-11-19, build 15).
- **Missions (2026-11-18, `Missions.swift`, `YourShots.swift`).** The
  guest half, as in the app: "Are you one of these?" on 11 (claimed after
  the join); "Missions 1/3" under the counter opens the list, a tap arms the
  next frame ("Next photo: …" at the frame's top edge); the queue tags
  after the claim (claim → tag → upload → mark, a refused tag drops the tag,
  never the photo). **Your photos** — the tile left of the shutter — is the
  guest's own frames (queued files, then signed URLs) with "Mission" on a
  frame to tag it afterwards. **Its viewer is the app's `PhotoViewer`**
  (2026-11-19, the user, for the release): full screen, swipe sideways,
  pinch and double-tap zoom (a `UIScrollView` per page), a tap hides the
  chrome, glass ✕ and "3 / 12", the caption and "Mission" at the bottom. It
  opens from its tile and closes into the current photo's tile with drag
  down — the iOS 18 zoom transition; on iOS 17 a plain cover with its own
  drag down. **Never compiled before the next EAS build.** **No intro sheet** (the
  user's call). Server calls checked against the local stack over HTTP.
- **Invite codes have no I, O, 0 or 1** (`[A-HJ-NP-Z2-9]{6,12}`, here and in
  `lib/invite.ts`): a link with one is "not a LEFT invite". The seed's
  `DEV123` is such a code. The hosted test event is `DEVTEST` (2026-11-18,
  missions on, named people Markus and Anna). **On staging, since 2026-11-29,
  `DEVTEST` is "Test: Summer party"**, hosted by the user's own staging
  account, in `setup`, missions on (1 each), the names Anna, Markus, Lea and
  Tom with a personal mission each, plus four general ones; staging's older
  "Test Party" is `OLDTEST`. A demo moment is full by design (5 of 5: the
  visitor and four sample guests) — its invite answers "group is full". "Try again" only shows when
  there is a code to retry — it used to fall through to "Scan an invite".
- **Testing from TestFlight:** App Store Connect → TestFlight → the build →
  App Clip Invocations (`https://leftmoment.com/j/DEVTEST`), then open it
  from the TestFlight app. Local Experiences need the clip installed as a
  clip (Xcode), which a TestFlight install is not.
- **The user's steps** (App Group identifier, EAS credentials for the clip,
  App Clip experiences in App Store Connect, local experience for testing,
  the size check) are `docs/LAUNCH.md` §7a; device checks in §8.

## The demo (2026-11-23)

Decided with the user: a private demo per visitor, "Develop now" instead of a
countdown, sample guests already inside, a floating badge on every page.

- **`TRYLEFT` is a reserved code, not an invite.** A client that meets it
  signs in anonymously and calls `start_demo()` instead of `join_event()`:
  the app (`+native-intent.ts` → `(guest)/demo`, `lib/demo.ts`), the web
  camera (`openDemo()` in `web/src/shoot/app.ts`) and the clip
  (`ClipModel.startDemo`). All three skip name, intro and waiting and open
  the camera.
- **`start_demo()`** (migration `20261123010000_demo.sql`) returns the
  caller's demo — the one still running, the one developed within the last
  hour (so the link reopens its album), else a new one: live, roll 5, 24 h,
  the caller is the **host**. That is why "Develop now" is the ordinary
  `end_event()` and no policy changed. Five a day per user
  (`hint = 'demo_limit'`).
- **The sample guests live in one template event** (`events.demo =
  'template'`, invite `LEFTDEMPLATE`, a host nobody can sign in as). Four
  anonymous users joined and uploaded ten stock photos through the normal
  doors: `node web/scripts/seed-demo.mjs LEFTDEMPLATE` (publishable key; a
  second run is refused with "full"). A visitor's demo (`demo = 'visitor'`)
  copies the roster and the photo **rows**; the files are never copied — the
  rows point into the template's folder, which one storage policy lets any
  signed-in user read. So a `storage_path` is not always under its own
  event's folder: sign what the row says.
- **Retention:** a visitor's demo is purged 7 days after it developed
  (`demo_retention()`), the template never. Demos enqueue no notifications.
- **The clip has an album now** (replacing "the album is the full app's"):
  once any moment is developed, the clip shows the prints three to a row, the
  viewer, and "Get LEFT". No save, share, delete or report there. The web
  camera and the clip show "Develop now" to whoever is `host_id`.
- **The badge** is `web/src/components/TryBadge.astro` (`Base.astro`'s
  `tryBadge`, off on `/j/` and the legal pages): a QR card on wide screens, a
  "Try it now" pill on touch devices, dismissible, hidden while the footer is
  on screen.
- **The website links to `/j/TRYLEFT`** (`SITE.demoPath`; the user,
  2026-11-23, with 1.2.0 about to be released). The released 1.1.0 clip and
  app treat TRYLEFT as an invite and fail ("This invite link doesn’t work any
  more"), so the QR code is broken on iPhones until 1.2.0 is out. `/try` is
  the same demo in the browser only, without the clip's card (`app.ts` reads
  it as the demo) — the fallback: set `demoPath` to `/try`. The badge's
  dismissal lasts for the visit only.
- **To go live:** the migration on the hosted project, then the seed script
  against it, then push the website; the clip and the app need a new build.
  Until the migration is there, `/j/TRYLEFT` shows "Couldn’t start the demo".

## Missions (2026-11-17)

Small photo challenges ("A photo with someone you have never met"), free on
every event. Migration `20261117000000_missions.sql`, client `lib/missions.ts`.
Decided by the user — do not re-litigate:

- **Off by default; 1–3 per guest** (`events.missions_per_guest`, null = off),
  switched on 05.1 or on the host's Missions screen (`(host)/missions`, from
  10). **Creating goes 05.1 → 09 (QR) → 10, missions on or not** (2026-11-19,
  the user, replacing 05.1 → Missions → 09 of 2026-11-18): the host plans the
  missions from 10's Missions row while guests join; 10 has a QR button back
  to 09. **"Start the Event" asks first** (a system alert: the missions are
  handed out and locked, names can no longer change).
- **The planning screen (2026-11-18, the user):** the count is one row with a
  sliders drawer; changing it never touches the list — "Generate N more"
  (`generate_missions()`, migration `20261118000000_missions_generate_move.sql`)
  tops the list up to `max_members` × per guest (personal ones included,
  ceiling 200), unused library missions first, then repeats. **Laid out like
  Apple Reminders** (the user's pick, same day): one mission list, each row
  carries its assignee chip on the right (tap → "Who gets this?" sheet:
  Anyone · every guest · someone not here yet), swipe left deletes, "Select"
  deletes several. A "Guests" row opens a sheet listing everyone who joined
  automatically plus named people, with a + for a name. A joined guest gets a
  `mission_people` row only when a mission is first given to them
  (`ensurePersonFor`). `components/ui/mission-assign.tsx`. Drag-and-drop was
  built and removed the same day. Later the same day (the user): the 1·2·3
  count left the screen — the top card reads "12 of 50 guests get a mission"
  with a + that generates the rest, on/off is a switch beside the title, 05.1
  only has the switch, sheets lift above the keyboard. The list is newest
  first; rows have no Cancel and save on blur. An "Auto-assign" button was
  built and removed (the start deals unassigned missions anyway);
  `auto_assign_missions()` (migration `20261118010000_…`) stays on the
  server, unused. **Not seen on a device.**
- **The host plans before the start, and the start locks it.** The list is
  seeded from a library matched to the event type (`event_type_missions()`,
  20 each, then `general_missions()`, 60), as long as the group could use, at
  most 200 per event. The host rewrites, adds, deletes, and names people
  (typed, for someone not there yet, or linked to a guest who joined) with
  personal missions. Everything is refused once `status <> 'setup'`.
- **Each mission goes to one guest.** Dealt by `deal_missions()` when the
  host starts the event, round by round (everyone's first before anyone's
  second), personal missions first; with fewer missions than guests some get
  none. A late joiner is dealt leftovers by `my_missions()`. No rerolls.
- **A guest claims a name on 11** (`claim_mission_person`), one name each,
  first come first served; a host-linked guest picks nothing. **Names first**
  (2026-11-19, the user, app and clip): the host's names are rows, "Add your
  name" at the end opens the field, tapping a name closes it again; a picked
  name becomes the guest's display name. Only names nobody else holds are
  listed (`mission_people_for_invite()` returns the caller's own as `mine`,
  migration `20261119000000_mission_names_mine.sql`, on the hosted project
  since 2026-11-19), and 11 asks again every 10 s so a taken name disappears. While
  waiting (12) a guest can go back to 11 ("Are you on the list?" / "Change
  your name") until the start; a late joiner still sees unclaimed names.
  **Not seen on a device.**
- **A photo is tagged, never written**: `set_photo_mission()`, one photo ↔ one
  mission, until the film is developed. The upload queue tags after the claim
  as its own step (claim → tag → upload); a refused tag drops the tag, never
  the photo. In the camera, a "Missions 1/3" capsule under the roll counter
  arms the next shot ("Next photo: …" at the viewfinder's top edge); "Your
  shots" can tag a photo afterwards; the viewer captions "Mission · …".
- **The reveal holds**: before developing, a guest reads only their own cards
  and their own photos' tags (RLS on `member_missions`, `event_missions`).
- **Not built:** the mission push notifications (a halfway nudge, the count in
  the last-hour reminder). The web camera and the App Clip (2026-11-18) have
  them. **Nothing seen on a device.**

## Notifications (M4)

- **Two messages, decided and sent by the server.** "Your photos are
  developed." when an event's status flips (trigger on `events`), and a
  reminder `reminder_lead()` (60 min) before the end to guests who still have
  shots, for events of at least 3 h (`enqueue_ending_reminders()`, every
  minute). An event with no photos develops silently.
- **The outbox is `public.notifications`**, one row per event and kind
  (`unique`), which is what makes every writer idempotent.
  `send-notifications` claims rows, asks `notification_recipients()` who gets
  them — that function applies 20's two switches — sends through Expo's push
  API and deletes tokens Expo reports dead. The copy lives in
  `supabase/functions/_shared/expo-push.ts`.
- **Postgres wakes edge functions through pg_net** (`invoke_edge_function()`),
  reading `project_url` and `service_role_key` from **Vault**. Without those
  two secrets nothing breaks — the outbox waits and the purge never runs. The
  functions authenticate the caller by comparing the service-role key.
- **`push_tokens` is keyed by token, not by user**: a phone has one token
  whoever is signed in, the last to register owns it. Written only through
  `register_push_token()` / `unregister_push_token()`.
- **Client: `lib/push.ts`.** `expo-notifications` is `require()`d lazily, so a
  dev build made before the package was added keeps running (without
  notifications). The permission is asked in context, never on first launch:
  a guest waiting on 12, the host on 09, about a second after the first shot
  (`askForPushOnce()`). No foreground handler is set — nothing is shown while
  the app is open. A tap opens the album or the camera (root layout).
- **The switches** (`lib/notification-prefs.ts`) live in AsyncStorage and are
  copied to the token row on every `syncPush()`.
- **`service_role` needs explicit table grants.** On current Supabase a table
  created by a migration gives it none, and RLS bypass does not help. A new
  table an edge function touches needs a `grant … to service_role`
  (`20261115030000_service_role_grants.sql` covers the existing ones — before
  it, the purchase ledger could not be written at all).
- **Real delivery is untested**: it needs APNs/FCM credentials and a device.

## The invitation (1.3.0, 2026-11-28)

- **Creation is event → look → ending → invitation → group** (the user;
  replaces 03.1's picker and its row of six stock pictures). `(onboarding)/cover`
  and the host's "Change image" (`(host)/cover`) both show `InviteDesigner`:
  the invitation inside an iPhone, "Change image" (the host's own photo),
  "Preview" (full screen) and "Use default image". One default picture
  (`DEFAULT_COVER`); a moment created earlier with another stock picture
  keeps it. The roll is chosen after this step, so the card omits it there.
- **Redesigned 2026-11-28 (the user, from a reference):** the phone stands
  in a panel with "Change cover" and "Preview" side by side under it
  ("Use default image" is gone — the user). **On 11 and in its mock the picture is the whole
  screen's background** (`InviteBackdrop`, fade `InviteCard.fullFade`): clear
  at the top, dark only behind the text (`InviteText`), the name field and
  Continue, which stand at its foot. With a host's list of names 11 keeps the
  picture in a box above the list (`InviteHeader`). The card is centred and lists what a guest needs, one fact per
  line: when it runs (start – end during creation; "Until …" for a guest,
  the server keeps no start), when the photos show, the roll. 11 drops its
  "What's your name" headline under the invitation unless the host listed
  names. **The default cover is the landing's mountains, `sample-7`**
  (`covers/cover-7.jpg`, also `web/public/shoot/` and the clip's `Samples/`):
  only ever chosen, never seeded — seeding stays over the first six in all
  three clients. A released 1.2.0 app or clip shows a seeded picture for a
  `sample-7` event. **Not seen on a device; the clip change never compiled.**
- **`PhoneFrame` is the website's frame** (Mockify's iPhone 17 Pro, MIT,
  `assets/images/device/iphone-frame.png`, geometry in `PhoneFrame` tokens):
  children are laid out on a 402 pt canvas and scaled, so the mock shows the
  real layout. Meant for reuse (05.1's mock camera, the new landing).
- **One drawing, two places:** `InviteHeader` (`invite-card.tsx`) is the
  picture in the look with "Invited by …", the name, "Develops in …" and the
  roll. 11 draws it full-bleed above the name (not when changing a name); the
  designer draws 11 as a still (`InviteCardPreview`).
- **A non-member reads the invitation through `invite_preview(code)`**
  (migration `20261128000000_invite_preview.sql`, security definer,
  signed-in callers only): event id, name, host's name, look, cover, end,
  roll, status — nothing else. A second storage policy lets any signed-in
  user read `{event}/cover.jpg`. **So whoever holds an invite link sees name,
  host and image before joining** (flagged to the user). If the call fails
  (an older server) 11 is the old screen. Verified locally with SQL; **not on
  staging or production, never seen on a device.** The web camera and the
  App Clip do not show the card.

- **05.1, rebuilt (step 4, 2026-11-28):** the group is `GroupSegments` (one
  bar, a thumb sliding on `Springs.settle`; the growing circles and
  `group-size-row.tsx` are gone) with "Free" or the tier's price beside "Up
  to N people" — **the price is now in two places**, against "on the button
  only" of 2026-11-15 (the 1.3.0 plan; flagged). The roll cards stand three
  to a row beside `PhoneFrame` + `CameraMock`, whose counter is 13's own
  `RollCounter` and rolls to the picked number. After the create,
  `FilmReadySheet` (a `Sheet` in a transparent `Modal` with its own
  gesture root) shows the invitation and goes on to 09 — on its button, a
  drag or a tap on the scrim. `reset()` still runs before it; the screen
  holds what it draws in state. **Not seen on a device.**
- **05.1's roll, again (2026-11-28, the user, from a reference):** a
  close-up of the top of the iPhone instead of the small phone beside the
  cards — a large `PhoneFrame` + `CameraMock` cut off below the counter and
  fading into the page (`RollSetup.phoneMaxWidth`, `windowShare`, `fade`),
  over the event's picture; the six rolls are one row under it and the
  counter rolls to the pick. The reference's "visibility" section was left
  out on purpose (the user). **Not seen on a device.**
- **05.1 no longer asks about missions** (2026-11-28, the user): the switch
  and `missions-setup.tsx` are gone, every event is created with missions
  off, and the host switches them on from 10's Missions row
  (`(host)/missions`) before the start. While they are off and the event is
  in `setup`, that row is an invitation: "Add photo missions", an example
  mission under it and a plus; otherwise "Missions" over its status. **Not
  seen on a device.**

## Reveal modes (1.3.0, 2026-11-28)

The host decides when everyone's photos show (the user: all three modes,
against my advice to leave "live" out). Migration
`20261128010000_reveal_modes.sql`; verified locally with SQL as guest and
host. **Local only, never seen on a device.**

- **`events.reveal_mode`**: `end` (default, the original rule), `delayed`
  (`reveal_delay_hours` after the end; the app offers 12 h, 1 day, 3 days, a
  week) or `live` (members see each other's photos as they are taken).
- **Two predicates now — do not mix them up.** `is_event_developed()` is
  "the event is over" (unchanged; missions lock on it). `is_event_revealed()`
  is "members may read everyone's photos" and is what every read policy asks:
  photos, the bucket, mission cards, `report_photo()`. For `end` they turn
  true together, so existing events behave as before. In the app:
  `isDeveloped()` / `isRevealed()` / `revealAt()` in `lib/events.ts`.
- **Set once, before the start**: `set_event_reveal()` (host, `setup` only —
  guests shoot knowing who sees what). Clients cannot write the columns.
  Creation asks on a new step, `(onboarding)/reveal` (**six steps**: event,
  look, end, reveal, invitation, group), and 05.1 writes it right after the
  create, best effort — a failure leaves the default, which never shows more
  than chosen.
- **The step's screen, rebuilt 2026-11-28 (the user, from a reference):**
  three sample prints side by side (bride with friends, dance floor, toast —
  `assets/images/reveal/`, crops of the website's pictures) with a guest's
  name, sharp for a live reveal, blurred with a lock and the date they show
  otherwise; under them the three choices as tiles in a row, in the order
  they happen (during · at the end · later), and the delay pills under the
  tiles. The radio list is gone; tokens `RevealStep`. No scroll view on it
  any more. **Not seen on a device.**
- **"Develop now" means now in every mode**: `end_event()` ends the event and
  sets a delayed reveal's delay to 0; it also works after the end while a
  delay still runs.
- **The push "Your photos are developed." is sent when they can be seen**: the
  status trigger skips a delayed event, and `enqueue_reveal_notifications()`
  (in the `notifications-tick` cron job) queues it when the delay is over.
- **The album** (`Album.developed` = revealed, `running`, `waitsFor`): a live
  reveal shows the whole album under `DevelopingHero` (camera, "The event
  ends in") while the event runs; a delayed one keeps the smudge gallery
  after the end, counting down to the reveal, without the camera button. 11's
  invitation, the guest intro and 12 say when the photos show.
- **Not adapted:** the Moments list treats a delayed film as developed from
  the end (its album then shows the countdown). The web camera and the App
  Clip know all three modes since 2026-11-29 (see their sections; the clip
  never compiled). A released 1.2.0 clip knows neither: after the end of a
  delayed film its album shows only the guest's own photos until the reveal.
- A new route needs the typed-routes file regenerated (`expo start`); I
  patched the local, gitignored `.expo/types/router.d.ts` by hand.

## The guest book (1.3.0, 2026-11-28)

Decided with the user: polaroids, notes, or a photo from the phone; visible
to every member right away; three per guest, roll untouched; a host switch,
on by default; the web wall comes later. Migration
`20261128030000_guestbook.sql`, verified locally with SQL as guest, second
guest, outsider and host. **Local only, never seen on a device.**

- **Not part of the reveal.** `guestbook_entries` is readable by every
  member as soon as an entry is `ready`; only the roll's photos wait.
- **The roll's shape of doors:** `add_guestbook_entry(event, entry_id, note,
  has_photo)` (id minted on the device, so a retry is the same entry; limit
  `guestbook_limit()` = 3, note ≤ 150; hints `guestbook_full`,
  `guestbook_off`, `note_too_long`, `empty`) → upload to
  `{event}/guestbook/{entry_id}.jpg` (the bucket accepts exactly a pending
  entry's own path) → `mark_guestbook_uploaded()`. Clients never write the
  table. `delete_guestbook_entry()` for the author or the host,
  `report_guestbook_entry()` → `guestbook_reports` (no client reads it;
  **add it to the operator's daily query**, `docs/LAUNCH.md` §11),
  `set_event_guestbook()` for the host's switch (Event settings).
- **The picture lives under the event's folder**, so the purge and the orphan
  sweep take it. A deleted account's entry rows cascade; its guest book files
  in other people's events stay until that event is purged.
- **App:** `lib/guestbook.ts`; the book is `(library)/guestbook/[id]`
  (`Polaroid` prints two to a row, slightly askew; a tap opens one large
  with delete or report), reached from a book button in the album's top bar
  — **a button, not the plan's "tab in the album"** (the album is one route
  with two states; flagged). The plus offers the square selfie camera
  (`(capture)/polaroid`, `FilmCamera` in a square, `'use no memo'`), a photo
  from the phone, or a note; all end in `guestbook/compose`, where the print
  comes out of a slot (timed, 1.3 s) and the note is typed onto it. One file
  per entry, 1080 px, square for portrait sources, in the moment's look for
  a camera shot.
- **A failed upload takes the entry back**, so it does not use up one of the
  three. Re-read on focus and every 20 s; no realtime.
- **Redrawn 2026-11-29 (the user: "the polaroids look shit", picked from
  mocks):** `Polaroid` is instant film — warm paper with a fine edge, the
  picture seated in it, and a wide bottom edge written on **by hand**
  (`Caveat`, `@expo-google-fonts/caveat`, loaded at run time with the other
  fonts: JS only), the note centred and "— Lea" under it. In the composer the
  print is pushed out of the slot on a spring, lands askew, and its picture
  develops out of grey (`fog`) while the note is written.
- **Advertised** (same day): `GuestbookTeaser` — a book on a small sheet of
  paper (the fan of tiny polaroids could not be seen), the count and a
  chevron — stands under the album's header (both
  states). A glass book button in the camera's
  top right was built and removed the same day (the user): the countdown
  there leads to the album, which has the row. The album's bar keeps its
  button. **Not seen on a device.**
- **One polaroid and one note per guest** (2026-11-29, the user, replacing
  "any three"): migration `20261129010000_guestbook_one_each.sql` — the
  judge is a per-kind check in `add_guestbook_entry()` (a polaroid is an
  entry with a picture), `guestbook_limit()` is 2. Verified locally with SQL,
  on staging. `loadGuestbook()` returns `canPhoto` / `canNote`.
- **The chooser is the app's own sheet** (`GuestbookAddSheet`, three rows on
  `Sheet` in a transparent `Modal`; a used kind is dimmed), not the system's
  action sheet. In the composer "Add" is a glass capsule in the header (at
  the bottom it sat on the keyboard over the text) and the print is signed
  with the guest's name. An opened entry is `GuestbookViewer`: sideways
  pages through the book, a drag down closes (a `Modal` with its own gesture
  root; not `PhotoViewer`, which is for photos). The book's list bleeds `Guestbook.grid.bleed` past
  the column so tilted prints are not cut. **Not seen on a device.**
- **An author can change their words** (2026-11-29, the user):
  `edit_guestbook_entry(entry, note)` (migration
  `20261129020000_guestbook_edit.sql`; author only, not the host; hints
  `not_found`, `guestbook_off`, `empty`, `note_too_long`), verified locally
  with SQL, on staging. Only the note — another picture is delete and add
  again. A pencil in `GuestbookViewer` opens the composer with `entryId`.
  **Entries are added and edited before, during and after the event**: no
  door ever asked for the event's state (checked with SQL on an ended event).
  **Not seen on a device.**
- **Close top left, write on the print** (2026-11-29, the user):
  `GuestbookViewer`'s ✕ and "2 / 7" stand at the top (`topInset`,
  `topSide`), edit / delete / report stay at the bottom. The composer has no
  separate text field any more: `Polaroid`'s `writable` makes the print's
  bottom edge a `TextInput` in Caveat ("Tap to write…"), a tap anywhere on
  the print focuses it, a note-only print focuses it once it has landed.
  **Not seen on a device** — the keyboard over the print in particular.
- **The viewer's delete (red, `Colors.destructive`) or report stands top
  right**, as on a photo; edit stays at the bottom (2026-11-29, the user).
- **A picker is opened only after the chooser's `Modal` is gone**
  (`GuestbookAddSheet`'s `onDismissed`, iOS): opened in the same tap, Apple's
  photo picker never appeared — "photo from the phone" did nothing
  (2026-11-29). Any system controller opened from a `Modal` needs the same.
- **Not built:** the live wall on the website. The web camera has the guest
  book since 2026-11-29 (see "The web camera"); the App Clip's is written,
  never compiled (see "The App Clip").

## The "Original" look (1.3.0, 2026-11-28)

The user: "drop chrome and add original". `film_look` has a fifth value
(migration `20261128040000_look_original.sql`, local only). 03 offers Golden,
Original, Faded, Mono (`OFFERED_LOOKS`); `LOOKS` and `LOOK_RECIPES` keep
Chrome because events created with it keep it. Original's recipe is neutral,
which is all a viewfinder needs; **the app's print skips the shader**
(`developPhoto`), so no grain, vignette or fringing. The web camera and the
clip run the neutral recipe through their shaders (a trace of lens fringing
remains); both generated copies are regenerated. **The website still lists
Chrome** (`web/src/site.ts`, guides, FAQ) — change it when 1.3.0 ships.

## Event settings (1.3.0, 2026-11-28)

- **One sheet for the host, `(modals)/event-settings`**, opened from the
  moment's menu ("Event settings" + Delete; "Rename" and "Change image" are
  gone, and with them the iOS-only `Alert.prompt`). Name (saved on blur),
  the end (1 hour earlier / later, 1 day later — each tap is saved), the
  reveal (pills before the start, text after it) and a row to the invitation
  designer, and the guest book's switch. The look is not there: it is baked
  into the JPEGs.
- **`set_event_end(event, ends_at)`** (migration
  `20261128020000_set_event_end.sql`): host only, while the event is not
  over; the new end must be in the future and at most `max_event_days()`
  ahead (hints `event_closed`, `past`, `too_far`). It drops a queued
  `ending_soon` reminder when the end moves beyond `reminder_lead()`.
  Verified locally with SQL. **Local only, never seen on a device.**
- **Steps instead of the wheels** (my call, flagged): 04's wheels in a sheet
  would be a second full screen; say so if a free date is wanted.
- Moments and the album re-read the event on focus, so they follow a change.
  **An open camera on another phone keeps its old countdown** until its next
  re-read. The web camera and the clip poll every 15 s.

## Automatic start, invite sheet, plan changes (1.3.0, 2026-11-28)

Decided with the user. Migrations `20261128050000_event_start.sql` and
`20261128060000_event_plan.sql`, edge function `upgrade-event`: verified
locally with SQL and HTTP, **on staging since 2026-11-28, not on production**.
The screens are **not seen on a device**; a real purchase never ran.

- **The invite is a native sheet, `invite-sheet`** (root route, formSheet,
  fit to contents): QR, the link, "Share link" (filled) and "Save QR". It
  replaces the full-screen 09 everywhere — `(host)/invite` is deleted, and so
  is "Your film is ready" (`FilmReadySheet`). Creating goes **05.1 → 10 with
  the sheet open** (`invite=1`); 10's QR button, the camera's invite tile and
  12's QR button open the same sheet. A Moments card in `setup` opens 10.
  This supersedes every "09" route mentioned above.
- **`events.starts_at`**: `set_event_start()` (host, `setup` only, null
  clears; hints `event_closed`, `past`, `after_end`), written by 05.1 right
  after the create from the draft's start, best effort. The cron job
  `start-due-events` (every minute) starts a due event exactly as the host's
  tap does (`open_event()`; the trigger deals the missions) — **without the
  "Start the Event asks first" alert**. Once live, `starts_at` is when it
  really started. `set_event_end()` refuses an end before the start
  (`before_start`); `invite_preview()` returns `starts_at`.
- **10** shows "Starts automatically in 2 h" with the date under it, its button
  reads "Start now", and while a start is planned it re-reads the event every
  15 s and follows it into the camera. **12** lists "Starts Sat, 28 Nov, 18:00".
  11's invitation still says "Until …" (not adapted), and so do the web camera
  and the clip.
- **Event settings is a list, `(host)/event-settings`** (the user, the same
  day, after a sheet of pills and steps: "just make a list where you then can
  go to a screen"; `(modals)/event-settings` and the sheet are gone), from
  10's settings button and the moment's menu. The name is typed there, the
  guest book is a switch, and every other row opens **the creation step that
  set it, in edit mode** (`lib/event-edit.ts`): the event goes into the
  onboarding draft with `draft.edit`, and 03, 04, 04.2 and 05.1 then save
  through the setters and go back instead of going on ("Save", no step dots).
  The list clears the draft on every return. Look, reveal and the automatic
  start are dimmed once the event runs. A full screen, not a sheet: a screen
  pushed from a native sheet opens inside it (my call).
- **10, redesigned (the same day, the user):** no "Your group" heading. A
  viewfinder frame (the landing's corner marks, `Group.finder`) holds the
  event's name beside a breathing light and **the people who joined as
  bubbles** (`components/ui/member-bubbles.tsx`, tokens `MemberBubbles`): the
  host in the middle of a honeycomb, everyone else on a random free cell of
  the innermost ring with room (dense, never clockwise; a seat never moves),
  sized so all rings fit the frame; a new one plops in on a bouncy spring.
  The field moves a little under the finger and pinches up to
  `MemberBubbles.maxZoom`, bubbles shrink towards the edge, and a tap shows a
  name for a moment. Alone, rings pulse out of the host's bubble and
  "Waiting for members" has three running dots. A "3/25 joined" badge stands
  at the frame's foot; "47 spots left" and the chips are gone
  (`member-chip.tsx` is unused now). Then the start line, the Missions row
  and the button.
- **The Missions screen explains itself once:** while missions are off, the
  header's switch and intro line are hidden and the empty state's text and
  "Switch on" are the only ones.
- **"Add photo missions" opens without a loading line** (2026-11-29, the
  user): 10 hands its event over (`handMissionsEvent` / `takeMissionsEvent`
  in `lib/missions.ts`) while missions are off, so the off screen and its
  mock draw on the first frame and the list is read behind them; the mock's
  width starts from the window. With missions on the screen still waits
  for the list. **Not seen on a device.**
- **Missions off shows a mock** (2026-11-29, the user):
  `components/ui/mission-phone.tsx` under the copy and "Switch on" — the top
  of an iPhone rising from the bottom edge like Landing's, the event's own
  name, look and roll in `CameraMock` over a dance floor, and one mission
  ("Next photo: the best dancer", `missions.mockMission`) popping out on a
  bouncy spring, wider than the phone and a little askew. Tokens
  `MissionPhone`; the icon tile is gone. **Not seen on a device.**
- **Eight changes of 2026-11-29 (the user), none seen on a device:**
  the notification screen’s headline is "Don’t miss *the reveal.*" and its
  banners stand **outside the phone**, at real size and wider than it
  (`NotificationBanners`, `PermissionPrimer`’s `overlay`, tokens
  `NotificationPop`); Event settings’ "Invitation image" row shows the
  picture as a small thumbnail; an empty guest book shows a **white wall with
  four sample prints taped to it** (`guestbook-wall.tsx`,
  `constants/sample-guestbook.ts`, tokens `GuestbookWall`); the roll
  counter is **red at 1 left** (`lastColor`; orange from 3 — the clip still
  only warms); "That was your last photo" is rebuilt with the event’s picture
  on top, a larger countdown under "Reveal in" (to `revealAt()`; a live
  reveal counts to the end) and "Back to your events" (`backToMoments`’s
  text in all five languages; tokens `RollEmpty`); after the end of a delayed
  film the album says so in a note above the photos (`album.endedWaiting`);
  **the book button left the album’s top bar** — the "Guest book" row is the
  way in; the sample album has a sample guest book (the guest book route
  with id `sample`: bundled entries, `GuestbookViewer`’s `readOnly`,
  `GuestbookTeaser`’s `sampleCount`).
- **A push to the host when a guest joins** (2026-11-28, the user: only
  outside the app). Migration `20261128070000_join_notifications.sql`: an
  outbox of its own, `join_notices`, written by a trigger on `event_members`
  (not hosts, demos or ended events). The first join goes out at once ("Anna
  joined Summer Trip"), further ones within `join_notice_window()` (5 min) as
  one "3 more people joined …". A third switch on 20 (`notify_joins`,
  default on); a tap opens 10 in `setup`, else the camera. Verified locally
  with SQL and a stand-in for Expo; **on staging, real delivery untested.**
- **A screen in front of each system permission dialog** (2026-11-29, the
  user, from a reference): `components/ui/permission-primer.tsx` — headline,
  one line, an iPhone with a mock, one button that raises the dialog.
  **Notifications** is the root route `notify` (`LockScreenMock`: the two
  pushes the server really sends, arriving on springs; host and guest get
  different copy), shown once per install by `claimPushExplainer()` — for the
  host between 05.1 and the invite sheet on 10, for a guest on 12. "Not now"
  leaves the dialog unused; that run asks nothing more, a later one may ask
  in context (`askForPushOnce()`). **Camera** is a state of 13 (`CameraMock`
  with the event's name, look and roll): the dialog no longer comes up by
  itself. The polaroid camera and 08's scanner still ask directly. **Not
  seen on a device.**
- **The app steps back behind a native sheet** (2026-11-29, the user, after
  ONCE): `SheetRecede` wraps the root Stack and, while `invite-sheet`,
  `language-sheet`, `name-sheet` or `time-sheet` is on top, scales the app
  to 0.93 with rounded corners and a dim (tokens `SheetRecede`). A new sheet
  route must be added to its list. **Not seen on a device** — that the
  system's sheet stays out of the transform in particular.
- **"Your shots" is merged into the album** (2026-11-29, the user;
  `(capture)/roll` is deleted — every mention of it above is history). The
  camera's tile opens `(library)/album/[id]` with `focus=mine`, which scrolls
  to the guest's first own photo; the countdown opens the same screen at the
  top. Both pass `from=camera`, and the album's "Camera" then goes back
  instead of opening a second camera. Marking an own photo for a mission
  moved with it: `hooks/use-shot-missions.ts`, a "Mission" capsule in the
  album's viewer before the reveal, a target badge on the tile. Frames still
  on the phone were already in the album (`loadMyShots`). `Shots` tokens
  and the `camera.yourPhotos…` strings are partly unused now. **Not seen on
  a device.**
- **The camera's top right is the missions, not the countdown** (2026-11-29,
  the user): a compact glass capsule (target and "1/3") opens the list; with
  no missions the corner is empty. The time left and the host's "develop
  now" are in the album's header, reached from the tile. This supersedes the
  countdown button of 2026-11-16 and "Missions 1/3 under the roll counter".
  **Not seen on a device.**
- **Five viewer and mission fixes (2026-11-29, the user), not seen on a
  device:** an own photo can be marked for a mission, or unmarked, while the
  event runs in *every* album state — `useShotMissions(id, waiting)`, and a
  "Mission" capsule in the developed branch too (a live reveal is "developed"
  while it runs). The queue's `mission` event carries the tag the server took
  (`tag`), emitted *before* the entry stops owing it, and both mission hooks
  lay it over their copy — the capsule no longer drops back to open between
  the queue and the re-read. `PhotoViewer` has `renderCorner` (top right):
  delete or report stand there, not beside save and share. It closes on a
  clock (`Viewer.closeMs`) instead of on the spring's finish callback, which
  kept the viewer over the grid; a photo pinched small
  (`pinchCloseScale`) or a zoomed one pulled down from its top edge closes
  too. The armed "Next photo: …" note sits higher (`armedOffset` 70).
- **One mission control in the viewer** (2026-11-29, the user): a photo
  marked for a mission shows only its caption, and the caption is the
  button (`PhotoViewer`'s `missionAction`, a chevron when it can change);
  the "Mission" button stands only while the photo has none. **Not seen on
  a device.**
- **Launch without a loading state** (2026-11-29, the user asked for an
  opening animation "if there is a cheaper trick, better"): the native
  splash (the logo on #101010) stays up while a returning user's Moments is
  read, its covers loaded and the first nine pictures fetched
  (`lib/moments-preload.ts`, at most `PRELOAD_BUDGET_MS` 2.5 s), then fades
  out in 450 ms (`SplashScreen.setOptions`, iOS). Moments takes the result
  on its first render (`takePreloadedMoments`, once, dropped after 30 s)
  and refreshes behind it as before. No drawn animation. **Not seen on a
  device.**
- **The flight is the whole viewfinder shrinking into the tile** (2026-11-29,
  the user, replacing the small square print mid-frame): `ShotFlight`
  animates its real size and position, not a scale.
- **The shot flies at once** (2026-11-29, the user: it was late and "doesn’t
  really move"): the flight used to carry `latestShotThumb()`, which is the
  *previous* photo until the new one is developed. It now carries the capture
  itself (`rawShotUri()`), starts when its picture is decoded, and the queue
  waits `Camera.flight.drainDelayMs` before developing takes the JS thread.
  Mono waits for the developed print (its capture is in colour). The view the
  flight measures must hug the tile (`tileBox`): stretched across the left
  third, the print landed at twice the tile's size. The tile
  shows the capture until the developed thumbnail replaces it. **Not seen on
  a device.**
- **A signed-in user changes their name on 20** (2026-11-29, the user): a
  tap on the profile card opens `name-sheet` (root route, formSheet).
  `changeDisplayName()` writes the account and then
  `set_my_display_name()` (migration `20261129000000_…`, verified locally
  with SQL, on staging), which rewrites the caller's own roster rows in every
  event — a name used to be fixed per event at joining. A guest's card is not
  editable (their name is asked on 11). **Not seen on a device**, the
  keyboard inside the fit-to-contents sheet in particular.
- **20's rows have icons** (`SettingsListRow`'s `icon`), and **the language
  is picked on a wheel in a native sheet, `language-sheet`** (root route,
  formSheet), each language with its flag (`LANGUAGE_FLAGS` in `i18n`); the
  system's action sheet is gone. **Not seen on a device.**
- **A plan change is `set_event_plan()`** (host; anything valid in `setup`,
  only upwards once live; hints `below_members`, `shrink`,
  `payment_required`, `demo`, …). A plan the event has not paid for costs
  **the difference**: `changeEventPlan()` in `lib/purchases.ts` asks
  `event_plan_quote()`, buys the tier's own product from free or
  `left_upgrade_5` / `_10` / `_15` (one, two, three tiers) from a paid one,
  and `upgrade-event` spends it. The ledger: `purchases.upgrade_steps`,
  `max_members` nullable, one *unlock* per event. **The three upgrade products
  do not exist in the stores yet**, and their prices in `UPGRADES`
  (`lib/tiers.ts`) are placeholders.
- A new root route needs the typed-routes file regenerated (`expo start`);
  the local `.expo/types/router.d.ts` was patched by hand.

## Photo privacy, creation animation, viewer close (2026-11-29)

The user, after ONCE. Typecheck and lint clean; **none of it seen on a device.**

- **Photo privacy: `events.photo_access`, `everyone` (default) or `host`**
  (migration `20261129030000_photo_access.sql`, verified locally with SQL as
  host and guest, on staging, **not on production**). Decided: the host
  changes it **at any time, both ways** (against my advice — opening up shows
  photos guests took while it was closed); a guest in a host-only event sees
  only their own photos and a note; it is set in Event settings only, not at
  creation. **Enforced inside `is_event_revealed()`**, which now reads "the
  *caller* may see everyone's photos" (the reveal has come and the event is
  open or the caller is the host) — so every policy that asks it follows.
  `event_gallery()` hands a guest only their own rows in a host-only event.
  `set_event_photo_access()` is the door; `setEventPhotoAccess()` /
  `photoAccessOf()` in `lib/events.ts`. Event settings has a switch "Guests
  see all photos" with a line under the list; the album shows a lock note for
  guest and host. The guest book is not part of it. **Not adapted:** the
  invitation, 12 and the guest intro do not say it; the web camera and the
  clip follow the server (own photos only) but show no note; the "developed"
  push still goes to guests.
- **05.1 while the event is made: `CreatingOverlay`** (tokens `Creating`).
  The choices go dark in place, a warm light rises from the bottom edge and
  breathes, "Creating your event…" stands in the middle; when the event and
  its settings are written the light swells once, "{name} is ready." stands
  for `readyHoldMs` with a success haptic, then 10 with the invite sheet as
  before. LEFT's own form of ONCE's sequence — no "film ready" sheet (deleted
  earlier at the user's wish). Shown from `settling` / `creating`, not while
  the store sheet is up; an error takes it away.
- **The viewer cuts the photo to its tile as it closes** (`crop`, `cropW`,
  `cropH` in `PhotoViewer`, a window around the page's image): the photo
  used to arrive on its tile uncropped and lie over its neighbours until the
  viewer left — the "short moment at full format" in the user's recording.
  It opens out of the same cut.

- **Later the same day (the user), not seen on a device:** the Missions
  screen while off has a centred title, no "Missions are off." line, and
  "Activate missions" pinned at the bottom over the mock's foot; the mock's
  note is slightly see-through (`MissionPhone.note.bg`). The notification
  screen's banners arrive at the mock display's size and then grow to
  `NotificationPop.width` (1.12) of the phone — at the stage's full width
  they were too big. **After creating, 10 opens the QR sheet first and asks
  about notifications when the sheet is put away** (`notifyAfterInvite` in
  `(host)/group.tsx`; the notification screen came first before).

- **The creation animation, second pass (the user: "something should fly
  through the screen", and a film flicker):** while the server works, three
  prints of the event's picture are thrown across the screen on arcs
  (`Creating.prints`), and `Film` lays an old projector over everything —
  Skia `FractalNoise` grain reseeded every `frameMs`, jumping scratches, a
  dipping light (`Creating.film`). The words stay at least `minWorkingMs`
  (2.2 s) so a print gets across. Reduced motion: neither. **Not seen on a
  device — the grain's strength and the noise's colour matrix are guesses.**

- **Third pass, the same day (the user), not seen on a device:** switching
  missions on stays on the off screen ("Switching on…") until the list is
  read, so it stands there at once (`missionsOn` also asks the server's
  value); the Missions title is centred in both states with the switch
  beside it, and its cards use Event settings' card numbers
  (`MissionsEditor.card`, `row`). The creation overlay has more grain, **no
  scratches** (removed — "strings that move from left to right") and the
  logo top right. Event settings' privacy row says under its label what on
  and off mean; a label beside the thumbnail is centred. **20 has a
  "Testing" group in dev builds only** (`__DEV__`): the notification screen
  (`notify` with `test=1`, which asks nothing) and `camera-primer`, a root
  route showing the camera's permission screen on its own.

- **The creation animation, third version (the user: the light, the flying
  prints and the grain were "cheap", "static", "all over the screen" — all
  deleted, do not bring them back):** one print with the event's picture
  rises to the middle of the dark page, develops out of grey and sways while
  the server works; when the event exists it turns over to **the invite's QR
  code** and drops away downwards, and 10 opens with the invite sheet
  (`CreatingOverlay`, tokens `Creating`; the logo top right stays). What the
  earlier bullets say about a rising light, `Creating.prints` and `Film` is
  history. 20's "Testing" group and the `camera-primer` route are removed
  again; the privacy row's lines no longer start with "On:" / "Off:". The
  camera permission mock takes three photos by itself (`CameraMock`'s
  `clicks`); the notification banners are 70% opaque and slimmer. **Not seen
  on a device.**

- **No flip any more** (the user: a QR code that is gone before anyone could
  scan it makes no sense): the print develops while turning slightly in
  space with a light sweeping across it and "Creating your event" with
  running dots under it; once the event exists it settles (straight, still,
  a small lift on a spring, `Creating.settle`) and slides down as the invite
  sheet comes up with the QR code. The QR code appears only in the sheet.
- **Every "camera is off" state is the allow-camera screen**
  (`components/ui/camera-permission.tsx`, the user): 13, the polaroid camera
  and 08's scanner. Never asked: its button raises the dialog. Refused: the
  same screen says the camera is off and the button opens Settings. The
  polaroid camera no longer raises the system dialog by itself.
- **20 has a "Help & feedback" card** (the user): "Rate LEFT" with five
  stars (iOS only) and "Contact support" (moved out of Account). A tap fills
  the stars and opens the App Store's review page
  (`APP_STORE_REVIEW_URL`, `constants/store.ts`, id from `web/src/site.ts`).
  **Apple lets no app submit a rating itself** — the stars only lead there;
  the review is given in the App Store. Not seen on a device.

- **Apple's rating sheet after the reveal** (`lib/review.ts`, the user):
  when someone closes the viewer of a developed album after opening at least
  three of its photos, `expo-store-review` asks for a rating — five stars in
  the app, sent to the App Store without leaving. Once per phone in 120
  days, never after the stars in Settings were used, never in a demo; Apple
  adds its own limits and may not show it. No own "do you like LEFT?" screen
  in front of it (App Store guideline 5.6.1). **`expo-store-review` is
  native: needs a new build**; an older build never asks. In development and
  TestFlight the sheet always shows and sends nothing.

## Languages (1.3.0, 2026-11-28)

- **English, German, French, Spanish, Italian — the app only.** The web
  camera, the App Clip, push copy, the server's mission library and the legal
  texts are English. Translated by Claude, **read by no native speaker**.
- **`mobile/src/i18n/`**: `en/<namespace>.ts` is the source; the other four
  are typed against it (`Translation<typeof source>`), so a missing key does
  not compile. `t('camera.openAlbum', { count })`: `{name}` placeholders,
  `{ one, other }` plurals chosen by `count`. Headlines mark their italic
  run with `*asterisks*` and are drawn with `em()` (`components/ui/rich.tsx`).
- **Every new user-visible string goes through `t()`, in all five files.**
  Whole sentences, never glued fragments.
- **Never call `t()` at module scope.** Changing the language remounts the
  root Stack (keyed on `useLanguage()` in the root layout) so that plain
  `t()` calls suffice; a constant built at import time would keep the old
  language. Constants store keys (`labelKey`) instead.
  `constants/looks.ts` types its `blurbKey` as a literal union because the
  file is copied to the website and the clip and must not import `@/i18n`.
- **The language follows the phone** (read through `Intl`, no native module)
  unless picked on 20 ("App language", kept in AsyncStorage). Dates and
  numbers use `locale()`, never `undefined` or `'en-US'`; cached
  formatters in `lib/event-end.ts` are keyed by it.
- Informal address (du / tu / tú / tu), standard German with ß, European
  Spanish. Look names and "LEFT" are not translated. Dev-only messages stay
  English.
- **Reviewed 2026-11-29** (one pass per language, by Claude, still no native
  speaker): terms made consistent, grammar fixed. A release build shows
  `errors.generic` / `errors.offline` instead of a raw server message
  (`messageFor()`); development still shows the raw one. **The iOS permission
  dialogs are localized** (`mobile/locales/*.json`, `locales` in app.json,
  `CFBundleAllowMixedLocalizations`) — they follow the phone's language, not
  the in-app pick. Needs a new native build.
- **Not seen on a device:** whether the user stays on Settings after
  switching, and whether longer words fit (German "Hinzufügen", French
  "Appareil photo", 09's two buttons, 10's Missions row).

## The invitation card maker (2026-11-30)

- **`leftmoment.com/card/`** (the user, after revel.cam's free tools: one
  tool, the one the videos advertise): a small design tool that puts an
  event's QR code on a printable card. `web/src/pages/card.astro`,
  `web/src/card/` (`render.ts` draws on a canvas — preview and print file are
  one drawing; `pdf.ts` writes the PDF by hand; `app.ts` is the form).
  English only, linked from the footer, in the sitemap.
- **Three kinds of code, LEFT first:** a LEFT invite link (default; checked
  against the server with `invite_preview` after an anonymous sign-in, so a
  typo is caught before the printer — a code that is not found only warns,
  because the call also fails offline), any link (the QR is drawn), or the
  visitor's own QR picture. Without one the card shows the demo's code tagged
  "SAMPLE" and the downloads are off. **The card carries no LEFT branding** (the user, the
  same day, removing a "made with LEFT" foot): the code is the advertisement.
- **Choices:** four wordings (wedding, birthday, party, trip), two layouts
  (since the rebuild four, see below), five papers, three letterings, 5×7 in / A6 / A5 at
  300 dpi as PDF or PNG. A photo or QR picture never leaves the browser.
  The form is remembered in localStorage (`left:card`).
- **Rebuilt the same day as an editor** (the user: the numbered form "looks
  a little bit like AI created it"; modelled on how Canva and similar tools
  are laid out — do not go back to the stacked form): one window with a bar
  (print size, Download with a PDF / PNG menu), a rail of tools (Templates,
  Text, QR code, Photo, Style), the open tool's panel, and the card on a
  dotted workspace. **Templates are live thumbnails** drawn by the same
  renderer with the visitor's own words and code (`TEMPLATES` in
  `render.ts`, eight). Two more layouts: `full` (the photo is the whole
  card) and `editorial` (large type from the left, code at the foot). A part
  of the card lights up under the pointer and a click opens its tool
  (`drawCard` returns the parts' rectangles). Without a code of the
  visitor's own, Download leads to the QR tool instead of being greyed out.
  On a phone: bar, card and tool tabs stay in view, the tool scrolls under.
  Seen in a desktop browser and a phone-sized window; **never on a phone.**
- **`/card/?code=ABCD2345` fills the invite.** The app's invite sheet has a
  quiet link under its two buttons, "Print an invitation card"
  (`cardMakerUrl()` in `lib/invite.ts`, `host.printCard`, tokens
  `InviteSheet.print`), which opens it in the browser — only `/j/` is a
  universal link. Shown to any member, like the sheet. JS only. **Not seen on
  a device, and dead until the website with `/card/` is deployed.**
- Walked in a desktop browser against staging (link found / not found /
  invalid, both layouts, the PDF's structure and the PNG's size checked).
  **Never printed, never on a phone, the QR never scanned from paper.**

## The website's languages (2026-11-29)

- **leftmoment.com speaks the app's five languages** (the user): English at
  the root, `/de/`, `/fr/`, `/es/`, `/it/`. **Only the core pages**: home,
  weddings, missions, pricing (`TRANSLATED` in `web/src/i18n/index.ts`). The
  guides, comparisons, blog, legal texts and the web camera (`/j/`) stay
  English — their keywords need research per language, not a translation.
- `web/src/i18n/en.ts` is the source (it reads the home and pricing FAQ,
  tier notes and look lines from `site.ts`); `de`/`fr`/`es`/`it` are typed
  against it. Components read the language from the URL (`langOf`). The
  page bodies live in `web/src/views/`; `src/pages/{lang}/*.astro` are
  three-line wrappers. Translated pages carry `hreflang` (x-default English);
  the header has a language picker (globe and code, `.lang`) and the footer
  a switcher. No automatic redirect.
- **Not translated on purpose:** the phone mockups' in-app text
  (`Phone.astro`), the testimonials (real people's own words). Prices stay
  US dollars, written the language's way ("14,99 $").
- Translated by Claude, **read by no native speaker**; wedding pages address
  the couple in the plural (ihr / vous / vosotros / voi), the rest is informal.

## Analytics and legal texts

- **`lib/analytics.ts`: PostHog (EU), JavaScript only, off without
  `EXPO_PUBLIC_POSTHOG_KEY`** — the SDK is not even loaded. Four events
  (`event_created`, `event_joined`, `photo_taken`, `reveal_seen`), fired from
  `lib/`, plus uncaught JS errors. No `identify()`, no names, titles or codes
  in properties. Native crashes are not covered. `mobile/docs/analytics.md`.
- **`constants/legal.ts` is the one source for the app and the website**
  (`web/src/components/LegalDocument.astro` imports it), so it must import
  nothing. **No lawyer has reviewed it.** `LEGAL_DRAFT` (a notice above the
  text, web pages `noindex`) is off since 2026-11-16 — the user's decision for
  a worldwide release, knowing the gaps (no EU representative under GDPR
  Art. 27). Never present it as reviewed; `REVIEW:` comments mark what a
  lawyer should look at.

## Security review (2026-11-16)

Migration `20261116010000_security_hardening.sql`. What it changed, and what
must stay that way:

- **Clients never delete an `event_members` row** — it holds `shots_taken`,
  and delete + `join_event()` was a fresh roll. There is no leave / remove-guest
  feature; if one is built it is an RPC that keeps the count (a flag, not a
  delete).
- **Clients never write a `photos` row.** `claim_shot()` inserts,
  `mark_photo_uploaded(photo, width, height)` attaches the upload — it derives
  both paths from the row and checks the two files exist. `storage_path` used
  to be client-written, and account deletion (service role) and moderation
  deleted whatever it named. **Never delete files by a path read from a row
  with elevated rights**: list the bucket by event prefix
  (`event_storage_paths()`), as `delete-account` and the purge do.
- **The bucket's insert *and* update policies pin the whole path, and only
  while the row is `pending`.** The update policy's `WITH CHECK` is what a
  storage "move" is checked against. Once attached, a print cannot be
  replaced; a queue retry that meets the refusal asks `mark_photo_uploaded()`
  (a no-op on an attached row) and drops the entry (`upload()` in
  `lib/upload-queue.ts`).
- **In a policy on `storage.objects`, write `objects.name`.** Inside a
  subquery over `events` a bare `name` is the *event's* name: the baseline's
  delete policy did that, so host moderation removed no file and a host who
  renamed their event to `{its id}/x` could delete every file they could see.
- **Files whose event is gone are swept by the daily purge**
  (`orphaned_storage_paths()`), so `delete-account` may stay best-effort on
  files.
- **Invite codes are 8 characters from a CSPRNG** (old 6-character codes keep
  working). Still open: `join_event()` has no attempt limit — the CAPTCHA /
  rate-limit item covers it.
- **The purchase ledger is keyed by the store's transaction id by every
  writer** (`ledgerIdOf()`); the client's id (RevenueCat's) only finds the
  purchase. Storing the client's id recorded each purchase twice.
- **`linkIdentity()` links with the native ID token** and only reports success
  for a user who is no longer anonymous and kept their id. The bare
  `auth.linkIdentity({ provider })` is a browser flow and does nothing in RN.
  Needs "manual linking" on in the hosted project.
- **Known and left open:** a guest gets a fresh roll with every new anonymous
  identity (bounded by `max_members`; needs the CAPTCHA item); sandbox
  purchases unlock events (App Review buys in sandbox); realtime DELETE events
  carry primary keys to any subscriber; a purchase could be restored to a new
  account after its buyer's account was deleted.

## Guests have no account

**A guest never signs up.** Link or QR → a name on 11 → in, via Supabase
**anonymous sign-in** (`signInAnonymously()` in `lib/auth.ts`): a real
`auth.users` row with the `authenticated` role, so every policy must be safe for
anonymous users. The session persists; `signInAnonymously()` is idempotent.

**The sign-in prompt comes after the reveal, not before.** `linkIdentity()`
attaches Google or Apple to the *same* user id. It lives in `(auth)/keep` with
`keep-your-film.tsx` as the library fallback; both share one dismissal per user
(`lib/prompt-dismissal.ts`). The album routes to `(auth)/keep` when a guest
leaves it after the reveal.

**A provider that already has an account cannot be linked** (2026-11-28, the
user hit it: signed in on the app, joined through the App Clip, the app adopted
the clip's guest, linking Apple said "already in use"). `linkIdentity()` throws
`IdentityInUseError`; the three link screens then ask "sign in to it instead?"
(`lib/account-switch.ts`) and sign in with the same token
(`signInToExistingAccount()`, the sheet again if refused). The guest's moments
stay with the guest — moving them is a server change not built. **Not run on a
device.**

**A guest cannot host.** `create_event()` reads `auth.users.is_anonymous` and
refuses with `hint = 'anonymous'`; the library's plus routes an anonymous session
to `(auth)/create`. **Since 2026-11-29 (the user) `(auth)/create` looks exactly
like 01 Landing** — both draw `components/ui/landing-view.tsx`; the gate adds a
close button and *links* the provider instead of signing in.

**Guests change their name on 20 too** (2026-11-29, the user): the profile
card opens `name-sheet` for anyone; `set_my_display_name()` already accepted
anonymous callers. **Guests never see a host screen:** the `(host)` layout
replaces a non-host onto the moment's own destination (`useHostOnly`), on top
of the server's refusals (RLS on `events`, every `set_event_*`, the cover's
storage policies). None of it seen on a device. `INSERT` on `public.events` is revoked — `create_event()` is
the only door.

## The ambient glow

A large soft light that **travels and dims through onboarding**.

- Positions live in `GlowPreset` in `constants/theme.ts`, as screen fractions.
- Rendered **once** by `(onboarding)/_layout.tsx` behind the Stack; a screen
  claims its position with `useGlow('event')` on focus.
- It only shows because onboarding screens use `<Screen transparent>`, the Stack
  sets a transparent `contentStyle`, and `Colors.bg` is painted once on the layout
  root. **Breaking any of those three hides the glow.**
- `(library)` and `(host)` get theirs from their layout. A viewfinder never has one.

## The photo backdrop

**Since 2026-11-30 Landing is a demo phone** (the user, after another app's sign-up screen: "sell the idea on the sign in screen"; it supersedes the part-phone described next, and brings back a loop the user had thrown out on 2026-11-28 — asked for again, do not remove it): `components/ui/landing-demo.tsx`, tokens `LandingDemo`. Under the website's chapter bar (**Scan · Shoot · Develop**, a line filling under the running one) an iPhone loops three scenes, cross-fading: **scan** — a printed invitation with the QR code (`InvitationCard`; it encodes `/j/TRYLEFT`, the real demo) stands on the page first, the phone comes in from the bottom right and is **see-through**: its display shows the card behind it, where it lies (the picture inside is moved and turned against the phone's own transform), through 08's scanner (dim, brackets, check); **shoot** — 13's layout with glass header, zoom stops and `ShutterButton` (its `pulse` prop plays a press) taking two photos; **develop** — `DevelopingHero` (it takes `image` now), own photos sharp and the others `HiddenPhotoTile` smudges, the page scrolling up, a 3-second countdown, then `AlbumHero` and the photos clearing one after another. The code is read while the phone is still settling over the card (`scan.foundAt`; the user: the check lagged), fifteen prints make five rows so the grid runs past the screen's edge, and after the reveal the page drifts on slowly. The developed album then stands for 8 s (`restMs`) before the loop starts over, and **a finger can scroll it** during that time (a pan on the phone, 1:1, momentum, **no rubber band** — the user: it must stop dead at both ends, the page behind never shows; a touch holds the loop, which goes on `afterTouchMs` after the release), and **a tapped photo comes forward** from its tile on a spring over a dim (`TileZoom`; any tap or a scroll sends it back) — the only things in the demo that take touches. **An open photo owns the touch** (the user, same day: the album scrolled behind it): a drag moves only the photo (`pull`) and letting go sends it back; the album never moves under it. At rest on its tile the zoom view has the tile's own corner radius and name, both animated, so it lands in one step. For smoothness both album headers are mounted from the start (the developed one fades in on top), the camera's three pictures stay decoded, and the bar's line is a `scaleX`, not a width. The scenes are built from the app's own components (the user: "exactly as in the app") and copy those screens' styles — a change to 08's scanner, 13 or the album's layout must be repeated there. The photos are the website's wedding "Lena & Tom" (`constants/demo-wedding.ts`, `assets/images/demo-wedding/`, about 1.6 MB, already graded golden, with precomputed blurhashes). **A version that also walked through creating an event (05.1, the creation animation, the invite sheet) was cut the same day** (the user: "less complicated", "sell the idea better") — do not bring it back. **Landing has no headline, no subcopy and no logo any more** (`landing.headline` / `subcopy` are deleted in all five languages; the header holds only the gate's close button); `landing-phone.tsx`, its tokens and the viewfinder marks are deleted. The loop advances only while the screen is focused; reduced motion shows the developed album, still. `(auth)/create` shows the same. Not in the mock: the shot flying into the tile, missions, the guest book row. **The first version was seen in Expo by the user ("looks alright"); this one is not seen** — the see-through alignment in particular.

**Since 1.3.0 (2026-11-28) Landing no longer uses it:** 01 stands on the dark
page with `AmbientGlow`, and **only part of an iPhone** shows
(`components/ui/landing-phone.tsx`, tokens `LandingPhone`; the user, the same
day, replacing a tilted phone that looped camera → developing → reveal — do
not bring the loop back): the phone rises from below on a spring when the
screen opens, 70% of the screen wide, and runs on behind the copy, where a
gradient takes it into the page. In it the real `CameraMock`, "24 left", over
a snowy mountain photo (`assets/images/landing/`, Unsplash, credited there) in
the Original look. Around it a viewfinder's marks in grey: four corner
brackets and two crosses, fading in after the phone. It does nothing after
that. Reduced motion: it fades in where it stands. No start-up logo animation.
**Not seen on a device.** **The three auth screens are on the plain dark page too** (the user, same
day): nothing uses `BackgroundSlideshow` any more. The component and its
photos are kept; what follows describes it.

Landing (01, until 1.3.0) and the three auth screens sit on
`components/ui/background-slideshow.tsx` (2026-11-16, replacing the looping
video and its 8 MB file — the user's call: "fancy, but not a video"). Four
photos since 2026-11-21 (`assets/images/backdrop/`, 9:16: two wedding pictures,
the road trip, the dinner; no party pictures — the user) each
travel slowly — zoom plus a slight drift, alternating direction — and the next
dissolves in over the one before, which stays opaque underneath so the fade
never dips to black. Timings and travel are `Backdrop` in `theme.ts`; the
screens keep their `VideoOverlay` opacity and gradient. Reduced motion:
cross-fade only. It advances only while its screen is focused. **Not seen on a
device.**

## Open gaps

The launch list lives in `docs/MILESTONES.md`. Things that bite during development:

- **"Edge Function returned a non-2xx status code" on creating an event,
  locally, usually means the edge runtime container is down** (seen
  2026-11-15: `supabase_edge_runtime_LEFT` had exited while the rest of the
  stack ran, so `create-event` answered 503). `docker start
  supabase_edge_runtime_LEFT`, or restart the stack.
- **Anonymous sign-ins must be enabled in the Supabase dashboard**, or every guest
  join fails quietly ("Joining isn't available right now"). Set the rate limit
  while there. **Do not turn on CAPTCHA yet:** the app sends no captcha token,
  so with it on no guest could join.
- **A new or renamed edge function is not served locally until the stack
  restarts** (`npm run db:stop && npm run db:start`): the edge runtime gets its
  function list at start, and answers "Function not found" until then.
- **Push and retention need two Vault secrets** (`project_url`,
  `service_role_key`) — locally (README) and on the hosted project
  (`docs/LAUNCH.md`).
- **Reports notify nobody and there is no user blocking** — the operator has
  to run the daily query (`docs/LAUNCH.md` §11).
- **`pg_cron` must be enabled on the hosted project** or events never end on their own.
- **leftmoment.com is not bought yet, so invite links are dead** outside the dev scheme.
- **`@react-native-google-signin` cannot be imported in Expo Go** — it is behind a
  lazy `require()` inside `signInWithGoogle`. Keep it that way.
- **Apple gives a name exactly once.** Landing routes to `(auth)/name` when
  `resolveDisplayName()` is empty; the name must be written before `createEvent()`.
- **Onboarding draft state** is a Context mounted in the root layout; the
  `reset()` after a successful create is load-bearing.
- **A hand-inserted `auth.users` row needs `''` in its token columns**
  (`confirmation_token`, `recovery_token`, `email_change_token_new`,
  `email_change`), or GoTrue answers "Database error querying schema" on
  password sign-in. `seed.sql` does this; the seed host can sign in.
- **A local stack from before M1 has the old schema** — run `npm run db:reset`
  at the root once (it wipes local data).
- The store products `left_small`, `left_medium`, `left_large` and `left_unlimited` do not
  exist yet (`mobile/docs/payments.md`).
- `react-native-vision-camera-skia` is unused but still installed: removing it
  changes the native iOS build, which cannot be built here. `expo-linking` and
  `expo-symbols` are peers of `expo-router` and stay; `expo-device` is read by
  PostHog for the device model.

## Constraints

- **Dark-only. Portrait-locked.**
- **Expo Go covers navigation only.** Camera, Skia, media library, Google/Apple sign-in,
  purchases, notifications, 09's "Save QR" and 08's QR scanner need a dev build
  (`mobile/docs/social-sign-in.md`).
- **`.env` is optional, but data screens look broken without it.** Copy
  `mobile/.env.example` to `.env`. **On a device use the machine's LAN IP, not
  127.0.0.1.**

## Environments (2026-11-24)

**Production (`ervrxomceqactmrqmkeq`) holds real users only.** Test against
the local stack or **LEFT staging** (`nxnrqqwstiydznkriidk`). `npm run
use:local|use:staging|use:prod` rewrites the Supabase pair in `mobile/.env`
and `web/.env`; migrations go local → `db:push:staging` → `db:push:prod`
(typed confirm). EAS `development`/`preview`/`staging` profiles use staging,
`production` uses prod. Never seed or create test events in production.
Details: `docs/ENVIRONMENTS.md`.

## Three failures that look like code bugs

**"Network request failed" means the LAN IP moved.** `npm run db:status`, put the
WLAN IP (not `vEthernet (WSL)`) into `mobile/.env`, then `npx expo start --clear`
— `EXPO_PUBLIC_*` are baked in at bundle time, so skipping `--clear` makes the fix
look like it failed.

**Supabase errors are usually not `Error` objects.** `error` is a plain object,
so `String(e)` gives `"[object Object]"`. Always go through `messageFor()`
(`lib/auth-errors.ts`).

**`babel.config.js` is load-bearing.** `react-native-worklets/plugin` must be
listed, **last**, and it is not `react-native-reanimated/plugin`. Without it the
bundle is clean and the app white-screens at runtime — invisible to typecheck and
lint. Check this first after animation work.

## Walking the app without a provider

- **"Skip sign-in (dev)" on Landing** signs in anonymously *for real* — it reaches
  the library and the guest half, and cannot create an event.
- **`supabase/seed.sql`** (`npm run db:reset`) seeds an event with a host
  (`devhost@left.local` / `devpassword`) and two guests. Invite code **`DEV123`**.

## Before calling anything done

```bash
cd mobile
npm run typecheck    # tsc --noEmit
npm run lint         # expo lint
```

Both must be clean. Then run it and look at the screen on a device — a passing
typecheck is not evidence that a screen looks right.
