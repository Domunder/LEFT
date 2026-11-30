/**
 * "Have a code?" — a creator's code, typed on 05.1 (2026-11-30), in a native
 * iOS sheet: root route `code-sheet` (`presentation: 'formSheet'`, as tall as
 * its content), like `name-sheet`. A sheet and not a field on 05.1: that
 * screen is the densest in the flow and its foot is where the keyboard is.
 *
 * The server decides (`check_creator_code()`): a code that is unknown,
 * switched off or past its end is answered the same way. An accepted code goes
 * back to 05.1 through `lib/code-request.ts`; nothing is stored here.
 *
 * No `flex: 1` on the root: the sheet measures this view to size itself
 * (see `time-sheet.tsx`).
 */

import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PillButton } from '@/components/ui/pill-button';
import { TextField } from '@/components/ui/text-field';
import { Caption, Display } from '@/components/ui/typography';
import { Colors, NameSheet as T, Spacing } from '@/constants/theme';
import { t } from '@/i18n';
import { messageFor } from '@/lib/auth-errors';
import { pendingCodeRequest } from '@/lib/code-request';
import { haptic } from '@/lib/haptics';
import { checkCreatorCode } from '@/lib/tiers';

/** As long as the server's check allows (`creator_codes_code_check`). */
const MAX_CODE_LENGTH = 20;

type Phase = { kind: 'idle' } | { kind: 'checking' } | { kind: 'error'; message: string };

export default function CodeSheetScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const [code, setCode] = useState('');
  const [phase, setPhase] = useState<Phase>({ kind: 'idle' });

  const busy = phase.kind === 'checking';
  const trimmed = code.trim();

  async function apply() {
    if (!trimmed || busy) return;
    setPhase({ kind: 'checking' });
    try {
      const found = await checkCreatorCode(trimmed);
      if (!found) {
        setPhase({ kind: 'error', message: t('onboarding.codeInvalid') });
        return;
      }
      haptic.success();
      pendingCodeRequest()?.onDone(found);
      router.back();
    } catch (e) {
      setPhase({ kind: 'error', message: messageFor(e) });
    }
  }

  return (
    <View
      collapsable={false}
      style={[styles.root, { width, paddingBottom: insets.bottom + T.paddingBottom }]}>
      <View collapsable={false} style={styles.head}>
        <Display size="xs">{t('onboarding.codeTitle')}</Display>
        <Caption color={Colors.textMuted} style={styles.hint}>
          {t('onboarding.codeHint')}
        </Caption>
      </View>

      <TextField
        label={t('onboarding.codeLabel')}
        value={code}
        onChangeText={(next) => {
          setCode(next.toUpperCase());
          if (phase.kind === 'error') setPhase({ kind: 'idle' });
        }}
        serif={false}
        autoFocus
        autoCapitalize="characters"
        autoCorrect={false}
        autoComplete="off"
        returnKeyType="done"
        maxLength={MAX_CODE_LENGTH}
        onSubmitEditing={() => void apply()}
      />

      {phase.kind === 'error' ? (
        <Caption color={Colors.gold} style={styles.note}>
          {phase.message}
        </Caption>
      ) : null}

      <PillButton
        label={busy ? t('onboarding.codeChecking') : t('onboarding.codeApply')}
        disabled={!trimmed || busy}
        onPress={() => void apply()}
        style={styles.cta}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    paddingTop: T.paddingTop,
    paddingHorizontal: Spacing.screenX,
  },
  head: {
    alignItems: 'center',
    marginBottom: T.headGap,
  },
  hint: {
    textAlign: 'center',
    marginTop: T.hintTop,
  },
  note: {
    textAlign: 'center',
    marginTop: T.noteTop,
  },
  cta: {
    marginTop: T.ctaTop,
  },
});
