import type { library as source } from '../en/library';
import type { Translation } from '../types';

export const library: Translation<typeof source> = {
  title: 'Momentos',
  settings: 'Ajustes',
  joinGroup: 'Unirse a un grupo',
  startMoment: 'Empezar un momento',
  loadFailed: 'No se han podido cargar tus momentos.\nComprueba tu conexión e inténtalo de nuevo.',
  sectionDeveloped: 'Revelados',
  more: 'Más',
  sample: 'Ejemplo',

  startHeadline: 'Empieza tu\n*momento*',
  startBody: 'Fotos limitadas para cada uno. No se ve nada\nhasta que se revela el carrete.',

  statusNotStarted: 'Sin empezar',
  statusDeveloped: 'Revelado',
  statusLive: 'En directo',
  statusTimeLeft: 'quedan {time}',

  heroUnlimitedRoll: 'carrete ilimitado',
  heroPhotosEach: 'fotos por persona',
  heroJoined: 'en el grupo',
  heroPhotos: { one: 'foto', other: 'fotos' },
  heroPeople: { one: 'persona', other: 'personas' },
  heroShotsLeft: { one: 'foto restante', other: 'fotos restantes' },
  heroUntilDevelops: 'para el revelado',
  heroUntilDevelopsA11y: '{time} para el revelado. Ver cómo va el carrete',
  heroA11y: '{title}, {status}',
  inviteAndStart: 'Invitar y empezar',
  open: 'Abrir',
  openAlbum: 'Abrir álbum',
  openCamera: 'Abrir cámara',
  seeYourFilm: 'Ver tu carrete',

  rowA11y: '{title}. {when}. {photos}, {people}.',
  rowSampleA11y: '{title}. {when}. {photos}, {people}. Se muestran imágenes de ejemplo.',

  menuDelete: "Eliminar evento",
  menuRemove: 'Quitar de Momentos',
  deleteTitle: '¿Eliminar «{name}»?',
  deletePhotosForYou: {
    one: 'Se elimina {count} foto para ti.',
    other: 'Se eliminan las {count} fotos para ti.',
  },
  deletePhotosForAll: {
    one: 'Se elimina {count} foto para las {people} personas.',
    other: 'Se eliminan las {count} fotos para las {people} personas.',
  },
  deleteEmptyForYou: 'El momento se elimina para ti.',
  deleteEmptyForAll: 'El momento se elimina para las {people} personas.',
  deleteNoUndo: 'Esto no se puede deshacer.',
  deleteNoRefund: 'Tu compra no se reembolsa.',
  deleteFailed: 'No se ha podido eliminar el momento',
  removeTitle: '¿Quitar «{name}»?',
  removeBody:
    'Desaparece de tus Momentos en este móvil. Tus fotos se quedan en el grupo y, con el enlace de invitación, vuelve a aparecer.',
  removeFailed: 'No se ha podido quitar el momento',

  goBack: 'Atrás',
  dismissNotification: 'Cerrar notificación',

  // 1.3.0 · event settings
  menuSettings: 'Ajustes del evento',
  // 1.3.0 · Moments as a table: camera cards, piles of prints, the sample album
  join: "Unirse",
  cardLive: "En curso · {time}",
  cardStarts: "Empieza {until}",
  cardPeople: {one: "{count} persona",other: "{count} personas"},
  cardJoined: "{count} dentro",
  cardRoll: {one: "{count} foto por persona",other: "{count} fotos por persona"},
  pilePhotos: {one: "{count} foto",other: "{count} fotos"},
  pileA11y: "{title}. {meta}. Pasa las copias o abre el álbum.",
  sampleName: "Boda de Lena y Tom",
  sampleNote: "Un álbum de ejemplo. El tuyo estará aquí cuando se revele tu primer momento.",
  startShort: "Fotos limitadas para cada uno. Ocultas hasta el revelado.",
  sectionActive: "Activos",
  newPile: "Nuevo momento",
  newPileMeta: "Crea uno",
  cardLeft: "{count} restantes",
};
