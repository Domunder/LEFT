import type { landing as source } from '../en/landing';
import type { Translation } from '../types';

export const landing: Translation<typeof source> = {
  headline: '¿Solo queda\n*un momento?*',
  subcopy: 'Fotos limitadas para cada uno. Sin espiar.\nReveladas juntas al terminar.',
  joinGroup: 'Unirse a un grupo',
  finePrint: 'Al continuar aceptas nuestros *Términos* y la *Política de privacidad*',

  // 1.3.0 · the moment's name in the phone
  showcaseName: 'Escapada de invierno',
};
