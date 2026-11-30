import type { landing as source } from '../en/landing';
import type { Translation } from '../types';

export const landing: Translation<typeof source> = {
  joinGroup: 'Rejoindre un groupe',
  finePrint: 'En continuant, tu acceptes nos *Conditions* et notre *Politique de confidentialité*',

  // The demo phone on Landing (2026-11-30). Its screens use the app's own strings;
  // these are the event's name, the three chapters above the phone and the card's line.
  demoName: 'Lena & Tom',
  demoScan: 'Scanner',
  demoShoot: 'Photographier',
  demoDevelop: 'Développer',
  // On the printed invitation, under the QR code
  demoCardLine: 'Scanne pour rejoindre',
  demoA11y: 'Une courte démo de LEFT : créer un événement, inviter avec un QR code, prendre des photos et voir à la fin les photos de tous développées ensemble.',
};
