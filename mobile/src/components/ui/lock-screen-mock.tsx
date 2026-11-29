/**
 * A Lock Screen with LEFT's notifications on it — the display of the phone on
 * the notification screen (`app/notify.tsx`). Laid out on `PHONE_CANVAS`.
 *
 * The banners carry the texts the server really sends (`expo-push.ts`), and
 * arrive one after the other on a spring; under reduced motion they fade in.
 * Not glass: the whole display is scaled down inside `PhoneFrame`, and a blur
 * does not scale with it.
 */

import { Image } from 'expo-image';
import { useEffect, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { LockScreenMock as T, NotificationPop as P } from '@/constants/theme';
import { FontFamily } from '@/constants/typography';
import { locale } from '@/i18n';

const WALLPAPER = require('@/assets/images/landing/mountains.jpg');
const APP_ICON = require('@/assets/images/icon.png');

export type MockNotification = {
  /** The bold line: the event's name, or "LEFT" when the push has no title. */
  title: string;
  body: string;
  /** "now", "2h ago". */
  when: string;
};

export function LockScreenMock({ notifications = [] }: { notifications?: MockNotification[] }) {
  const tag = locale();
  const date = useMemo(
    () =>
      new Intl.DateTimeFormat(tag, { weekday: 'short', day: 'numeric', month: 'short' }).format(
        new Date()
      ),
    [tag]
  );

  return (
    <View style={styles.root}>
      <Image source={WALLPAPER} style={StyleSheet.absoluteFill} contentFit="cover" />
      <View style={[StyleSheet.absoluteFill, styles.dim]} />

      <Text style={styles.date}>{date}</Text>
      <Text style={styles.time}>{T.time}</Text>

      <View style={styles.banners}>
        {notifications.map((notification, i) => (
          <Banner key={i} index={i} notification={notification} />
        ))}
      </View>
    </View>
  );
}

/**
 * The same banners at real size, for outside the phone: the notification
 * screen lays them over its stage, wider than the phone, so they stand out of
 * the display (2026-11-29, the user).
 */
export function NotificationBanners({ notifications }: { notifications: MockNotification[] }) {
  return (
    <View style={pop.root}>
      {notifications.map((notification, i) => (
        <Banner key={i} index={i} notification={notification} popped />
      ))}
    </View>
  );
}

function Banner({
  index,
  notification,
  popped = false,
}: {
  index: number;
  notification: MockNotification;
  popped?: boolean;
}) {
  const reduceMotion = useReducedMotion();
  /** 0 = not there yet, 1 = in place. */
  const arrived = useSharedValue(0);
  /** Popped banners only: 0 = the display's size, 1 = out in front of the phone. */
  const grown = useSharedValue(0);

  useEffect(() => {
    const delay = T.arrive.delayMs + index * T.arrive.staggerMs;
    arrived.value = withDelay(
      delay,
      reduceMotion
        ? withTiming(1, { duration: T.arrive.fadeMs, reduceMotion: ReduceMotion.Never })
        : withSpring(1, { ...T.arrive.spring, reduceMotion: ReduceMotion.Never })
    );
    if (!popped) return;
    grown.value = reduceMotion
      ? 1
      : withDelay(
          delay + P.growDelayMs,
          withSpring(1, { ...P.grow, reduceMotion: ReduceMotion.Never })
        );
  }, [arrived, grown, index, popped, reduceMotion]);

  const style = useAnimatedStyle(
    () => ({
      opacity: Math.min(1, arrived.value * T.arrive.fadeInBy),
      transform: reduceMotion
        ? []
        : [
            { translateY: (1 - arrived.value) * T.arrive.drop },
            {
              scale:
                (T.arrive.fromScale + (1 - T.arrive.fromScale) * arrived.value) *
                (popped ? P.fromScale + (1 - P.fromScale) * grown.value : 1),
            },
          ],
    }),
    [reduceMotion, popped]
  );

  return (
    <Animated.View style={[styles.banner, popped && pop.banner, style]}>
      <Image source={APP_ICON} style={[styles.icon, popped && pop.icon]} />
      <View style={styles.text}>
        <View style={styles.titleRow}>
          <Text style={[styles.title, popped && pop.title]} numberOfLines={1}>
            {notification.title}
          </Text>
          <Text style={[styles.when, popped && pop.when]}>{notification.when}</Text>
        </View>
        <Text style={[styles.body, popped && pop.body]} numberOfLines={2}>
          {notification.body}
        </Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: T.bg,
  },
  dim: {
    backgroundColor: T.dim,
  },
  date: {
    marginTop: T.dateTop,
    fontFamily: FontFamily.medium,
    fontSize: T.dateSize,
    color: T.text,
  },
  time: {
    fontFamily: FontFamily.semibold,
    fontSize: T.timeSize,
    lineHeight: T.timeSize * T.timeLeading,
    color: T.text,
    fontVariant: ['tabular-nums'],
  },
  banners: {
    alignSelf: 'stretch',
    marginTop: T.bannersTop,
    paddingHorizontal: T.bannersInset,
    gap: T.banner.gap,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: T.banner.iconGap,
    padding: T.banner.padding,
    borderRadius: T.banner.radius,
    backgroundColor: T.banner.bg,
  },
  icon: {
    width: T.banner.icon,
    height: T.banner.icon,
    borderRadius: T.banner.iconRadius,
  },
  text: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: T.banner.iconGap,
  },
  title: {
    flex: 1,
    fontFamily: FontFamily.semibold,
    fontSize: T.banner.titleSize,
    color: T.text,
  },
  when: {
    fontFamily: FontFamily.regular,
    fontSize: T.banner.whenSize,
    color: T.banner.whenColor,
  },
  body: {
    marginTop: T.banner.bodyTop,
    fontFamily: FontFamily.regular,
    fontSize: T.banner.bodySize,
    lineHeight: T.banner.bodySize * T.banner.bodyLeading,
    color: T.text,
  },
});

const pop = StyleSheet.create({
  root: {
    alignSelf: 'stretch',
    gap: P.gap,
    paddingHorizontal: P.inset,
  },
  banner: {
    gap: P.iconGap,
    padding: P.padding,
    borderRadius: P.radius,
    backgroundColor: P.bg,
    borderWidth: 1,
    borderColor: P.border,
    ...P.shadow,
  },
  icon: {
    width: P.icon,
    height: P.icon,
    borderRadius: P.iconRadius,
  },
  title: {
    fontSize: P.titleSize,
  },
  when: {
    fontSize: P.whenSize,
  },
  body: {
    fontSize: P.bodySize,
    lineHeight: P.bodySize * P.bodyLeading,
  },
});
