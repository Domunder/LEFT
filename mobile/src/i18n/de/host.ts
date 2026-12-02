import type { host as source } from '../en/host';
import type { Translation } from '../types';

export const host: Translation<typeof source> = {
  closeToCamera: 'Schließen, zurück zur Kamera',
  closeToGroup: 'Schließen, zurück zu deiner Gruppe',
  closeToMoments: 'Schließen, zurück zu deinen Momenten',
  inviteHeadline: 'Lade deine *Gruppe* ein.',
  inviteSubWaiting:
    'Zeig ihnen den QR-Code oder schick den Link —\nsie können vor dem Start dazukommen oder mittendrin.',
  inviteSubCamera:
    'Zeig ihnen den QR-Code oder schick den Link —\nsie können dazukommen, solange der Film läuft.',
  inviteSubHost:
    'Zeig ihnen den QR-Code oder schick den Link —\nsobald sie drin sind, können die Kameras starten.',
  shareLink: 'Link teilen',
  saveQr: 'QR sichern',
  printCard: 'Einladungskarte drucken',
  savePermission: 'Erlaube den Fotozugriff in den Einstellungen, um den Code zu sichern.',
  saved: 'In deinen Fotos gesichert.',
  saveFailed: 'Der Code konnte nicht gesichert werden.',
  signInForInvite: 'Melde dich an, um die Einladung zu diesem Event zu sehen.',
  seeWhoJoined: 'Sehen, wer dabei ist',
  inviteMessage:
    'Komm zu „{name}“ auf LEFT — jeder hat nur eine begrenzte Zahl Fotos, und am Ende werden alle gemeinsam entwickelt.\n\n{url}\n\nCode: {code}',

  showQr: 'QR-Code der Einladung zeigen',
  groupHeadline: {
    one: '*{count}*/{capacity} Personen\nist dabei.',
    other: '*{count}*/{capacity} Personen\nsind dabei.',
  },
  loadingGroup: 'Deine Gruppe wird geladen…',
  groupLoadFailed:
    'Deine Gruppe konnte nicht geladen werden.\nPrüfe deine Verbindung und versuche es erneut.',
  waitingForMembers: 'Warten auf Gäste…',
  joinedBadge: '{count}/{capacity} dabei',
  joinedBadgeUnlimited: '{count} dabei',
  groupFull: 'Gruppe ist voll',
  spotsLeft: { one: '{count} Platz frei', other: '{count} Plätze frei' },
  alreadyEnded: 'Dieses Event ist schon vorbei.',
  startFailed:
    'Das Event konnte nicht gestartet werden. Prüfe deine Verbindung und versuche es erneut.',
  startTitle: 'Event starten?',
  startBody: 'Ab jetzt können alle fotografieren. Das lässt sich nicht rückgängig machen.',
  startBodyMissions:
    'Ab jetzt können alle fotografieren. Die Missionen werden verteilt und stehen danach fest, und Gäste können ihren Namen nicht mehr ändern.',
  notYet: 'Noch nicht',
  start: 'Starten',
  starting: 'Startet…',
  startEvent: 'Event starten',
  startsAuto: 'Startet automatisch {until}',
  startNow: 'Jetzt starten',

  coverFailed: 'Das Bild konnte nicht geändert werden',
  coverHeadline: 'Deine *Einladung.*',
  coverBody: 'Das sehen deine Gäste, wenn sie den Link öffnen.',
  momentLoadFailed: 'Dieser Moment konnte nicht geladen werden.',
  saving: 'Wird gespeichert…',

  purchaseUnsettled: 'Dein Kauf wurde noch nicht bestätigt',
  eventNotCreated: 'Das Event wurde nicht erstellt',
  momentDeleted: 'Dieser Moment wurde gelöscht.',
  nameLength: 'Ein Name hat 1 bis {max} Zeichen.',
  onlyHostRename: 'Nur der Gastgeber kann diesen Moment umbenennen.',
  onlyHostDelete: 'Nur der Gastgeber kann diesen Moment löschen.',

  // 1.3.0 · event settings
  settingsTitle: 'Event-Einstellungen',
  settingsDates: 'Beginn und Ende',
  settingsPlanValue: 'Bis zu {count} Personen · {roll} Fotos',
  settingsPlanValueUnlimited: 'Unbegrenzt viele Gäste · {roll} Fotos',
  settingsFixedNote: 'Look, Enthüllung und automatischer Start stehen fest, sobald das Event läuft.',
  settingsLook: 'Look',
  settingsPlan: 'Gruppe und Film',
  settingsPlanSave: 'Speichern',
  settingsPlanUpgrade: 'Upgrade · {price}',
  settingsName: 'Name',
  settingsEndOver: 'Das Event ist vorbei.',
  settingsReveal: 'Fotos sichtbar',
  settingsInvitation: 'Bild der Einladung',

  // 1.3.0 · the guest book switch
  settingsGuestbook: 'Gästebuch',
  /** Photo privacy: the switch, and the line under the list for each state. */
  settingsPhotoAccess: 'Gäste sehen alle Fotos',
  settingsPhotoAccessEveryone: 'Nach der Enthüllung sehen alle Gäste die Fotos von allen.',
  settingsPhotoAccessHost: 'Nur du siehst alle Fotos. Gäste sehen nur ihre eigenen.',
};
