import type { landing as source } from '../en/landing';
import type { Translation } from '../types';

export const landing: Translation<typeof source> = {
  joinGroup: 'Unirse a un grupo',
  finePrint: 'Al continuar aceptas nuestros *Términos* y la *Política de privacidad*',

  // The demo phone on Landing (2026-11-30). Its screens use the app's own strings;
  // these are the event's name, the three chapters above the phone and the card's line.
  demoName: 'Lena & Tom',
  demoScan: 'Escanear',
  demoShoot: 'Fotografiar',
  demoDevelop: 'Revelar',
  // On the printed invitation, under the QR code
  demoCardLine: 'Escanea para unirte',
  demoA11y: 'Una breve demo de LEFT: crear un evento, invitar con un código QR, hacer fotos y ver al final las fotos de todos reveladas juntas.',
};
