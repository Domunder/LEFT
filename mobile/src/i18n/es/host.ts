import type { host as source } from '../en/host';
import type { Translation } from '../types';

export const host: Translation<typeof source> = {
  closeToCamera: 'Cerrar, volver a la cámara',
  closeToGroup: 'Cerrar, volver a tu grupo',
  closeToMoments: 'Cerrar, volver a tus momentos',
  inviteHeadline: 'Invita a tu *grupo.*',
  inviteSubWaiting:
    'Enséñales el QR o envíales el enlace:\npueden unirse antes de que empiece o durante.',
  inviteSubCamera:
    'Enséñales el QR o envíales el enlace:\npueden unirse mientras el carrete está en marcha.',
  inviteSubHost:
    'Enséñales el QR o envíales el enlace:\ncuando estén dentro, podrás abrir las cámaras.',
  shareLink: 'Enviar enlace',
  saveQr: 'Guardar QR',
  printCard: 'Imprimir una tarjeta de invitación',
  savePermission: 'Permite el acceso a las fotos en Ajustes para guardar el código.',
  saved: 'Guardado en tus fotos.',
  saveFailed: 'No se ha podido guardar el código.',
  signInForInvite: 'Inicia sesión para ver la invitación de este evento.',
  seeWhoJoined: 'Ver quién se ha unido',
  inviteMessage:
    'Únete a «{name}» en LEFT: un número limitado de fotos por persona, reveladas todas juntas al terminar.\n\n{url}\n\nCódigo: {code}',

  showQr: 'Mostrar el código QR de invitación',
  groupHeadline: {
    one: '*{count}*/{capacity} personas\nen el grupo.',
    other: '*{count}*/{capacity} personas\nen el grupo.',
  },
  loadingGroup: 'Cargando tu grupo…',
  groupLoadFailed: 'No se ha podido cargar tu grupo.\nComprueba tu conexión e inténtalo de nuevo.',
  waitingForMembers: 'Esperando a los invitados…',
  joinedBadge: '{count}/{capacity} dentro',
  joinedBadgeUnlimited: '{count} dentro',
  groupFull: 'El grupo está lleno',
  spotsLeft: { one: 'Queda {count} plaza', other: 'Quedan {count} plazas' },
  alreadyEnded: 'Este evento ya ha terminado.',
  startFailed: 'No se ha podido iniciar el evento. Comprueba tu conexión e inténtalo de nuevo.',
  startTitle: '¿Iniciar el evento?',
  startBody: 'A partir de ahora todos pueden hacer fotos. No se puede deshacer.',
  startBodyMissions:
    'A partir de ahora todos pueden hacer fotos. Las misiones se reparten y ya no se pueden cambiar, y los invitados ya no pueden cambiar su nombre.',
  notYet: 'Aún no',
  start: 'Iniciar',
  starting: 'Iniciando…',
  startEvent: 'Iniciar el evento',
  startsAuto: 'Empieza automáticamente {until}',
  startNow: 'Iniciar ahora',

  coverFailed: 'No se ha podido cambiar la imagen',
  coverHeadline: 'Tu *invitación.*',
  coverBody: 'Esto es lo que ven tus invitados al abrir el enlace.',
  momentLoadFailed: 'No se ha podido cargar este momento.',
  saving: 'Guardando…',

  purchaseUnsettled: 'Tu compra aún no se ha confirmado',
  eventNotCreated: 'No se ha creado el evento',
  momentDeleted: 'Este momento se ha eliminado.',
  nameLength: 'Un nombre tiene entre 1 y {max} caracteres.',
  onlyHostRename: 'Solo el anfitrión puede cambiar el nombre de este momento.',
  onlyHostDelete: 'Solo el anfitrión puede eliminar este momento.',

  // 1.3.0 · event settings
  settingsTitle: 'Ajustes del evento',
  settingsDates: 'Inicio y fin',
  settingsPlanValue: 'Hasta {count} personas · {roll} fotos',
  settingsPlanValueUnlimited: 'Invitados ilimitados · {roll} fotos',
  settingsFixedNote: 'El look, el modo de revelado y el inicio automático quedan fijos una vez empieza el evento.',
  settingsLook: 'Look',
  settingsPlan: 'Grupo y carrete',
  settingsPlanSave: 'Guardar',
  settingsPlanUpgrade: 'Mejorar · {price}',
  settingsName: 'Nombre',
  settingsEndOver: 'El evento ha terminado.',
  settingsReveal: 'Las fotos se ven',
  settingsInvitation: 'Imagen de la invitación',

  // 1.3.0 · the guest book switch
  settingsGuestbook: 'Libro de visitas',
  /** Photo privacy: the switch, and the line under the list for each state. */
  settingsPhotoAccess: 'Los invitados ven todas las fotos',
  settingsPhotoAccessEveryone: 'Tras el revelado, cada invitado ve las fotos de todos.',
  settingsPhotoAccessHost: 'Solo tú ves todas las fotos. Cada invitado ve solo las suyas.',
};
