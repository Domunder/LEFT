import type { landing as source } from '../en/landing';
import type { Translation } from '../types';

export const landing: Translation<typeof source> = {
  headline: 'Nur noch ein\n*Moment übrig?*',
  subcopy: 'Begrenzte Fotos pro Person. Kein Spicken.\nAm Ende gemeinsam entwickelt.',
  joinGroup: 'Gruppe beitreten',
  finePrint: 'Wenn du fortfährst, stimmst du unseren *Nutzungsbedingungen* und der *Datenschutzerklärung* zu',

  // 1.3.0 · the moment's name in the phone
  showcaseName: 'Winterausflug',
};
