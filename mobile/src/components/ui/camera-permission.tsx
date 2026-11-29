/**
 * The one screen for "LEFT may not use the camera yet" (2026-11-29, the user:
 * every plain "camera is off" state should be the allow-camera screen).
 *
 * Two cases, one picture:
 *  - the phone has never been asked: the button raises the system's dialog;
 *  - it was refused: the dialog will not come again, so the button opens
 *    Settings and the line says so.
 *
 * Used by 13, the polaroid camera and 08's scanner. Without an event (the
 * scanner) the mock shows a sample one.
 */

import { Linking } from 'react-native';

import { CameraMock } from '@/components/ui/camera-mock';
import { PermissionPrimer } from '@/components/ui/permission-primer';
import { DEFAULT_LOOK } from '@/constants/looks';
import { t } from '@/i18n';
import type { FilmLook } from '@/lib/events';
import type { RollSize } from '@/lib/roll';

const PHOTO = require('@/assets/images/landing/mountains.jpg');
const SAMPLE_ROLL: RollSize = 24;

type CameraPermissionProps = {
  /** The system can still be asked; false once it was refused. */
  canAsk: boolean;
  onAsk: () => void;
  closeLabel: string;
  onClose: () => void;
  /** What the camera is for here: photos, or reading an invite's code. */
  purpose?: 'photos' | 'scan';
  /** The event the camera belongs to, for the mock. */
  event?: { name: string; look: FilmLook; rollSize: RollSize };
};

export function CameraPermission({
  canAsk,
  onAsk,
  closeLabel,
  onClose,
  purpose = 'photos',
  event,
}: CameraPermissionProps) {
  const scan = purpose === 'scan';

  return (
    <PermissionPrimer
      headline={scan ? t('guest.scanPermissionHeadline') : t('camera.primerHeadline')}
      body={
        canAsk
          ? scan
            ? t('guest.scanPermissionBody')
            : t('camera.primerBody')
          : scan
            ? t('guest.scanCameraOff')
            : t('camera.permissionOffBody')
      }
      allowLabel={canAsk ? t('camera.allowCamera') : t('common.openSettings')}
      allowIcon={canAsk ? 'camera' : 'settings'}
      onAllow={() => (canAsk ? onAsk() : void Linking.openSettings())}
      closeLabel={closeLabel}
      onClose={onClose}>
      <CameraMock
        look={event?.look ?? DEFAULT_LOOK}
        source={PHOTO}
        name={event?.name ?? t('auth.pushMockEvent')}
        rollSize={event ? event.rollSize : SAMPLE_ROLL}
        clicks={3}
      />
    </PermissionPrimer>
  );
}
