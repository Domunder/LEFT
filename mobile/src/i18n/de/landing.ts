import type { landing as source } from '../en/landing';
import type { Translation } from '../types';

export const landing: Translation<typeof source> = {
  joinGroup: 'Gruppe beitreten',
  finePrint: 'Wenn du fortfährst, stimmst du unseren *Nutzungsbedingungen* und der *Datenschutzerklärung* zu',

  // The demo phone on Landing (2026-11-30). Its screens use the app's own strings;
  // these are the event's name, the three chapters above the phone and the card's line.
  demoName: 'Lena & Tom',
  demoScan: 'Scannen',
  demoShoot: 'Knipsen',
  demoDevelop: 'Entwickeln',
  // On the printed invitation, under the QR code
  demoCardLine: 'Scannen und dabei sein',
  demoA11y: 'Eine kurze Demo von LEFT: Event erstellen, per QR-Code einladen, Fotos machen und am Ende die Fotos aller gemeinsam entwickelt sehen.',
};
