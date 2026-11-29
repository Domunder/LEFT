import type { landing as source } from '../en/landing';
import type { Translation } from '../types';

export const landing: Translation<typeof source> = {
  headline: 'Plus qu’un seul\n*moment ?*',
  subcopy: 'Photos limitées pour chacun. Interdit de jeter un œil.\nDéveloppées ensemble à la fin.',
  joinGroup: 'Rejoindre un groupe',
  finePrint: 'En continuant, tu acceptes nos *Conditions* et notre *Politique de confidentialité*',

  // 1.3.0 · the moment's name in the phone
  showcaseName: 'Week-end à la neige',
};
