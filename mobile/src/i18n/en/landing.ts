import type { Namespace } from '../types';

export const landing = {
  joinGroup: 'Join a Group',
  // The first marked run links to the Terms, the second to the Privacy Policy.
  finePrint: 'By continuing you agree to our *Terms* and *Privacy Policy*',

  // The demo phone on Landing (2026-11-30). Its screens use the app's own strings;
  // these are the event's name, the three chapters above the phone and the card's line.
  demoName: 'Lena & Tom',
  demoScan: 'Scan',
  demoShoot: 'Shoot',
  demoDevelop: 'Develop',
  // On the printed invitation, under the QR code
  demoCardLine: 'Scan to join',
  demoA11y: 'A short demo of LEFT: create an event, invite with a QR code, take photos, and see everyone’s photos developed together at the end.',
} satisfies Namespace;
