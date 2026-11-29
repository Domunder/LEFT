/**
 * "Your name" — changing it from 20 (1.3.0, 2026-11-29, the user), in a
 * native iOS sheet: root route `name-sheet` (`presentation: 'formSheet'`, as
 * tall as its content). Opened by a tap on 20's profile card.
 *
 * Saving writes the account (`setDisplayName`) and then every roster the
 * person is on (`set_my_display_name()`), so the moments they are already in
 * show the new name too — a name used to be fixed per event at joining.
 *
 * Guests too (2026-11-29, the user): an anonymous account has the name it
 * gave on 11 in its metadata, and `set_my_display_name()` accepts it.
 *
 * No `flex: 1` on the root: the sheet measures this view to size itself
 * (see `time-sheet.tsx`).
 */

import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PillButton } from '@/components/ui/pill-button';
import { TextField } from '@/components/ui/text-field';
import { Caption, Display } from '@/components/ui/typography';
import { Colors, NameSheet as T, Spacing } from '@/constants/theme';
import { t } from '@/i18n';
import { changeDisplayName, getSession, MAX_NAME_LENGTH, resolveDisplayName } from '@/lib/auth';
import { messageFor } from '@/lib/auth-errors';

type Phase = { kind: 'idle' } | { kind: 'saving' } | { kind: 'error'; message: string };

export default function NameSheetScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const [current, setCurrent] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [phase, setPhase] = useState<Phase>({ kind: 'idle' });

  useEffect(() => {
    let cancelled = false;
    getSession()
      .then((session) => {
        if (cancelled || !session) return;
        const known = resolveDisplayName(session.user) ?? '';
        setCurrent(known);
        setName(known);
      })
      .catch(() => {
        // The field stays empty; a name can still be typed and saved.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const busy = phase.kind === 'saving';
  const trimmed = name.trim();
  const changed = trimmed.length > 0 && trimmed !== current;

  async function save() {
    if (!changed || busy) return;
    setPhase({ kind: 'saving' });
    try {
      await changeDisplayName(trimmed);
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
        <Display size="xs">{t('settings.nameTitle')}</Display>
        <Caption color={Colors.textMuted} style={styles.hint}>
          {t('settings.nameHint')}
        </Caption>
      </View>

      <TextField
        label={t('auth.nameLabel')}
        value={name}
        onChangeText={setName}
        serif={false}
        autoFocus
        autoCapitalize="words"
        autoComplete="name"
        returnKeyType="done"
        maxLength={MAX_NAME_LENGTH}
        onSubmitEditing={() => void save()}
      />

      {phase.kind === 'error' ? (
        <Caption color={Colors.gold} style={styles.note}>
          {phase.message}
        </Caption>
      ) : null}

      <PillButton
        label={busy ? t('auth.working') : t('common.save')}
        disabled={!changed || busy}
        onPress={() => void save()}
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
