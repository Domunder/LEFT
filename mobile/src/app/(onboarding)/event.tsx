/**
 * 02 · Onboarding — Event
 *
 * "What's your event called?" — one field, and under it four suggestions that
 * fill it in ("Anna's wedding", "Anna's birthday", "Weekend trip", "Summer
 * party"). First screen that writes to the onboarding draft.
 *
 * **The event-type picker is gone** (2026-11-28, the user): the seven pills
 * that had to be answered before the name field even appeared. The server
 * still wants a type (`create_event()`, and the mission library is matched to
 * it), so a suggestion carries one — wedding, birthday, trip, party — and a
 * name typed freely is `other`. The type follows the last suggestion tapped,
 * also when its text is edited afterwards.
 *
 * Neither the ambient glow nor the step dots are rendered here; both live in
 * (onboarding)/_layout.tsx so they can travel between screens. `useGlow` and
 * `useStep` just claim this screen's place in each arc.
 */

import type { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';

import { ChoicePillButton } from '@/components/ui/choice-pill';
import { PillButton } from '@/components/ui/pill-button';
import { Rise } from '@/components/ui/rise';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { TextField } from '@/components/ui/text-field';
import { em } from '@/components/ui/rich';
import { Display } from '@/components/ui/typography';
import { placeholderFor } from '@/constants/event-types';
import { EventName, Spacing } from '@/constants/theme';
import { t, type TKey } from '@/i18n';
import { getSession, resolveDisplayName } from '@/lib/auth';
import type { EventType } from '@/lib/events';
import { haptic } from '@/lib/haptics';
import { useGlow, useOnboarding, useStep } from '@/lib/onboarding-draft';

type Suggestion = {
  type: EventType;
  icon: React.ComponentProps<typeof Feather>['name'];
  /** With the host's first name in it, when there is one to use. */
  named?: TKey;
  plain: TKey;
};

const SUGGESTIONS: readonly Suggestion[] = [
  { type: 'wedding', icon: 'heart', named: 'onboarding.suggestWedding', plain: 'onboarding.suggestWeddingNoName' },
  { type: 'birthday', icon: 'gift', named: 'onboarding.suggestBirthday', plain: 'onboarding.suggestBirthdayNoName' },
  { type: 'trip', icon: 'send', plain: 'onboarding.suggestTrip' },
  { type: 'party', icon: 'music', plain: 'onboarding.suggestParty' },
];

export default function EventScreen() {
  const router = useRouter();
  const { draft, patch } = useOnboarding();
  useGlow('event');
  useStep(1);

  const [eventType, setEventType] = useState<EventType>(draft.eventType ?? 'other');
  const [filmName, setFilmName] = useState(draft.filmName ?? '');
  /** The host's first name, for "Anna's wedding". Null until read, or without one. */
  const [firstName, setFirstName] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getSession()
      .then((session) => {
        const name = session?.user ? resolveDisplayName(session.user) : null;
        const first = name?.split(/\s+/)[0] ?? null;
        if (!cancelled && first) setFirstName(first);
      })
      .catch(() => {
        // The suggestions simply stay without a name.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const trimmedName = filmName.trim();
  // The film is never untitled; the placeholder is a hint, not a default.
  const canContinue = trimmedName.length > 0;

  const suggestions = SUGGESTIONS.map((item) => ({
    ...item,
    label: item.named && firstName ? t(item.named, { name: firstName }) : t(item.plain),
  }));

  function handleContinue() {
    if (!trimmedName) return;
    patch({ eventType, filmName: trimmedName });
    router.push('/(onboarding)/look');
  }

  return (
    <Screen transparent>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          {/*
            A user who has just signed in is *replaced* onto this screen, so
            there is nothing behind it — back goes to the library instead of
            doing nothing. Reached from the library's plus button it has real
            history and behaves normally.
          */}
          <ScreenHeader style={styles.header} backFallback="/(library)/films" />

          <Rise>
            <Display size="xl" style={styles.headline}>
              {em(t('onboarding.eventHeadline'))}
            </Display>
          </Rise>

          <Rise index={1}>
            <TextField
              accessibilityLabel={t('onboarding.eventNameLabel')}
              value={filmName}
              onChangeText={setFilmName}
              placeholder={placeholderFor(undefined)}
              returnKeyType="done"
              onSubmitEditing={handleContinue}
              maxLength={120}
            />
          </Rise>

          <Rise index={2} style={styles.suggestions}>
            <View style={styles.pills}>
              {suggestions.map((item) => (
                <ChoicePillButton
                  key={item.type}
                  label={item.label}
                  icon={item.icon}
                  selected={trimmedName === item.label}
                  onPress={() => {
                    haptic.select();
                    setEventType(item.type);
                    setFilmName(item.label);
                  }}
                />
              ))}
            </View>
          </Rise>

          <PillButton
            label={t('common.continue')}
            icon="arrow-right"
            disabled={!canContinue}
            onPress={handleContinue}
            style={styles.cta}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    paddingBottom: Spacing.screenBottom,
  },
  header: {
    marginBottom: 52,
  },
  headline: {
    textAlign: 'center',
    marginBottom: 44,
  },
  // Takes the slack so the CTA sits at the bottom, as in the design.
  suggestions: {
    marginTop: EventName.suggestionsTop,
    flexGrow: 1,
  },
  pills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: EventName.gap,
  },
  cta: {
    marginTop: 20,
  },
});
