/**
 * The camera on the table — a moment that is not developed yet, as the wide
 * card at the top of Moments (2026-11-29, the user, from a mock: "the home
 * screen is a table with your camera and your prints on it, and everything on
 * it can be touched").
 *
 * The event's image drifts slowly behind it. On it: a glass pill with the
 * status (a button when the screen gives it somewhere to go), a second pill
 * of the same size top right — "17 left", "24 photos each" (the user,
 * 2026-11-29: the large counter did not match the other badges) — the name
 * and one line about the group.
 * The whole card is the button: there is no shutter on it (the user,
 * 2026-11-29, after seeing one bottom right).
 *
 * The same card stands in when nothing is running: `image` instead of
 * `cover`, no pill.
 *
 * Reduced motion: nothing drifts or pulses.
 */

import { Feather } from '@expo/vector-icons';
import { Image, type ImageSource } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { EventCoverImage } from './event-cover-image';
import { Glass } from './glass';
import { PressScale } from './press-scale';
import { Display } from './typography';
import { Colors, Press, Table } from '@/constants/theme';
import { Typography } from '@/constants/typography';
import { t } from '@/i18n';
import type { Event } from '@/lib/events';

const T = Table.card;
const SHADE = [...T.shade.colors] as [string, string, ...string[]];
const LOCATIONS = [...T.shade.locations] as [number, number, ...number[]];

/** How tall the card is at this width. */
export function tableCardHeight(width: number): number {
  return Math.min(T.maxHeight, Math.round(width * T.heightRatio));
}

type TableCardProps = {
  width: number;
  title: ReactNode;
  /** Spoken in place of the whole card. */
  accessibilityLabel: string;
  /** The event image, in its look … */
  cover?: Pick<Event, 'id' | 'cover' | 'look'>;
  /** … or any picture, for the card that starts a moment. */
  image?: ImageSource;
  /** The pill top left: "Live · 01d 23h" with a breathing dot, or "Not started". */
  status?: { label: string; live: boolean; onPress?: () => void; accessibilityLabel?: string };
  /** The pill top right: "17 left", "24 photos each". */
  corner?: string;
  /** Under the name: "18 people". */
  meta?: string;
  onPress: () => void;
  onLongPress?: () => void;
};

export function TableCard({
  width,
  title,
  accessibilityLabel,
  cover,
  image,
  status,
  corner,
  meta,
  onPress,
  onLongPress,
}: TableCardProps) {
  const reduceMotion = useReducedMotion();

  // One clock for everything that moves by itself: 0 → 1 → 0, slowly.
  const drift = useSharedValue(0);
  const breath = useSharedValue(0);
  useEffect(() => {
    if (reduceMotion) {
      drift.value = 0;
      breath.value = 0;
      return;
    }
    drift.value = withRepeat(
      withTiming(1, { duration: T.drift.ms, easing: Easing.inOut(Easing.sin) }),
      -1,
      true
    );
    breath.value = withRepeat(
      withTiming(1, { duration: T.pill.pulseMs / 2, easing: Easing.inOut(Easing.sin) }),
      -1,
      true
    );
  }, [drift, breath, reduceMotion]);

  const drifting = useAnimatedStyle(() => ({
    transform: [
      { scale: T.drift.from + (T.drift.to - T.drift.from) * drift.value },
      { translateX: -T.drift.travel * drift.value },
    ],
  }));
  const pulsing = useAnimatedStyle(() => ({
    opacity: 1 - (1 - T.pill.dotDim) * breath.value,
  }));

  const pill = status ? (
    <Glass radius={T.pill.height / 2} style={styles.pill}>
      <Animated.View
        style={[
          styles.dot,
          { backgroundColor: status.live ? Colors.green : Colors.gold },
          status.live ? pulsing : null,
        ]}
      />
      <Text style={styles.pillLabel} numberOfLines={1}>
        {status.label}
      </Text>
      {status.onPress ? (
        <Feather name="chevron-right" size={T.pill.chevron} color={Colors.textMuted} />
      ) : null}
    </Glass>
  ) : null;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityActions={onLongPress ? [{ name: 'longpress', label: t('library.more') }] : undefined}
      onAccessibilityAction={onLongPress}
      onPress={onPress}
      onLongPress={onLongPress}
      style={[styles.card, { width, height: tableCardHeight(width) }]}>
      <Animated.View style={[StyleSheet.absoluteFill, drifting]}>
        {cover ? (
          <EventCoverImage event={cover} />
        ) : image ? (
          <Image source={image} style={StyleSheet.absoluteFill} contentFit="cover" />
        ) : null}
      </Animated.View>
      <LinearGradient
        colors={SHADE}
        locations={LOCATIONS}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

      <View style={styles.top}>
        {status?.onPress ? (
          <PressScale
            accessibilityRole="button"
            accessibilityLabel={status.accessibilityLabel ?? status.label}
            scale={Press.cardScale}
            hitSlop={T.pill.hitSlop}
            onPress={status.onPress}>
            {pill}
          </PressScale>
        ) : (
          (pill ?? <View />)
        )}

        {corner ? (
          <Glass radius={T.pill.height / 2} style={styles.pill}>
            <Text style={styles.pillLabel} numberOfLines={1}>
              {corner}
            </Text>
          </Glass>
        ) : null}
      </View>

      <View style={styles.bottom}>
        <View style={styles.copy}>
          <Display size="xs" numberOfLines={2}>
            {title}
          </Display>
          {meta ? (
            <Text style={styles.meta} numberOfLines={1}>
              {meta}
            </Text>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: T.radius,
    overflow: 'hidden',
    backgroundColor: T.bg,
    justifyContent: 'space-between',
  },
  top: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    padding: T.inset,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: T.pill.gap,
    height: T.pill.height,
    paddingHorizontal: T.pill.paddingX,
  },
  dot: {
    width: T.pill.dot,
    height: T.pill.dot,
    borderRadius: T.pill.dot / 2,
  },
  pillLabel: {
    ...Typography.metaMd,
    color: Colors.text,
    fontVariant: ['tabular-nums'],
  },
  bottom: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: T.inset,
    paddingLeft: T.copyInset,
  },
  copy: {
    flex: 1,
    minWidth: 0,
  },
  meta: {
    ...Typography.metaMd,
    color: Colors.textMuted,
    marginTop: T.metaTop,
  },
});
