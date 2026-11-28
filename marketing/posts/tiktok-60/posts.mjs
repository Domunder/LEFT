/**
 * The 90 TikTok posts of marketing/plans/tiktok-60.md, all for brides: 45 per account, one a day.
 * Read by web/scripts/hooks.mjs (Phase A: face clips and frames) and later by the slideshow and
 * video renderers (Phase B).
 *
 * **Each face lives on one account** (the user, 2026-11-28): brideonfilm shows Mara and Liv
 * (alternating), afterdark only Juno. A viewer who sees both accounts never meets the same
 * woman twice, and the 30 days test one recurring face against two.
 *
 * Every hook is advice or POV, never "I did this" (marketing/CLAUDE.md rule 1), and no hook is
 * used twice across both accounts; every post is AI-labelled when posted (rule 4).
 *
 * CLIPS — the 52 face clips, 5 s each, made by MiniMax-H3-Lite. `id` is the folder in
 * `Personas - marketing/tiktok-60/clips/` (clean.mp4, frame-1..3.jpg); `was` the folder name
 * of the first plan; `test` the clip of 2026-11-21 it was copied from, else scene + act were
 * its prompt.
 *
 * POSTS fields:
 *   id        b01..b45 (brideonfilm), a01..a45 (afterdark) = the posting day
 *   format    'slides' (6 slides) or 'video' (the face clip → your app recordings)
 *   persona   mara | liv (brideonfilm), juno (afterdark)
 *   clip      the CLIPS id; frame: which still is slide 1 (1..3). A clip comes back on the
 *             same account only with another frame, 17 or 35 days later.
 *   hook      the text on the face (slide 1 / first 4 s)
 *   slides    the text of beats 2–6: object (QR), magic, constraint, wait, payoff
 *   caption   above the account's hashtags
 *   sound     what to pick in the TikTok app when posting (chart songs never go into the file)
 */

const SOUNDS = ['Young And Beautiful – Lana Del Rey', "I've Seen It – Olivia Dean", 'Ordinary – Alex Warren'];

// Beats 2–6, rotated so neighbouring posts read differently.
const SLIDES = [
  ['put a little QR code on every table 👀', 'guests scan it and their phone turns into a disposable camera 🤯', '24 shots each. like a real disposable 📸', 'nobody can see the photos until the next morning 🔒', 'then the whole film develops at once 😭💕'],
  ['a tiny card on every napkin: "scan this" 👀', 'no sign-up. it just opens a camera 📸', 'every guest gets the same roll. 16 shots, then it\'s done', 'the album stays locked all night 🔒', 'the next morning: hundreds of photos you never knew happened 😭'],
  ['a QR code on every chair at the ceremony 👀', 'one scan and the lock screen shows a disposable camera 🤯', '"17 left" — so everyone chooses their moments carefully', 'the photos stay hidden until the party is over 🔒', 'every guest\'s view of the day, in one album 💕'],
  ['a sign at the entrance: "take 24 photos each" 👀', 'guests scan it on the way in 📸', 'every photo gets a film look. warm, cool, faded or black & white', 'nobody sees a single photo during the wedding 🔒', 'the morning after it all develops. the moments you missed 😭'],
  ['a QR code next to every place card 👀', 'scan it and there\'s a film camera on your phone 🤯', '10 shots each. no deleting, no retakes 📸', 'the film develops when the party ends 🔒', 'then everyone gets the whole album. grandma\'s shots too 😭'],
];

const CRY = 'her eyes are red and wet, a tear runs down her cheek';

// ---------- the clips ----------
export const CLIPS = [];
const count = { mara: 0, juno: 0, liv: 0 };
const clip = (was, persona, fields) => CLIPS.push({ id: `${persona}-${String(++count[persona]).padStart(2, '0')}`, was, persona, ...fields });

// Made for this plan (2026-11-28): [was, persona, scene, act, hook, caption]
for (const [was, persona, scene, act, hook, caption] of [
  ['b01', 'mara', 'She sits in an airplane window seat the day after her wedding, grey knit sweater, headphones around her neck, messy low bun', `${CRY}, she presses her ring hand to her temple and smiles through it`, 'Brides, please do this at your wedding 😭', 'save this for your wedding 🤍'],
  ['b02', 'juno', 'She sits in the back seat of a car after the ceremony in her wedding dress, pink sunset through the window', `${CRY}, she laughs softly and wipes it with her ring hand`, 'the wedding idea that made everyone cry 😭', 'the idea nobody tells you about 🤍'],
  ['b03', 'liv', 'She sits on the edge of a hotel bed the morning after her wedding, white hotel robe, the dress over a chair behind her, phone in her other hand', 'she looks down at her phone, stops, her eyes widen, she covers her mouth and starts crying and laughing at once', 'POV: the album opens the morning after your wedding 😭', 'the morning after hits different 🤍'],
  ['b04', 'mara', 'She sits in a car passenger seat, white hoodie, no makeup, hair tied up messily, seatbelt on, afternoon light', `${CRY}, she covers her mouth with her hand and nods slowly`, 'everyone says "no phones at weddings"… do the opposite 🥹', 'phones yes. scrolling no 🤍'],
  ['b05', 'juno', 'She stands in the bridal suite in a silk robe, hair half done in rollers, morning light, a messy room behind her', 'she looks at the camera, her chin trembles, she fans her eyes with her hand and laughs', 'brides-to-be, you need this before your big day 😭', 'send this to your maid of honour 🤍'],
  ['b06', 'liv', 'She sits on a couch at home under a blanket, oversized sweater, a coffee mug in her hand, the day after the wedding', `${CRY}, she shakes her head in disbelief and smiles`, 'POV: your guests caught every moment you missed 💕', 'every guest\'s view of the day 🤍'],
  ['b07', 'mara', 'She sits at an airport gate the day after her wedding, travel clothes, cap, suitcase behind her, airport windows', 'she looks at her phone, gasps quietly, her eyes fill with tears, she presses her lips together', 'instead of hiring a second photographer… do this 📸', 'the cheapest wedding upgrade 🤍'],
  ['b08', 'juno', 'She sits in a train window seat, beige trench coat, hair down, landscape passing outside', `${CRY}, she puts her hand on her chest and breathes out`, 'wedding idea: a disposable camera for every guest. on their phone 📸', 'save this for later 🤍'],
  ['b09', 'liv', 'She stands on a hotel balcony on her honeymoon, linen shirt, sea behind her, bright morning sun', 'she laughs at her phone, then gets emotional, she wipes under her eyes with one finger', 'POV: you see your wedding through 120 pairs of eyes', 'everyone\'s photos, one album 🤍'],
  ['b10', 'mara', 'She sits in the back of a car after the reception in her wedding dress, veil crooked, night street lights through the window', `${CRY}, she laughs and leans her head back against the seat`, 'POV: nobody can see the photos until the next morning 🔒', 'the wait is the best part 🤍'],
  ['b11', 'juno', 'She sits in the make-up chair on her wedding morning, half her make-up done, a cape over her shoulders, mirror lights behind her', 'she looks into the camera, her eyes go glassy, the make-up artist\'s hand dabs a tissue under her eye, she laughs', 'brides, don\'t skip this one 😭', 'the detail guests talk about 🤍'],
  ['b12', 'liv', 'She sits on the floor of the hotel room the morning after, sweatshirt, the bouquet next to her, room service tray', `${CRY}, she covers her face with both hands then peeks out laughing`, 'the wedding idea you\'ll thank yourself for 😭', 'save this for your wedding 🤍'],
  ['b13', 'mara', 'She sits in the driver\'s seat of a parked car, sunglasses pushed up in her hair, denim jacket, the day after the wedding', `${CRY}, she bites her lip and nods`, 'POV: grandma took the best photo of the night 😭', 'every guest gets a roll. even grandma 🤍'],
  ['b14', 'juno', 'She stands in the venue garden in her wedding dress at golden hour, guests blurred far behind her', 'she looks at the camera, her eyes fill up, she laughs and fans her face', 'everyone told you "no phones"… try this instead 🥹', 'the middle ground 🤍'],
  ['b15', 'liv', 'She sits in bed the morning after the wedding, messy hair, white t-shirt, the curtains half open', 'she looks at her phone, freezes, says a silent "oh my god", tears come and she laughs', 'POV: 300 photos from your wedding you\'ve never seen 😭', 'developed the morning after 🤍'],
  ['b16', 'mara', 'She sits on the steps outside the venue at night in her wedding dress, heels in her hand, veil off', `${CRY}, she smiles tiredly and wipes her cheek with the back of her hand`, 'brides, put a QR code on every table 👀', 'the easiest wedding idea 🤍'],
  ['b17', 'juno', 'She sits in a cafe the day after her wedding, cream cardigan, a croissant and a coffee in front of her', `${CRY}, she looks away from the camera, then back, and laughs`, 'POV: your guests had a secret job at your wedding 📸', 'every guest gets a few shots 🤍'],
  ['b18', 'liv', 'She sits in the back seat of a car in her wedding dress, a bridesmaid\'s arm visible next to her, daylight', 'she looks at the camera, her eyes fill with tears, she squeezes her lips and nods', 'the most underrated wedding idea 😭', 'no extra photographer needed 🤍'],
  ['b19', 'mara', 'She lies on a hotel bed the morning after, hair spread on the pillow, holding the phone above her face', 'she scrolls, stops, her eyes widen, a tear rolls to the side, she laughs', 'POV: the photos develop while you sleep 🔒', 'worth the wait 🤍'],
  ['b20', 'juno', 'She sits in an airplane seat the day after her wedding, a blanket over her shoulders, window light', `${CRY}, she rests her cheek on her ring hand and smiles`, 'brides, please do this. you\'ll cry too 😭', 'save this for your wedding 🤍'],
  ['b21', 'liv', 'She stands in her kitchen the morning after the wedding, robe, hair clipped up, coffee machine behind her', 'she looks at her phone, gasps, puts the phone to her chest and tears up', 'POV: 24 shots each. for the whole wedding 📸', 'choose your moments 🤍'],
  ['b22', 'mara', 'She sits in the back of a car after the ceremony in her wedding dress, bouquet in her lap, sunset', `${CRY}, she looks out the window then back at the camera and laughs`, 'the wedding detail nobody expects 👀', 'guests love this 🤍'],
]) clip(was, persona, { scene, act, hook, caption });

// Copied from the selfie clips of 2026-11-21 (`Personas - marketing/test/{NN}/clean.mp4`, the
// mood is its title in caption.txt): [NN, persona, mood, hook, caption]
for (const [nn, persona, mood, hook, caption] of [
  ['01', 'mara', 'garden, smirk', 'everyone says "no phones at weddings"… do the opposite 😏', 'save this for your wedding 🤍'],
  ['02', 'juno', 'bathroom, rollers', 'brides, add this to your wedding checklist 📝', 'send this to your maid of honour 🤍'],
  ['03', 'liv', 'morning after, in bed, OMG', 'POV: the wedding album opens the morning after 😭', 'free up to 50 guests 🤍'],
  ['04', 'mara', 'hotel corridor, walking', 'the wedding idea your guests will talk about for years', 'the idea nobody tells you about 🤍'],
  ['05', 'juno', 'car, nervous', 'brides, do this before the big day 🥹', 'everyone\'s view of the day 🤍'],
  ['06', 'liv', 'reception, happy tears', 'Brides, please do this at your wedding 😭', 'save this for your wedding 🤍'],
  ['07', 'mara', 'venue bathroom, eye roll', 'POV: your planner said "no phones". you chose this 🙄', 'send this to your maid of honour 🤍'],
  ['08', 'juno', 'outside at night, laughing', 'POV: your guests had a secret job all night 📸', 'free up to 50 guests 🤍'],
  ['09', 'liv', 'steps at night, tired', 'POV: the wedding is over. the best part comes tomorrow 🔒', 'the idea nobody tells you about 🤍'],
  ['10', 'mara', 'morning after, OMG', 'POV: 300 photos from your wedding you\'ve never seen 😭', 'everyone\'s view of the day 🤍'],
  ['11', 'juno', 'bridal suite, happy tears', 'the wedding idea that made everyone cry 😭', 'save this for your wedding 🤍'],
  ['12', 'liv', 'garden, walking', 'wedding idea: a disposable camera for every guest. on their phone 📸', 'send this to your maid of honour 🤍'],
  ['13', 'mara', 'car at sunset, a few tears', 'POV: driving home from your wedding. the film develops tomorrow 😭', 'free up to 50 guests 🤍'],
  ['14', 'juno', 'coffee, raised eyebrows', 'instead of a second photographer… try this ☕', 'the idea nobody tells you about 🤍'],
  ['15', 'liv', 'cake, laughing', 'POV: grandma took the best photo of the night 😭', 'everyone\'s view of the day 🤍'],
  ['16', 'liv', 'dress fitting, happy tears', 'brides-to-be, you need this 😭', 'save this for your wedding 🤍'],
  ['17', 'mara', 'planning chaos on the couch', 'the wedding planning tip nobody tells you about', 'send this to your maid of honour 🤍'],
  ['18', 'juno', 'cake tasting', 'add this to your wedding list. right after the cake 🍰', 'free up to 50 guests 🤍'],
  ['19', 'liv', 'hotel elevator, nervous', 'POV: 24 shots each. for the whole wedding 📸', 'the idea nobody tells you about 🤍'],
  ['20', 'mara', '2am pizza in the dress', 'POV: 2am, still in the dress, the photos locked until morning 🔒', 'everyone\'s view of the day 🤍'],
  ['21', 'juno', 'rain outside the venue', 'POV: it rained and the guests caught every second 💕', 'save this for your wedding 🤍'],
  ['22', 'liv', 'getting zipped into the dress', 'brides, don\'t skip this one 😭', 'send this to your maid of honour 🤍'],
  ['23', 'mara', 'taxi home at night', 'POV: no phones out all night. then this 😭', 'free up to 50 guests 🤍'],
  ['24', 'juno', 'café, planning an idea', 'the wedding idea everyone asks about 👀', 'the idea nobody tells you about 🤍'],
  ['25', 'liv', 'golden field, veil in the wind', 'POV: your wedding through 120 pairs of eyes', 'everyone\'s view of the day 🤍'],
  ['26', 'mara', 'venue bathroom floor', 'brides, put a QR code on every table 👀', 'save this for your wedding 🤍'],
  ['27', 'juno', 'someone walks in, oh my god', 'POV: the photo of your dad crying that nobody showed you 😭', 'send this to your maid of honour 🤍'],
  ['28', 'liv', 'night before, eye patches', 'the night-before-the-wedding checklist needs this 👀', 'free up to 50 guests 🤍'],
  ['29', 'mara', 'sparkler exit', 'POV: your sparkler exit, from 80 different phones ✨', 'the idea nobody tells you about 🤍'],
  ['30', 'juno', 'balcony, morning after', 'POV: the film from your wedding just developed 😭', 'everyone\'s view of the day 🤍'],
]) clip(`a${nn}`, persona, { test: `test/${nn}`, mood, hook, caption });

// ---------- the posts ----------
export const FACES = { brideonfilm: ['mara', 'liv'], afterdark: ['juno'] };
const DAYS = 45;
const VIDEO_DAYS = new Set([4, 11, 18, 25, 32, 39]); // one a week per account

// Hooks for a frame-2/3 post, and for a frame-1 post whose own hook is already taken
// (the first plan had the same line on both accounts). Each is used once.
const SPARE_HOOKS = [
  'POV: your wedding, from every guest\'s phone 💕',
  'brides-to-be, steal this idea 😭',
  'POV: the photographer missed it. your aunt didn\'t 📸',
  'brides, you need this at your wedding 😭',
  'the idea that made the whole wedding 😭',
  'brides, this is your sign to do this 😭',
  'POV: your guests become your photographers',
  'the wedding idea brides are crying over 😭',
  'POV: the morning after, everyone gets the album 💕',
  'wedding guests will love you for this 📸',
  'POV: phones out, but only 10 shots each',
  'brides-to-be, save this before you forget 📌',
  'POV: nobody saw a single photo at your wedding. until the next morning 🔒',
  'the cheapest wedding idea with the biggest reaction 😭',
  'POV: your wedding, like a box of disposable cameras. on everyone\'s phone 📸',
  'brides, your guests are going to ask where you found this 👀',
  'POV: the photos your photographer never could have taken 💕',
  'wedding idea for brides who hate "no phones" rules 🙅‍♀️',
  'POV: the album nobody could open until the morning after 😭',
  'brides, please don\'t skip this at your wedding 🥹',
  'POV: your wedding photos are locked until breakfast 🔒',
  'brides, your guests want to help. give them this 📸',
  'the wedding trend that makes every guest a photographer 📸',
  'POV: the morning after, hundreds of new photos of your wedding 😭',
  'brides, save this for your reception planning 📌',
  'POV: a disposable camera on every phone at your wedding 📸',
  'brides, the best wedding photos are the ones you didn\'t see happen 😭',
  'POV: you finally see what your bridesmaids were up to all night 👀',
  'brides, give your guests a roll, not a hashtag 📸',
  'the wedding idea for brides who love film photos 🎞️',
  'POV: your first dance, from 40 different guests 😭',
  'brides, this is how you get the candid photos 🤍',
  'POV: the whole wedding develops at once. like real film 🎞️',
  'brides, skip the wedding hashtag. do this instead 👀',
  'POV: your guests only had 24 shots. every one counts 📸',
  'the little wedding detail that gets the biggest reaction 😭',
  'brides, you\'ll want every guest\'s photos. here\'s how 📸',
  'POV: the album opens and everyone texts you at once 😭',
  'wedding idea: the photos stay a surprise until the morning 🔒',
  'brides, the photographer can\'t be everywhere. your guests can 📸',
  'POV: you relive your wedding through your guests\' eyes 💕',
  'POV: every table had a camera and nobody knew what the others shot 🤫',
  'the wedding idea guests screenshot for their own wedding 📌',
  'brides, this is the wedding favour your guests actually use 📸',
  'POV: your best friend\'s 24 shots of your wedding 😭',
  'brides, add a QR code next to the guest book 👀',
  'POV: the wedding is over, but the photos are still a surprise 🔒',
  'brides, the reveal the morning after is everything 😭',
  'POV: 80 guests, 24 shots each, one album the next morning 💕',
];
const SPARE_CAPTIONS = ['save this for your wedding 🤍', 'send this to your fiancé 🤍', 'free up to 50 guests 🤍'];

const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const used = new Set();
const spares = [...SPARE_HOOKS];
const take = (hook) => {
  if (hook && !used.has(norm(hook))) { used.add(norm(hook)); return hook; }
  while (spares.length) { const h = spares.shift(); if (!used.has(norm(h))) { used.add(norm(h)); return h; } }
  throw new Error('posts.mjs: out of spare hooks');
};

const POSTS = [];
for (const [account, faces] of Object.entries(FACES)) {
  const prefix = account === 'brideonfilm' ? 'b' : 'a';
  const offset = account === 'brideonfilm' ? 0 : 2; // the two accounts read differently on the same day
  // Every clip once on its first frame (faces alternating), then again on the second and third.
  const lists = faces.map((f) => CLIPS.filter((c) => c.persona === f));
  const firsts = [];
  for (let i = 0; firsts.length < lists.flat().length; i++) for (const l of lists) if (l[i]) firsts.push(l[i]);
  const units = [];
  for (const frame of [1, 2, 3]) for (const c of firsts) if (units.length < DAYS) units.push({ c, frame });
  // A clip is a video at most once: on a video day, swap in the next post whose clip was not.
  const videoClips = new Set();
  for (const day of VIDEO_DAYS) {
    const j = units.findIndex((u, k) => k >= day - 1 && !videoClips.has(u.c.id));
    [units[day - 1], units[j]] = [units[j], units[day - 1]];
    videoClips.add(units[day - 1].c.id);
  }
  let spareCaption = 0;
  for (const [i, { c, frame }] of units.entries()) {
    const day = i + 1;
    POSTS.push({
      id: `${prefix}${String(day).padStart(2, '0')}`, account, format: VIDEO_DAYS.has(day) ? 'video' : 'slides',
      persona: c.persona, clip: c.id, frame, mood: c.mood ?? c.act,
      hook: take(frame === 1 ? c.hook : null),
      slides: SLIDES[(day - 1 + offset) % SLIDES.length],
      caption: frame === 1 ? c.caption : SPARE_CAPTIONS[spareCaption++ % SPARE_CAPTIONS.length],
      sound: SOUNDS[(day - 1 + offset) % SOUNDS.length],
    });
  }
}

export default POSTS;
