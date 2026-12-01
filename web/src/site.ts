/**
 * Everything about the site that is not copy: names, links, prices.
 *
 * While a store URL is `null` its button says "Coming soon".
 */
export const SITE = {
  name: 'LEFT',
  url: 'https://leftmoment.com',
  tagline: 'The disposable camera for events',
  /** App Store listing, without a country so Apple sends each visitor to their own store. */
  appStoreUrl: 'https://apps.apple.com/app/id6835436615' as string | null,
  /** Play Store listing, e.g. https://play.google.com/store/apps/details?id=com.leftmoment.app */
  playStoreUrl: null as string | null,
  /** App Store Connect's id for the app (mobile/eas.json → submit.ascAppId). */
  appStoreId: '6835436615',
  /**
   * The App Clip (mobile/targets/clip). Safari shows its card over /j/{CODE}
   * through the `apple-itunes-app` meta tag (Base.astro → `appClip`).
   */
  appClipBundleId: 'com.leftmoment.app.clip',
  /**
   * The demo ("Try LEFT"): `/j/TRYLEFT` opens a private demo moment for the
   * visitor (`start_demo()`). A reserved code, never a real invite.
   */
  demoCode: 'TRYLEFT',
  /**
   * Where the website sends people for the demo: the badge, its QR code and
   * the phone mockup's. `/j/TRYLEFT` opens the App Clip on an iPhone and the
   * app where it is installed — from 1.2.0 on. (The released 1.1.0 of both
   * treats TRYLEFT as an invite and fails; the user chose this link anyway on
   * 2026-11-23, with 1.2.0 about to be released.) `/try` is the same demo in
   * the browser only, without the clip's card: the fallback to switch to.
   */
  demoPath: '/j/TRYLEFT',
  /** The app's custom scheme (mobile/app.json → scheme). */
  scheme: 'left',
  contactEmail: 'support@leftmoment.com' as string | null,
  /** Groups past the largest tier write here (Pricing.astro; the user, 2026-11-23). */
  eventsEmail: 'hello@leftmoment.com',
} as const;

export const NAV = [
  { href: '/#how', label: 'How it works' },
  { href: '/wedding/', label: 'Weddings' },
  { href: '/missions/', label: 'Missions' },
  { href: '/pricing/', label: 'Pricing' },
] as const;

/**
 * Mirrors `create_event()` on the server (see CLAUDE.md → Pricing). The store
 * is the authority on the final price; these are the US dollar prices.
 *
 * Six plans since 2026-12-01 (the user, about $10 under the nearest
 * competitor per size): free up to 25 guests, then $9.99 (50), $19.99 (100),
 * $39.99 (150), $59.99 (200) and $89.99 for unlimited guests — a group of
 * 500 on the server (`max_event_members()`), shown as "Unlimited". The
 * unlimited roll is an add-on of `ROLL_ADD_ON` on any plan, the free one
 * included; it has a fair-use ceiling of 150 per guest (`unlimited_roll_cap()`).
 */
export const TIERS = [
  { id: 'free', price: 0, guests: 25, unlimited: false, note: 'Small parties and trips' },
  { id: 'left_50', price: 9.99, guests: 50, unlimited: false, note: 'Parties and small weddings' },
  { id: 'left_100', price: 19.99, guests: 100, unlimited: false, note: 'Most weddings' },
  { id: 'left_150', price: 39.99, guests: 150, unlimited: false, note: 'Big celebrations' },
  { id: 'left_200', price: 59.99, guests: 200, unlimited: false, note: 'The whole village' },
  { id: 'left_500', price: 89.99, guests: 500, unlimited: true, note: 'Everyone you know' },
] as const;

/** What the unlimited roll adds to any plan, in US dollars. */
export const ROLL_ADD_ON = 9.99;

export const LOOKS = [
  { id: 'golden', name: 'Golden', blurb: 'Warm and nostalgic. Soft, sunny colour.' },
  { id: 'original', name: 'Original', blurb: 'Your phone’s normal camera. No filter.' },
  { id: 'faded', name: 'Faded', blurb: 'Washed out and gentle, like an old print.' },
  { id: 'mono', name: 'Mono', blurb: 'Clean black and white. Timeless.' },
] as const;

/** The small icon in front of a question (paths in Faq.astro). */
export type FaqIcon = 'camera' | 'user' | 'users' | 'clock' | 'image' | 'tag' | 'lock' | 'wifi' | 'heart' | 'trash' | 'film';
export type Faq = { q: string; a: string; icon?: FaqIcon };

/**
 * What people said after using LEFT. **Only real words from real people, with
 * their OK** — never written by us (fake reviews break EU / German UWG, the
 * FTC's rule and Apple's guidelines). The first three are the user's friends
 * (2026-11-29), first names only. While the list is empty the home
 * page shows the section only in `astro dev`, with placeholders.
 */
export type Testimonial = { quote: string; name: string; event: string };
export const TESTIMONIALS: Testimonial[] = [
  {
    quote: 'Wait this is actually such a cute idea!! We need this for our next girls’ night 😭 Love that you only get to see all the pictures at the end!',
    name: 'Emily',
    event: 'Girls’ night',
  },
  {
    quote: 'Used this idea for a birthday and honestly it made the whole thing so much more fun 😂 Everyone was trying to get the funniest pictures. Such a good concept!',
    name: 'Laura',
    event: 'Birthday',
  },
  {
    quote: 'Why has nobody thought of this before?? The photo missions are my favourite part. Already planning to use it on our next weekend away 🥹',
    name: 'Sophie',
    event: 'Weekend away',
  },
];

/** The home page's questions: the few a first visitor asks (the user, 2026-11-29: "make the questions smaller"). Looks and the use cases have sections of their own. */
export const HOME_FAQ: Faq[] = [
  {
    icon: 'camera',
    q: 'What is LEFT?',
    a: 'LEFT is a disposable camera app for events. The host creates an event, guests join with a link or QR code, and everyone gets the same limited roll of photos. The pictures stay hidden until the event ends, then the whole group’s film is developed at once into one shared album.',
  },
  {
    icon: 'user',
    q: 'Do guests need an account?',
    a: 'No, and they do not even need the app. A guest opens the invite link or scans the QR code, types a name, and starts shooting — in LEFT or right in the browser. There is no sign-up, no email and no password. Only the host signs in, with Apple or Google.',
  },
  {
    icon: 'clock',
    q: 'When can we see the photos?',
    a: 'The host decides. By default every photo appears for everyone the moment the event ends. The host can also reveal them later — the morning after, for example — or live, as they are taken. Until the reveal you can look at your own shots, but nobody else’s.',
  },
  {
    icon: 'image',
    q: 'How many photos does each guest get?',
    a: 'The host chooses the roll: 5, 10, 16, 24 or 36 photos per guest. Every guest gets the same. A counter on the camera shows how many shots you have left.',
  },
  {
    icon: 'tag',
    q: 'What does LEFT cost?',
    a: 'Events with up to 25 guests are free. Larger groups are $9.99 (up to 50 guests), $19.99 (up to 100), $39.99 (up to 150), $59.99 (up to 200) and $89.99 (unlimited guests). Unlimited photos per guest add $9.99 to any event. The host pays once per event. Guests never pay, and there is no subscription.',
  },
  {
    icon: 'lock',
    q: 'Who can see our photos?',
    a: 'Only the people who joined your event. Before the reveal, each guest sees only their own shots. The host can also keep the album to themselves, so guests only ever see their own photos. The host can remove any photo, and guests can remove their own.',
  },
];

/** The pricing page's questions. */
export const PRICING_FAQ: Faq[] = [
  {
    q: 'What does LEFT cost?',
    a: 'Events with up to 25 guests are free. Larger groups are $9.99 (up to 50 guests), $19.99 (up to 100), $39.99 (up to 150), $59.99 (up to 200) and $89.99 (unlimited guests). Unlimited photos per guest add $9.99 to any event. The host pays once per event. Guests never pay, and there is no subscription.',
  },
  {
    q: 'Do guests pay anything?',
    a: 'No. Guests never pay and never need an account. The host pays once for the event, and only when the group is larger than 25 people.',
  },
  {
    q: 'What does a paid event add?',
    a: 'Room for more guests, and the unlimited roll: every guest can take as many photos as they like (up to 150 each). Every event, free or paid, has all four film looks, missions and the guest book.',
  },
  {
    q: 'Is there a subscription?',
    a: 'No. You pay once per event, in the app. Nothing renews.',
  },
  {
    q: 'What if we are more than 200 people?',
    a: 'Pick the unlimited-guests plan. It is made for events of up to 500 people; if you expect more, write to us. The address is under the prices.',
  },
];
