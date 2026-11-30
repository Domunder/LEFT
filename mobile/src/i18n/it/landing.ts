import type { landing as source } from '../en/landing';
import type { Translation } from '../types';

export const landing: Translation<typeof source> = {
  joinGroup: 'Unisciti a un gruppo',
  finePrint: 'Continuando accetti i nostri *Termini* e l’*Informativa sulla privacy*',

  // The demo phone on Landing (2026-11-30). Its screens use the app's own strings;
  // these are the event's name, the three chapters above the phone and the card's line.
  demoName: 'Lena & Tom',
  demoScan: 'Scansiona',
  demoShoot: 'Scatta',
  demoDevelop: 'Sviluppa',
  // On the printed invitation, under the QR code
  demoCardLine: 'Scansiona per unirti',
  demoA11y: 'Una breve demo di LEFT: crea un evento, invita con un codice QR, scatta foto e alla fine guarda le foto di tutti sviluppate insieme.',
};
