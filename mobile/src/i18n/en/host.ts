import type { Namespace } from '../types';

export const host = {
  // 09 · Invite
  closeToCamera: 'Close, back to the camera',
  closeToGroup: 'Close, back to your group',
  closeToMoments: 'Close, back to your moments',
  inviteHeadline: 'Invite your *group.*',
  inviteSubWaiting: 'Show them the QR or send the link —\nthey can join before it starts, or during.',
  inviteSubCamera: 'Show them the QR or send the link —\nthey can join while the film is running.',
  inviteSubHost: 'Show them the QR or send the link —\nonce they’re in, the cameras can open.',
  shareLink: 'Share Link',
  saveQr: 'Save QR',
  printCard: 'Print an invitation card',
  savePermission: 'Allow photo access in Settings to save the code.',
  saved: 'Saved to your photos.',
  saveFailed: "Couldn't save the code.",
  signInForInvite: 'Sign in to see this event’s invite.',
  seeWhoJoined: "See who's joined",
  /** Sent to other people through the share sheet; `{url}` is the invite link. */
  inviteMessage:
    'Join "{name}" on LEFT — a limited number of photos each, developed together when it ends.\n\n{url}\n\nCode: {code}',

  // 10 · Your group
  showQr: 'Show the invite QR code',
  groupHeadline: {
    one: '*{count}*/{capacity} people\nhas joined.',
    other: '*{count}*/{capacity} people\nhave joined.',
  },
  loadingGroup: 'Loading your group…',
  groupLoadFailed: 'Couldn’t load your group.\nCheck your connection and try again.',
  waitingForMembers: 'Waiting for members…',
  joinedBadge: '{count}/{capacity} joined',
  joinedBadgeUnlimited: '{count} joined',
  groupFull: 'Group is full',
  spotsLeft: { one: '{count} spot left', other: '{count} spots left' },
  alreadyEnded: 'This event has already ended.',
  startFailed: "Couldn't start the event. Check your connection and try again.",
  startTitle: 'Start the event?',
  startBody: "Everyone can take photos from now on. This can't be undone.",
  startBodyMissions:
    "Everyone can take photos from now on. The missions are handed out and can't be changed after this, and guests can no longer change their name.",
  notYet: 'Not yet',
  start: 'Start',
  starting: 'Starting…',
  startEvent: 'Start the Event',
  startsAuto: 'Starts automatically {until}',
  startNow: 'Start now',

  // Change image
  coverFailed: "Couldn't change the image",
  coverHeadline: 'Your *invitation.*',
  coverBody: 'This is what your guests see when they open the link.',
  momentLoadFailed: 'Couldn’t load this moment.',
  saving: 'Saving…',

  // lib/events.ts — errors that can reach the screen
  purchaseUnsettled: 'Your purchase has not been confirmed yet',
  eventNotCreated: 'The event was not created',
  momentDeleted: 'This moment was deleted.',
  nameLength: 'A name is 1 to {max} characters.',
  onlyHostRename: 'Only the host can rename this moment.',
  onlyHostDelete: 'Only the host can delete this moment.',

  // 1.3.0 · event settings
  settingsTitle: 'Event settings',
  settingsDates: 'Start and end',
  settingsPlanValue: 'Up to {count} people · {roll} photos',
  settingsPlanValueUnlimited: 'Unlimited guests · {roll} photos',
  settingsFixedNote: 'Look, reveal and the automatic start are fixed once the event runs.',
  settingsLook: 'Look',
  settingsPlan: 'Group and roll',
  settingsPlanSave: 'Save',
  settingsPlanUpgrade: 'Upgrade · {price}',
  settingsName: 'Name',
  settingsEndOver: 'The event is over.',
  settingsReveal: 'Photos show',
  settingsInvitation: 'Invitation image',

  // 1.3.0 · the guest book switch
  settingsGuestbook: 'Guest book',
  /** Photo privacy: the switch, and the line under the list for each state. */
  settingsPhotoAccess: 'Guests see all photos',
  settingsPhotoAccessEveryone: 'After the reveal, every guest sees everyone’s photos.',
  settingsPhotoAccessHost: 'Only you see all photos. Each guest sees only their own.',
} satisfies Namespace;
