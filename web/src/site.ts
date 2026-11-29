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
  { href: '/missions/', label: 'Missions' },
  { href: '/use-cases/', label: 'Use cases' },
  { href: '/wedding/', label: 'Weddings' },
  { href: '/#pricing', label: 'Pricing' },
] as const;

/**
 * Mirrors `create_event()` on the server (see CLAUDE.md → Pricing). The store
 * is the authority on the final price; these are the US dollar prices.
 *
 * `left_small` ($9.99, the unlimited roll for up to 50 guests) is still not
 * listed: next to "free up to 50" it read as the same offer twice (the
 * user's call, 2026-11-16). The three larger tiers do advertise their
 * unlimited roll since 2026-11-18 (the user): a paid event may pick any roll.
 * "Unlimited" has a fair-use ceiling of 150 per guest (`unlimited_roll_cap()`),
 * named in the fine print under the cards.
 */
export const TIERS = [
  { id: 'free', price: 0, guests: 50, features: ['Rolls of 5 to 36 photos', 'All four film looks', 'Missions'], note: 'For most parties' },
  { id: 'left_medium', price: 14.99, guests: 100, features: ['Unlimited photos', 'All four film looks', 'Missions'], note: 'Most weddings' },
  { id: 'left_large', price: 19.99, guests: 150, features: ['Unlimited photos', 'All four film looks', 'Missions'], note: 'Big celebrations' },
  { id: 'left_unlimited', price: 24.99, guests: 200, features: ['Unlimited photos', 'All four film looks', 'Missions'], note: 'The whole village' },
] as const;

export const LOOKS = [
  { id: 'golden', name: 'Golden', blurb: 'Warm and nostalgic. Soft, sunny colour.' },
  { id: 'original', name: 'Original', blurb: 'Your phone’s normal camera. No filter.' },
  { id: 'faded', name: 'Faded', blurb: 'Washed out and gentle, like an old print.' },
  { id: 'mono', name: 'Mono', blurb: 'Clean black and white. Timeless.' },
] as const;

export type Faq = { q: string; a: string };

export const HOME_FAQ: Faq[] = [
  {
    q: 'What is LEFT?',
    a: 'LEFT is a disposable camera app for events. The host creates an event, guests join with a link or QR code, and everyone gets the same limited roll of photos. The pictures stay hidden until the event ends, then the whole group’s film is developed at once into one shared album.',
  },
  {
    q: 'Do guests need an account?',
    a: 'No, and they do not even need the app. A guest opens the invite link or scans the QR code, types a name, and starts shooting — in LEFT or right in the browser. There is no sign-up, no email and no password. Only the host signs in, with Apple or Google.',
  },
  {
    q: 'When can we see the photos?',
    a: 'The host decides. By default every photo appears for everyone the moment the event ends. The host can also reveal them later — the morning after, for example — or live, as they are taken. Until the reveal you can look at your own shots, but nobody else’s.',
  },
  {
    q: 'How many photos does each guest get?',
    a: 'The host chooses the roll: 5, 10, 16, 24 or 36 photos per guest. Every guest gets the same. A counter on the camera shows how many shots you have left.',
  },
  {
    q: 'What does LEFT cost?',
    a: 'Events with up to 50 guests are free. Larger groups are $14.99 (up to 100 guests), $19.99 (up to 150) and $24.99 (up to 200). The host pays once per event. Guests never pay, and there is no subscription.',
  },
  {
    q: 'What are the film looks?',
    a: 'The host picks one look for the whole event: Golden (warm), Original (no filter at all), Faded (washed out) or Mono (black and white). The look is in the viewfinder while you shoot and in every photo, so the album feels like one roll of film.',
  },
  {
    q: 'What are missions?',
    a: 'Small photo dares, like “A photo with someone you have never met”. The host switches them on for free, and every guest gets one to three of them to shoot during the event. The host can write their own, even personal ones for a named guest. Nobody sees which photo answered which mission until the film is developed.',
  },
  {
    q: 'Is there a guest book?',
    a: 'Yes. Every guest can leave one polaroid and one short note in the event’s guest book. Unlike the photos, the guest book is visible to everyone right away, and it does not use up anyone’s roll. The host can switch it off.',
  },
  {
    q: 'Can I save and share the photos afterwards?',
    a: 'Yes. Once the film is developed, everyone in the event can open the album, save photos to their phone and share them.',
  },
  {
    q: 'Does LEFT record video?',
    a: 'No. LEFT takes photos only, on purpose. It is a disposable camera, not a camcorder.',
  },
  {
    q: 'Who can see our photos?',
    a: 'Only the people who joined your event. Before the reveal, each guest sees only their own shots. The host can also keep the album to themselves, so guests only ever see their own photos. The host can remove any photo, and guests can remove their own.',
  },
];
