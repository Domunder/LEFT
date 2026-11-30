/**
 * 01 Landing's drawing, shared by two screens (2026-11-29, the user: a guest
 * from the App Clip who taps "new moment" must see "the exact same login
 * screen as normal"):
 *
 *  - `app/index.tsx` — the app's entry, which *signs in* with a provider;
 *  - `app/(auth)/create.tsx` — the guest's gate to hosting, which *links* the
 *    provider to the guest's own account (`linkIdentity()`), so everything
 *    they shot as a guest stays theirs.
 *
 * The screens own what a tap does; this owns how it looks: an iPhone
 * that walks through LEFT by itself (`LandingDemo`), Google and Apple, "Join a group", the fine print. `onBack` adds a back button to the
 * header — the gate is pushed from Moments, so going back is a real answer.
 */

import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { AuthButton } from '@/components/ui/auth-button';
import { AmbientGlow } from '@/components/ui/ambient-glow';
import { CircleIconButton } from '@/components/ui/circle-back-button';
import { LandingDemo } from '@/components/ui/landing-demo';
import { PillButton } from '@/components/ui/pill-button';
import { Screen } from '@/components/ui/screen';
import { Caption } from '@/components/ui/typography';
import {
  AuthButton as AuthButtonToken,
  Colors,
  LandingHeader,
  LandingPanel,
  LandingDemo as PhoneTokens,
  Spacing,
} from '@/constants/theme';
import { t } from '@/i18n';
import { NATIVE_AUTH_UNAVAILABLE, SHOWS_APPLE } from '@/lib/auth';

export type LandingProvider = 'google' | 'apple';

export type LandingPhase =
  | { kind: 'idle' }
  | { kind: 'signingIn'; provider: LandingProvider }
  | { kind: 'error'; message: string };

type Props = {
  phase: LandingPhase;
  onProvider: (provider: LandingProvider) => void;
  /** The header's back button; none on the app's entry. */
  onBack?: () => void;
  /** Expo Go's anonymous way in (`app/index.tsx`); dev builds only. */
  onDevSkip?: () => void;
};

export function LandingView({ phase, onProvider, onBack, onDevSkip }: Props) {
  const router = useRouter();
  const busy = phase.kind === 'signingIn';

  // Where the phone stands: from under the header to a little behind the copy.
  const { width } = useWindowDimensions();
  const [headerBottom, setHeaderBottom] = useState<number | null>(null);
  const [panelTop, setPanelTop] = useState<number | null>(null);
  const stageTop = headerBottom !== null ? headerBottom + PhoneTokens.marginY : 0;
  const stageHeight = panelTop !== null ? panelTop - PhoneTokens.gapBottom - stageTop : 0;
  const stage =
    headerBottom !== null && stageHeight > 0 ? { top: stageTop, height: stageHeight } : null;

  return (
    <Screen padded={false} edges={[]}>
      <AmbientGlow preset={PhoneTokens.glow} />

      {/*
        The design's grain overlay (feTurbulence at 3.5%) is deliberately not
        rendered: on device it read as noise in the upper area rather than as
        film texture. GrainOverlay is kept in components/ui for later.
      */}

      {/*
        Brand, and — on the guest's gate only — the way back. The artboard's
        "Sign in" circle stays gone: the providers are on the panel.
      */}
      <View
        style={styles.header}
        onLayout={(e) => setHeaderBottom(e.nativeEvent.layout.y + e.nativeEvent.layout.height)}>
        {/* No logo and wordmark (2026-11-30, the user): the phone has the room. */}
        {onBack ? (
          <CircleIconButton
            icon="x"
            accessibilityLabel={t('common.close')}
            onPress={onBack}
            disabled={busy}
          />
        ) : null}
      </View>

      {/*
        The whole phone, between the header and the buttons. Placed once both
        are measured, which is also when it comes in.
      */}
      {stage ? (
        <View style={[styles.stage, { top: stage.top }]} pointerEvents="box-none">
          <LandingDemo width={width} height={stage.height} />
        </View>
      ) : null}

      {/* No headline and no subcopy (2026-11-30, the user): the phone explains it. */}
      <View style={styles.panel} onLayout={(e) => setPanelTop(e.nativeEvent.layout.y)}>
        <View style={styles.providers}>
          <AuthButton
            label="Google"
            icon="google"
            onPress={() => onProvider('google')}
            disabled={NATIVE_AUTH_UNAVAILABLE || busy}
            busy={phase.kind === 'signingIn' && phase.provider === 'google'}
          />
          {SHOWS_APPLE && (
            <AuthButton
              label="Apple"
              icon="apple"
              onPress={() => onProvider('apple')}
              disabled={NATIVE_AUTH_UNAVAILABLE || busy}
              busy={phase.kind === 'signingIn' && phase.provider === 'apple'}
            />
          )}
        </View>

        {/*
          Joining needs no account, so it is never disabled — a guest whose host
          sent them a link can get in on a build where the providers cannot work.
        */}
        <PillButton
          label={t('landing.joinGroup')}
          icon="users"
          variant="glass"
          onPress={() => router.push('/(modals)/join')}
          style={styles.joinCta}
        />

        {phase.kind === 'error' ? (
          <Caption color={Colors.gold} style={styles.note}>
            {phase.message}
          </Caption>
        ) : NATIVE_AUTH_UNAVAILABLE ? (
          <Caption style={styles.note}>
            {'Google and Apple sign-in need a development build — see docs/social-sign-in.md.'}
          </Caption>
        ) : null}

        {/* See `handleDevSkip` in app/index.tsx — this signs in anonymously *for real*. */}
        {__DEV__ && NATIVE_AUTH_UNAVAILABLE && onDevSkip && (
          <PillButton
            label={busy ? t('auth.working') : 'Skip sign-in (dev)'}
            variant="secondary"
            disabled={busy}
            onPress={onDevSkip}
            style={styles.devSkip}
          />
        )}

        <Caption style={styles.finePrint}>
          {/* The first marked run is the Terms link, the second the Privacy Policy. */}
          {t('landing.finePrint')
            .split('*')
            .map((part, index) =>
              index % 2 === 1 ? (
                <Text
                  key={index}
                  style={styles.link}
                  onPress={() => router.push(index === 1 ? '/(legal)/terms' : '/(legal)/privacy')}>
                  {part}
                </Text>
              ) : (
                part
              )
            )}
        </Caption>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingTop: LandingHeader.paddingTop,
    paddingHorizontal: LandingHeader.paddingX,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  stage: {
    position: 'absolute',
    left: 0,
    right: 0,
  },
  panel: {
    position: 'absolute',
    left: LandingPanel.inset,
    right: LandingPanel.inset,
    bottom: LandingPanel.bottom,
  },
  providers: {
    flexDirection: 'row',
    gap: AuthButtonToken.rowGap,
    marginBottom: LandingPanel.ctaGap,
  },
  joinCta: {
    marginBottom: LandingPanel.actionsGap,
  },
  note: {
    textAlign: 'center',
    marginBottom: LandingPanel.noteGap,
  },
  devSkip: {
    marginBottom: Spacing.md,
  },
  finePrint: {
    textAlign: 'center',
  },
  link: {
    color: Colors.link,
    textDecorationLine: 'underline',
  },
});
