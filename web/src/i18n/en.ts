/**
 * The source of every translated string on the site. The other languages are
 * typed against `Dict`, so a key added here must be added there too.
 *
 * The home and pricing questions, the tiers' notes and the looks' lines are
 * read from site.ts so English has one source. `{name}` is a placeholder
 * (`fmt()` in ./index.ts).
 */
import { HOME_FAQ, LOOKS, PRICING_FAQ, TIERS } from '../site';

type QA = { q: string; a: string };
const qa = (items: QA[]): QA[] => items.map(({ q, a }) => ({ q, a }));

export const en = {
  common: {
    skip: 'Skip to content',
    home: 'LEFT, home',
    mainNav: 'Main',
    menu: 'Menu',
    download: 'Download',
    nav: { how: 'How it works', weddings: 'Weddings', missions: 'Missions', pricing: 'Pricing' },
    footer: {
      line: ['Every guest a camera.', 'One album at the end.'],
      getNote: 'Free for up to 25 guests. Guests need no account.',
      brand: 'The disposable camera app for weddings, parties and trips.',
      tryDemo: 'Try the demo',
      faq: 'FAQ',
      ideas: 'Ideas for your event',
      compare: 'Compare',
      allCompared: 'All apps compared',
      blog: 'Blog',
      bottom: 'Photos only, developed together.',
      terms: 'Terms',
      privacy: 'Privacy',
      language: 'Language',
      englishOnly: 'in English',
    },
    store: { downloadOn: 'Download on', soon: 'Coming soon to' },
    tryBadge: {
      aria: 'Try LEFT',
      qrAria: 'Open the LEFT demo in this browser',
      eyebrow: 'Try LEFT',
      line: ['Scan to try it.', 'No install.'],
      fine: 'A demo camera on your phone: a few photos, then develop the film.',
      hideCard: 'Hide “Try LEFT”',
      pill: 'Try it now',
      hidePill: 'Hide “Try it now”',
    },
    band: {
      line: ['Every guest a camera.', 'Get LEFT for your next event.'],
      fine: 'Free for up to 25 guests. Guests need no app and no account.',
      aria: 'Get the LEFT app',
      qrAria: 'LEFT on the App Store',
      scan: 'Scan to download',
    },
    getApp: {
      title: ['Your next event,', 'in every guest’s pocket.'],
      lede: 'Free for up to 25 guests. Your guests join by QR code — no app, no account.',
      cameraLabel: 'The camera on a guest’s phone',
      albumLabel: 'The developed album',
    },
    faq: { eyebrow: 'FAQ', title: ['Questions,', 'answered.'] },
    invitation: {
      aria: 'A wedding invitation for Lena and Tom with a QR code: scan to share your photos with us',
      eyebrow: 'Together with their families',
      date: 'Saturday, 14 June · Villa Rosa',
      line: 'Scan to share your photos with us',
      foot: 'made with LEFT',
    },
  },

  home: {
    title: 'LEFT — The disposable camera app for weddings, parties and trips',
    description:
      'Guests join by link or QR code and get a limited roll of photos. Nothing is visible until the event ends — then the whole group’s film is developed together.',
    eyebrow: 'A disposable camera for events',
    h1: ['One roll each.', 'Developed together.'],
    lede: 'Every guest’s phone becomes a disposable camera. Nothing to see until the party’s over — then everyone’s photos appear at once.',
    hint: 'Free for up to 25 guests. No account for guests.',
    looks: {
      eyebrow: 'The film',
      title: ['One look', 'for the whole night.'],
      lede: 'One film for everyone — in the viewfinder and in every photo.',
      alt: 'The same wedding photo in the {name} look',
      blurbs: Object.fromEntries(LOOKS.map((look) => [look.id, look.blurb])) as Record<(typeof LOOKS)[number]['id'], string>,
      phone: 'LEFT film picker with four looks: Golden, Original, Faded and Mono',
    },
    faq: qa(HOME_FAQ),
    faqMore: 'Prices and plans →',
  },

  story: {
    aria: 'How LEFT works: scan, shoot, develop',
    chaptersAria: 'Chapters',
    steps: [
      'Your QR code, printed on the wedding invitation.',
      'A guest points their phone camera at it.',
      'The invitation opens. A name, then Join.',
      'You’re in — with a roll of 24, like everyone.',
      'Each photo drops into your roll. 21 left.',
      'Everyone’s photos arrive — blurred until the end.',
      'Time’s up. The film develops.',
      'Everyone’s photos, sharp, for everyone.',
    ],
    chapters: [
      { name: 'Scan', line: ['Scan', 'the invite.'], sub: 'Print the code on your invitation or set it on the tables. Guests scan it with their camera — no app, no account.' },
      { name: 'Shoot', line: ['Shoot', 'your roll.'], sub: 'Everyone gets the same few frames. So you look up, and make each one count.' },
      { name: 'Develop', line: ['Then it', 'develops.'], sub: 'Nobody sees a thing until the end. Then everyone’s photos arrive at once.' },
    ],
    scanTitle: ['Scan the host’s', 'QR code.'],
    invitedBy: 'Invited by Lena & Tom',
    until: 'Until Saturday, 23:00',
    photosShow: 'Photos show when it ends',
    each: '24 photos each',
    join: 'Join',
    left: 'Left',
    soFar: '{n} photos so far',
    soFarFrom: '{n} photos so far, from 38 people',
    photos: 'Photos',
    people: 'People',
    bigEach: 'photos each',
    bigLeft: 'left on your roll',
    bigUntil: 'until it develops',
    bigDone: 'photos, from six people',
    skip: 'Skip',
  },

  useCases: {
    eyebrow: 'Use cases',
    tabsAria: 'Kinds of events',
    cases: {
      wedding: { name: 'Wedding', line: ['From the first look', 'to the last dance.'], title: 'Lena & Tom' },
      birthday: { name: 'Birthday', line: ['Every candle,', 'every face.'], title: 'Mia’s 30th' },
      trip: { name: 'Trip', line: ['The whole road,', 'from every seat.'], title: 'Lisbon' },
      party: { name: 'Party', line: ['The night,', 'as everyone saw it.'], title: 'Summer party' },
      everyday: { name: 'Everyday', line: ['A Sunday dinner', 'is a moment too.'], title: 'Sunday at Grandma’s' },
    },
    albumLabel: 'LEFT album of {title}: every guest’s photos in one place',
    cameraLabel: 'LEFT camera at {title}, {n} photos left',
  },

  hostSteps: {
    eyebrow: 'How it works',
    title: ['Ready in', 'a minute.'],
    steps: [
      { title: ['Create', 'your event.'], body: 'A name, a film look and how many photos everyone gets. Free for up to 25 guests.' },
      { title: ['Share', 'the QR code.'], body: 'Print it on the invitation, set it on the tables or send the link. Guests are in within seconds.' },
      { title: ['Get', 'everyone’s album.'], body: 'When it ends, every photo develops at once — one album, from every point of view.' },
    ],
    labels: [
      'Creating an event in LEFT: picking the film look',
      'LEFT’s invite sheet with the event’s QR code and link',
      'A developed LEFT album: everyone’s photos in one place',
    ],
  },

  testimonials: {
    eyebrow: 'Word of mouth',
    title: ['Every photo,', 'from every angle.'],
    lede: 'What people say about LEFT.',
    cta: 'Create your event album',
  },

  pricing: {
    title: 'Pricing — LEFT, the disposable camera app for events',
    description:
      'LEFT is free for events with up to 25 guests. Larger groups pay once per event, from $9.99. Guests never pay, and there is no subscription.',
    eyebrow: 'Pricing',
    h1: ['Free for small groups.', 'One price for the big ones.'],
    lede: 'The host pays once per event. Guests never pay, and there is no subscription.',
    band: ['Start free.', 'Upgrade only if your group grows.'],
    picker: {
      h1: ['How many people', 'for your event?'],
      lede: 'Everyone gets their own roll of film. The host pays once — guests never pay.',
      upTo: 'Up to {n} people',
      rollLabel: 'Shots per person',
      rollEach: '{n} photos each',
      rollUnlimited: 'Unlimited photos each',
      unlimitedPaid: 'Unlimited photos add {price} to any event.',
      unlimited: 'Unlimited',
      noSub: 'No subscription.',
      mockTitle: 'Summer party',
      phone: 'The camera your guests get',
    },
    offer: 'An event with up to {n} guests',
    free: 'Free',
    mailSubject: 'An event with more than {n} guests',
    howMany: 'How many guests?',
    guests: 'guests',
    onceFree: 'Nothing to pay, for the whole event.',
    oncePaid: 'Once, for the whole event.',
    writeTo: 'Write to {email}',
    scaleAria: 'The six plans',
    upTo: 'up to {n}',
    talk: 'Let’s talk',
    bigger: 'Bigger than our largest plan.',
    notes: TIERS.map((tier) => tier.note) as string[],
    every: {
      eyebrow: 'Every event',
      title: ['Free is', 'the real thing.'],
      items: [
        'All four film looks',
        'Missions for your guests',
        'Everyone’s photos in one album at the end',
        'Guests join by QR code — no account',
        'Rolls of 5, 10, 16, 24 or 36 photos',
      ],
    },
    paid: {
      eyebrow: 'A paid event adds',
      title: ['Just', 'more room.'],
      items: ['Room for more guests', 'An unlimited roll — up to 150 photos per guest'],
      more: 'More than {n} guests?',
      writeUs: 'Write to us.',
    },
    fine: 'The host pays once, per event, in the app. No subscription. Guests never pay. Prices may vary slightly by store and country.',
    faq: qa(PRICING_FAQ),
  },

  wedding: {
    title: 'Wedding disposable camera app — LEFT for weddings',
    description:
      'A disposable camera for every wedding guest, on their own phone. Print the QR code on your invitation, every guest shoots a limited roll, and the whole album appears the morning after.',
    crumb: 'Weddings',
    eyebrow: 'LEFT for weddings',
    h1: ['Your wedding,', 'through every guest’s eyes.'],
    lede: 'Put one QR code on your invitation. Every guest gets a roll of photos on their own phone, and the whole album appears the morning after.',
    facts: ['Free for up to 25 guests', 'No app or account for guests'],
    why: ['The photos', 'you never knew were taken.'],
    reasons: [
      {
        title: 'Your photographer follows the two of you.',
        text: 'Your guests are at the bar, at the kids’ table and on the dance floor at one in the morning. LEFT collects what they see.',
      },
      {
        title: 'A short roll makes better photos.',
        text: 'With 24 shots, nobody films the whole first dance. They wait for the moment — fewer photos, far more keepers.',
      },
      {
        title: 'Phones go back in pockets.',
        text: 'Nothing to scroll, nothing to post. Take the picture and get back to the party. The album only exists once it’s over.',
      },
    ],
    wallAria: 'Wedding photos taken by guests',
    printAlts: [
      'Guests waving sparklers around the couple at night',
      'A grandfather dancing with a little girl',
      'A packed dance floor in black and white',
      'Guests raising their glasses',
      'A long dinner table by candlelight',
    ],
    by: 'by {name}',
    wallNote: 'In the album, every photo carries the name of the guest who took it.',
    dayEyebrow: 'How it goes',
    dayTitle: ['From the invitation', 'to the morning after.'],
    day: [
      {
        when: 'Weeks before',
        title: ['Print the code', 'on your invitation.'],
        text: 'Create the event, pick the film look and the roll, and save the QR code. Put it on the invitation, the table cards or the menu — or send the link in the group chat.',
      },
      {
        when: 'On the day',
        title: ['Every guest,', 'one roll.'],
        text: 'Guests scan the code and shoot — in the app, or right in their phone’s browser, no download needed. No signal at the venue? Photos wait on the phone and upload later.',
      },
      {
        when: 'The morning after',
        title: ['Wake up', 'to everyone’s album.'],
        text: 'At the time you chose, the film develops and every guest sees every photo at once. Save them, share them, keep them.',
      },
    ],
    labels: {
      invite: 'LEFT’s invite sheet with the wedding’s QR code and link',
      camera: 'The LEFT camera at a wedding: 23 photos left',
      album: 'The developed wedding album of Lena and Tom in LEFT',
    },
    faq: [
      {
        q: 'How do wedding guests join?',
        a: 'They scan the QR code on the invitation or the table, or open the invite link, type their name and start shooting — in LEFT, or right in the browser without installing anything. Guests never create an account.',
      },
      {
        q: 'How many guests can join a wedding?',
        a: 'As many as you like: plans go from 25 guests to unlimited. Events with up to 25 guests are free; bigger weddings pay once, depending on the size. See the pricing page for the plans.',
      },
      {
        q: 'What if the venue has bad Wi-Fi or no signal?',
        a: 'Guests keep shooting. Photos are stored safely on the phone and upload on their own as soon as there is a connection again.',
      },
      {
        q: 'Can we see the photos during the wedding?',
        a: 'Everyone can look at their own shots. The shared album stays hidden until the film develops, at the time you chose — or reveal it live, or the morning after. You can also develop it early.',
      },
      {
        q: 'Which roll and look work best for a wedding?',
        a: 'Most couples pick 24 or 36 photos per guest. Golden is warm and flattering in evening light; Mono gives a classic black-and-white album.',
      },
      {
        q: 'Does LEFT replace our wedding photographer?',
        a: 'No. Your photographer makes the portraits and the pictures you planned. LEFT adds the hundreds of small, unplanned moments only your guests are close enough to see.',
      },
      {
        q: 'Can we remove photos we don’t like?',
        a: 'Yes. You can remove any photo from the album, and every guest can remove their own.',
      },
    ],
    faqMore: 'Prices for bigger weddings →',
  },

  missions: {
    title: 'Missions — photo dares for every guest | LEFT',
    description:
      'Missions give every guest up to three secret photo dares — “a photo with someone you have never met”. Free on every LEFT event, revealed with the album.',
    crumb: 'Missions',
    eyebrow: 'New · Missions',
    h1: ['Give every guest', 'a reason to look up.'],
    lede: 'Secret photo dares for every guest. Strangers become a story.',
    hint: 'Free on every event. Off until the host switches them on.',
    dares: [
      'A photo with someone you have never met',
      'Catch someone mid-laugh',
      'A toast, just as glasses meet',
      'Someone dancing like nobody is watching',
      'The quietest moment you can find',
      'A hug',
      'Someone laughing so hard they cry',
      'The best detail nobody else noticed',
      'Someone telling a story with their hands',
      'Your favourite moment so far',
    ],
    listLabel: 'The guest’s missions in LEFT: three dares, one done, one marked for the next photo',
    cameraLabel: 'The LEFT camera with a mission armed: Next photo: {dare}',
    daresAria: 'Examples of missions',
    tag: 'Mission',
    howEyebrow: 'How missions work',
    howTitle: ['Planned in a minute.', 'Remembered for years.'],
    steps: [
      { title: 'Switch them on', text: 'One tap. LEFT fills the list for your kind of event.' },
      { title: 'Make them yours', text: 'Rewrite them, add your own, or write one for a single guest.' },
      { title: 'Everyone gets a secret', text: 'Every guest gets one to three. Nobody knows who has which.' },
      { title: 'The answers come back', text: 'When the film is developed, every photo shows its dare.' },
    ],
    viewerLabel: 'A developed photo in the LEFT album, captioned Mission · {dare}',
    revealEyebrow: 'The reveal',
    revealTitle: ['The morning after,', 'every dare has an answer.'],
    revealLede: 'Your aunt, dancing like nobody was watching. Somebody was.',
    personalEyebrow: 'Just for you',
    personalTitle: ['One mission', 'with somebody’s name on it.'],
    personalLede: 'Write one for your best man, or for the friend who hates photos.',
    personalAlts: ['A grandfather dancing with a young girl at a party', 'Wedding guests raising their glasses'],
    personalDare: 'Get Grandpa to show you his dance move',
    faq: [
      { q: 'What do missions cost?', a: 'Nothing. Missions are free on every event, whatever the size of the group.' },
      {
        q: 'How many missions does each guest get?',
        a: 'The host chooses one, two or three per guest. Each mission goes to one guest only, and the personal ones are handed out first.',
      },
      {
        q: 'Can I write my own missions?',
        a: 'Yes. Before the event starts, the host can rewrite, add and delete missions, and give a mission to a named guest — even someone who has not joined yet.',
      },
      {
        q: 'Does a mission use up a photo?',
        a: 'A mission photo is a normal photo from your roll. You can mark it before you shoot, or tag a photo you already took afterwards.',
      },
      {
        q: 'Who can see the missions?',
        a: 'Before the film is developed, each guest sees only their own missions and their own photos. In the album, every mission photo shows the mission it answered.',
      },
    ],
  },
};

export type Dict = typeof en;
