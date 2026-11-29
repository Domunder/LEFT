/**
 * 20's language picker — **a wheel in a native iOS sheet** (2026-11-28, the
 * user, replacing the system's action sheet: "a spinning one, as for the
 * time, with the language together with the country's flag"). Root route
 * `language-sheet` (`presentation: 'formSheet'`, as tall as its content, with
 * a grabber — set in the root layout).
 *
 * One column: "Same as phone", then the five languages, each with its flag.
 * The choice is staged and applied on Done. Changing the language remounts
 * the root Stack (it is keyed on the language), so the sheet is closed first
 * and the change made a moment later.
 *
 * No `flex: 1` on the root: the sheet measures this view to size itself.
 * `collapsable={false}` on the root and the head is load-bearing — see
 * `time-sheet.tsx`.
 */

import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PillButton } from '@/components/ui/pill-button';
import { Display } from '@/components/ui/typography';
import { Wheel } from '@/components/ui/wheel';
import { LanguageSheet as T, Spacing, Wheel as WheelToken } from '@/constants/theme';
import {
  getLanguageChoice,
  LANGUAGE_FLAGS,
  LANGUAGE_NAMES,
  LANGUAGES,
  setLanguage,
  t,
  type Language,
} from '@/i18n';

export default function LanguageSheetScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  // Null is "same as the phone", the first row.
  const choices: (Language | null)[] = [null, ...LANGUAGES];
  const [index, setIndex] = useState(() => Math.max(0, choices.indexOf(getLanguageChoice())));

  function done() {
    const next = choices[index] ?? null;
    router.back();
    // After the sheet has gone: the change remounts every screen under it.
    if (next !== getLanguageChoice()) setTimeout(() => setLanguage(next), T.applyAfterMs);
  }

  return (
    <View
      collapsable={false}
      style={[styles.root, { width, paddingBottom: insets.bottom + T.paddingBottom }]}>
      <View collapsable={false} style={styles.head}>
        <Display size="xs">{t('settings.languageRow')}</Display>
      </View>

      <View style={styles.wheel}>
        <View style={styles.band} pointerEvents="none" />
        <Wheel
          items={choices.map((code) => ({
            key: code ?? 'system',
            label: code ? `${LANGUAGE_FLAGS[code]}  ${LANGUAGE_NAMES[code]}` : `🌐  ${t('settings.languageSystem')}`,
          }))}
          index={index}
          onIndexChange={setIndex}
          accessibilityLabel={t('settings.languageRow')}
          style={styles.column}
        />
      </View>

      <PillButton label={t('common.done')} onPress={done} style={styles.cta} />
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
  wheel: {
    height: WheelToken.itemHeight * WheelToken.visibleCount,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // One wide column: a flag and a name need more room than two digits.
  column: {
    width: T.columnWidth,
  },
  band: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: (WheelToken.itemHeight * (WheelToken.visibleCount - 1)) / 2,
    height: WheelToken.itemHeight,
    borderRadius: WheelToken.band.radius,
    backgroundColor: WheelToken.band.bg,
  },
  cta: {
    marginTop: T.ctaTop,
  },
});
