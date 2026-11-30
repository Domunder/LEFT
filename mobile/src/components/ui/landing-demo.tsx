/**
 * Landing's picture (2026-11-30, the user, after seeing another app's sign-up
 * screen: "sell the idea on the sign in screen"): **an iPhone that shows what
 * a guest does, by itself** — scan, shoot, develop — under the website's
 * chapter bar (a line filling under the running chapter, `Story.astro`'s
 * index). Three scenes in a loop, cross-fading:
 *
 *  1. scan    — a printed invitation with the QR code stands on the page
 *               first. The phone comes in from the bottom right and is
 *               **see-through**: its display shows the card lying behind it,
 *               exactly where it lies, through 08's scanner (dimmed around the
 *               window, brackets, then the check).
 *  2. shoot   — 13's layout (glass header and controls, zoom stops, shutter
 *               bar) taking two photos, the counter rolling down.
 *  3. develop — the gallery before the reveal (`DevelopingHero`, own photos
 *               sharp, everyone else's a smudge with a countdown), scrolling
 *               up; at zero the header becomes `AlbumHero` and the photos
 *               clear one after another.
 *
 * **The scenes are built from the app's own components** (the user: "should
 * look exactly as in the app"), with the website's wedding, "Lena & Tom".
 * A first version also walked through creating an event (05.1, the creation
 * animation, the invite sheet); the user cut it the same day: "less
 * complicated", "sell the idea better". Do not bring it back.
 *
 * It replaces the part-phone that "does nothing" (`landing-phone.tsx`,
 * deleted) and Landing's headline, subcopy and logo — and it brings back a
 * loop, which the user had thrown out on 2026-11-28 and now asked for again.
 *
 * Everything in the phone is laid out on `PhoneFrame`'s 402 pt canvas, so
 * sizes are real-screen sizes. Nothing is pressable; VoiceOver reads it as
 * one image — except the developed album, which a finger can scroll while it
 * rests (8 s; a touch holds the loop). The loop only advances while its
 * screen is focused. Reduced
 * motion: the phone stands still and shows the developed album.
 *
 * Not in the mock: the photo flying into the tile (`ShotFlight` measures the
 * window, and this is a scaled canvas), missions, the guest book row.
 */

import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useIsFocused } from 'expo-router';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { scheduleOnRN } from 'react-native-worklets';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Image as RNImage, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  ReduceMotion,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDecay,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { AlbumHero } from '@/components/ui/album-hero';
import { CircleIconButton } from '@/components/ui/circle-back-button';
import { DevelopingHero } from '@/components/ui/developing-hero';
import { Glass, GlassButton } from '@/components/ui/glass';
import { HiddenPhotoTile } from '@/components/ui/hidden-photo-tile';
import {
  PhoneFrame,
  PHONE_CANVAS,
  phoneHeightFor,
  phoneWidthFor,
} from '@/components/ui/phone-frame';
import { PhotoTile } from '@/components/ui/photo-tile';
import { QrCode } from '@/components/ui/qr-code';
import { em } from '@/components/ui/rich';
import { RollCounter } from '@/components/ui/roll-counter';
import { ShutterButton } from '@/components/ui/shutter-button';
import { Display, Label } from '@/components/ui/typography';
import { ZoomSelector } from '@/components/ui/zoom-selector';
import { DEMO_COVER, DEMO_PRINTS, DEMO_VIEWFINDER } from '@/constants/demo-wedding';
import {
  Album,
  Camera,
  Colors,
  JoinSheet,
  LandingDemo as T,
  PhoneFrame as FrameTokens,
  PhotoTile as PhotoTileTokens,
  Spacing,
  Springs,
} from '@/constants/theme';
import { Typography } from '@/constants/typography';
import { t } from '@/i18n';
import { countdownParts } from '@/lib/event-end';
import { inviteUrl } from '@/lib/invite';
import { clamp } from '@/lib/motion';

const SCENES = ['scan', 'camera', 'album'] as const;
type Scene = (typeof SCENES)[number];

/** The website's three chapters. */
const CHAPTERS = [
  { key: 'landing.demoScan', scene: 'scan' },
  { key: 'landing.demoShoot', scene: 'camera' },
  { key: 'landing.demoDevelop', scene: 'album' },
] as const satisfies readonly { key: string; scene: Scene }[];

const ZOOM_STOPS = [
  { label: '0.5×', zoom: 0.5 },
  { label: '1×', zoom: 1 },
  { label: '2×', zoom: 2 },
];

/** Canvas points per screen point inside a phone of width 1: the display's scale, inverted. */
const CANVAS_PER_PHONE = PHONE_CANVAS.width / FrameTokens.screenWidth;

function noop() {}

/**
 * The album page's measures on the canvas: how far it scrolls up by itself
 * (`travel`), and how far a finger may move it from there (`min`…`max`, the
 * list's bottom and its top).
 */
function albumScroll(windowHeight: number) {
  // The heroes size themselves from the window.
  const hero = Math.max(Album.hero.minHeight, Math.round(windowHeight * Album.hero.heightRatio));
  const travel = Math.max(0, hero - T.album.heroShown);
  const tileW =
    (PHONE_CANVAS.width - 2 * Album.gridPaddingX - (Album.columns - 1) * Album.gap) /
    Album.columns;
  const tileH = tileW / PhotoTileTokens.aspectRatio;
  const rows = Math.ceil(DEMO_PRINTS.length / Album.columns);
  // To the last row's bottom edge and no further: never the page behind the photos.
  const content = hero + rows * tileH + (rows - 1) * Album.gap;
  return {
    hero,
    tileW,
    tileH,
    travel,
    min: Math.min(0, PHONE_CANVAS.height - content) + travel,
    max: travel,
  };
}

/** A photo brought forward: which one, and where its tile stood on the canvas when tapped. */
type Zoomed = { index: number; x: number; y: number; closing: boolean };

type LandingDemoProps = {
  /** The room it has: from the top of the screen down to the buttons. */
  width: number;
  height: number;
};

export function LandingDemo({ width, height }: LandingDemoProps) {
  const reducedMotion = useReducedMotion();
  const focused = useIsFocused();
  const [step, setStep] = useState(0);
  const scene: Scene = SCENES[step % SCENES.length];

  /** 1 = the phone is out at the bottom right, 0 = in place. It starts out. */
  const away = useSharedValue(reducedMotion ? 0 : 1);
  /** The printed invitation's presence on the page. */
  const card = useSharedValue(0);

  // The developed album can be scrolled with a finger (the user): how far the
  // page has been moved from where it came to rest, in canvas points.
  const { height: windowHeight } = useWindowDimensions();
  const drag = useSharedValue(0);
  const dragStart = useSharedValue(0);
  const [scrollable, setScrollable] = useState(false);
  /** A finger on the album holds the loop; after it, the album stays a while longer. */
  const [hold, setHold] = useState<'none' | 'down' | 'released'>('none');
  /** A tapped photo, standing large over the album. */
  const [zoomed, setZoomed] = useState<Zoomed | null>(null);
  /** 1 while a photo is open — read by the pan when a finger comes down. */
  const zoomOpen = useSharedValue(0);
  /** This touch belongs to the open photo, not to the album behind it. */
  const onPhoto = useSharedValue(0);
  /** The open photo under the finger: its way from the middle, in canvas points. */
  const pull = useSharedValue(0);
  useEffect(() => {
    zoomOpen.value = zoomed ? 1 : 0;
  }, [zoomOpen, zoomed]);

  // The first time the phone is already out; later it has to leave first.
  const leaveMs = step === 0 ? 0 : T.scan.leave.duration;
  const foundAtMs = leaveMs + T.scan.aloneMs + T.scan.arrive.duration * T.scan.foundAt;
  const scanMs = foundAtMs + T.scan.foundHoldMs;
  // The album rests, developed, before the loop starts over.
  const sceneMs =
    scene === 'scan'
      ? scanMs
      : scene === 'album'
        ? T.sceneMs.album + T.restMs
        : T.sceneMs[scene];

  useEffect(() => {
    if (reducedMotion || !focused || hold === 'down' || zoomed !== null) return;
    const timer = setTimeout(
      () => {
        setScrollable(false);
        setZoomed(null);
        setHold('none');
        setStep((n) => n + 1);
      },
      hold === 'released' ? T.afterTouchMs : sceneMs
    );
    return () => clearTimeout(timer);
  }, [focused, hold, reducedMotion, sceneMs, step, zoomed]);

  // The scan: the phone leaves (it is already out the first time), the card
  // stands alone for a moment, the phone comes over it.
  useEffect(() => {
    if (reducedMotion) return;
    if (scene === 'scan') {
      const arrive = withDelay(
        T.scan.aloneMs,
        withSpring(0, { ...T.scan.arrive, reduceMotion: ReduceMotion.Never })
      );
      // Already out the first time: no leaving spring to wait for.
      away.value =
        away.value === 1
          ? arrive
          : withSequence(
              withSpring(1, { ...T.scan.leave, reduceMotion: ReduceMotion.Never }),
              arrive
            );
      card.value = withDelay(T.scan.cardDelayMs, withTiming(1, { duration: T.scan.cardInMs }));
    } else {
      // Behind the phone by now.
      card.value = withTiming(0, { duration: T.scan.cardOutMs });
    }
  }, [away, card, reducedMotion, scene]);

  const stageHeight = height - T.chapters.height - T.chapters.gap;
  const phoneWidth = Math.floor(
    Math.min(T.maxWidth, width * T.width, phoneWidthFor(stageHeight))
  );
  const cardWidth = Math.round(phoneWidth * T.scan.cardWidth);
  /** How far out the phone waits, in screen points. */
  const out = { x: width * T.scan.away.x, y: height * T.scan.away.y };

  /** Screen points per canvas point: a finger's way, as the page inside sees it. */
  const scale = (phoneWidth * FrameTokens.screenWidth) / PHONE_CANVAS.width;
  const limits = albumScroll(windowHeight);
  const screenLeft = phoneWidth * FrameTokens.screenLeft;
  const screenTop = phoneHeightFor(phoneWidth) * FrameTokens.screenTop;

  /** A tap on the album: the photo under it comes forward; any tap sends it back. */
  function handleTap(x: number, y: number, dragNow: number) {
    if (zoomed) {
      setZoomed({ ...zoomed, closing: true });
      return;
    }
    // From the phone's own points to the canvas, then into the scrolled page.
    const cx = (x - screenLeft) / scale;
    const cy = (y - screenTop) / scale;
    const offset = dragNow - limits.travel;
    const col = Math.floor((cx - Album.gridPaddingX) / (limits.tileW + Album.gap));
    const row = Math.floor((cy - offset - limits.hero) / (limits.tileH + Album.gap));
    const index = row * Album.columns + col;
    if (col < 0 || col >= Album.columns || row < 0 || index >= DEMO_PRINTS.length) return;
    setZoomed({
      index,
      x: Album.gridPaddingX + col * (limits.tileW + Album.gap),
      y: limits.hero + row * (limits.tileH + Album.gap) + offset,
      closing: false,
    });
  }

  function closeZoom() {
    setZoomed((now) => (now && !now.closing ? { ...now, closing: true } : now));
  }

  const gesture = useMemo(() => {
    const pan = Gesture.Pan()
      .enabled(scrollable)
      .onBegin(() => {
        // Decided once per touch: with a photo open, the album stays where it is.
        onPhoto.value = zoomOpen.value;
        scheduleOnRN(setHold, 'down');
        if (onPhoto.value) return;
        cancelAnimation(drag);
        dragStart.value = drag.value;
      })
      .onChange((e) => {
        if (onPhoto.value) {
          // The photo follows the finger; letting go sends it back to its tile.
          pull.value = e.translationY / scale;
          return;
        }
        // 1:1 with the finger, and it stops dead at the list's two ends (the
        // user: no give — the page behind the photos must never show).
        drag.value = clamp(dragStart.value + e.translationY / scale, limits.min, limits.max);
      })
      .onFinalize((e) => {
        scheduleOnRN(setHold, 'released');
        if (onPhoto.value) {
          pull.value = withSpring(0, T.zoom.close);
          scheduleOnRN(closeZoom);
          return;
        }
        // The flick carries on, and stops at an end.
        drag.value = withDecay({
          velocity: e.velocityY / scale,
          clamp: [limits.min, limits.max],
        });
      });
    const tap = Gesture.Tap()
      .enabled(scrollable)
      .onEnd((e, success) => {
        if (success) scheduleOnRN(handleTap, e.x, e.y, drag.value);
      });
    return Gesture.Race(pan, tap);
    // `handleTap` and `closeZoom` are rebuilt with the values listed here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    drag,
    dragStart,
    limits.max,
    limits.min,
    onPhoto,
    pull,
    scale,
    scrollable,
    screenLeft,
    screenTop,
    zoomOpen,
    zoomed,
  ]);

  const phoneStyle = useAnimatedStyle(
    () => ({
      transform: [
        { translateX: away.value * out.x },
        { translateY: away.value * out.y },
        { rotate: `${away.value * T.scan.away.tilt}deg` },
      ],
    }),
    [out.x, out.y]
  );
  const cardStyle = useAnimatedStyle(() => ({
    opacity: card.value,
    transform: [
      { translateY: (1 - card.value) * T.scan.cardRise },
      { rotate: `${T.scan.tilt}deg` },
    ],
  }));

  return (
    <View
      style={[styles.root, { width, height }]}
      pointerEvents="box-none"
      accessible
      accessibilityRole="image"
      accessibilityLabel={t('landing.demoA11y')}>
      <View
        style={styles.inner}
        pointerEvents="box-none"
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden>
        <Chapters
          width={width - 2 * Spacing.screenX}
          scene={reducedMotion ? 'album' : scene}
          running={focused && !reducedMotion}
          still={reducedMotion}
          scanMs={scanMs}
        />

        <View style={styles.stage} pointerEvents="box-none">
          {/* The printed invitation: on the page first, then under the phone. */}
          {reducedMotion ? null : (
            <Animated.View style={[styles.stageCard, cardStyle]} pointerEvents="none">
              <InvitationCard width={cardWidth} />
            </Animated.View>
          )}

          {/* Only the developed album takes a finger; everything else is a picture. */}
          <GestureDetector gesture={gesture}>
          <Animated.View style={phoneStyle} pointerEvents={scrollable ? 'box-only' : 'none'}>
            <PhoneFrame width={phoneWidth}>
              <View style={styles.display}>
                {reducedMotion ? (
                  <AlbumScene
                    still
                    drag={drag}
                    limits={limits}
                    onScrollable={setScrollable}
                    zoomed={zoomed}
                    pull={pull}
                    onZoomClosed={() => setZoomed(null)}
                  />
                ) : (
                  <Animated.View
                    key={step}
                    style={StyleSheet.absoluteFill}
                    entering={FadeIn.duration(T.crossMs)}
                    exiting={FadeOut.duration(T.crossMs)}>
                    {scene === 'scan' ? (
                      <ScanScene
                        away={away}
                        foundAtMs={foundAtMs}
                        // The phone's way out, in the canvas's own points.
                        outX={(out.x / phoneWidth) * CANVAS_PER_PHONE}
                        outY={(out.y / phoneWidth) * CANVAS_PER_PHONE}
                      />
                    ) : null}
                    {scene === 'camera' ? <CameraScene /> : null}
                    {scene === 'album' ? (
                      <AlbumScene
                        drag={drag}
                        limits={limits}
                        onScrollable={setScrollable}
                        zoomed={zoomed}
                        pull={pull}
                        onZoomClosed={() => setZoomed(null)}
                      />
                    ) : null}
                  </Animated.View>
                )}
              </View>
            </PhoneFrame>
          </Animated.View>
          </GestureDetector>
        </View>
      </View>
    </View>
  );
}

/* ─────────────────────────── the chapter bar ─────────────────────────── */

function Chapters({
  width,
  scene,
  running,
  still,
  scanMs,
}: {
  width: number;
  scene: Scene;
  running: boolean;
  still: boolean;
  /** The scan's length, which differs between the first run and the loop. */
  scanMs: number;
}) {
  const current = CHAPTERS.findIndex((chapter) => chapter.scene === scene);

  return (
    <View style={[styles.chapters, { width }]} pointerEvents="none">
      {CHAPTERS.map((chapter, index) => (
        <Chapter
          key={chapter.key}
          name={t(chapter.key)}
          state={still ? 'done' : index < current ? 'done' : index === current ? 'on' : 'todo'}
          running={running}
          ms={chapter.scene === 'scan' ? scanMs : T.sceneMs[chapter.scene]}
        />
      ))}
    </View>
  );
}

function Chapter({
  name,
  state,
  running,
  ms,
}: {
  name: string;
  state: 'done' | 'on' | 'todo';
  running: boolean;
  ms: number;
}) {
  const fill = useSharedValue(state === 'done' ? 1 : 0);
  const was = useRef<'done' | 'on' | 'todo' | null>(null);

  useEffect(() => {
    // A chapter that starts (also again, when the loop starts over) runs from
    // empty. Its place is not read back from the shared value here: right after
    // a write that still returns the old one, and the line was full at once.
    const starting = state === 'on' && was.current !== 'on';
    was.current = state;
    if (state === 'done') {
      fill.value = withTiming(1, { duration: T.chapters.snapMs });
    } else if (state === 'todo') {
      cancelAnimation(fill);
      fill.value = 0;
    } else if (running) {
      // After a pause (the screen losing focus) it goes on from where it stands.
      const from = starting ? 0 : fill.value;
      if (starting) {
        cancelAnimation(fill);
        fill.value = 0;
      }
      fill.value = withTiming(1, { duration: ms * (1 - from), easing: Easing.linear });
    } else {
      cancelAnimation(fill);
    }
  }, [fill, ms, running, state]);

  // A transform, not a width: no layout pass per frame.
  const fillStyle = useAnimatedStyle(() => ({ transform: [{ scaleX: fill.value }] }));

  return (
    <View style={styles.chapter}>
      <Label
        small
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={T.chapters.minScale}
        color={state === 'todo' ? Colors.textFaint : Colors.text}>
        {name}
      </Label>
      <View style={styles.track}>
        <Animated.View style={[styles.trackFill, fillStyle]} />
      </View>
    </View>
  );
}

/* ────────────────────────────── 1 · scan ────────────────────────────── */

/** A printed invitation: the couple's name, the invite's QR code, one line. */
function InvitationCard({ width }: { width: number }) {
  const K = T.scan.card;
  const block = width * K.block;
  const qr = Math.round(width * K.qr);

  return (
    <View
      style={[
        styles.paper,
        { width, borderRadius: width * K.radius },
      ]}>
      <View style={[styles.paperBlock, { height: block }]}>
        <Text style={[styles.paperName, { fontSize: width * K.nameSize }]} numberOfLines={1}>
          {t('landing.demoName')}
        </Text>
      </View>
      <QrCode value={inviteUrl(T.scan.code)} size={qr} style={styles.paperQr} />
      <View style={[styles.paperBlock, { height: block }]}>
        <Text style={[styles.paperLine, { fontSize: width * K.lineSize }]} numberOfLines={1}>
          {t('landing.demoCardLine')}
        </Text>
      </View>
    </View>
  );
}

/**
 * 08's scanner, and the phone is see-through: the display shows the card that
 * lies behind the phone, where it lies. The picture inside is moved and turned
 * against the phone's own way in (`away`), so the card stands still on the
 * page while the phone slides over it.
 */
function ScanScene({
  away,
  foundAtMs,
  outX,
  outY,
}: {
  away: SharedValue<number>;
  /** When the code is read: as the phone settles over the card. */
  foundAtMs: number;
  outX: number;
  outY: number;
}) {
  const S = JoinSheet.scanner;
  const [found, setFound] = useState(false);
  const breathe = useSharedValue(0);
  const close = useSharedValue(0);

  useEffect(() => {
    breathe.value = withRepeat(
      withTiming(1, { duration: S.bracket.breatheMs, easing: Easing.inOut(Easing.sin) }),
      -1,
      true
    );
    const timer = setTimeout(() => {
      setFound(true);
      close.value = withSpring(1, Springs.settle);
    }, foundAtMs);
    return () => clearTimeout(timer);
    // The time is fixed when the scene starts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [S, breathe, close]);

  const size = Math.round(PHONE_CANVAS.width * S.window.share);
  // Centred, where the card's code is: the card lies behind the phone's middle.
  const top = Math.round((PHONE_CANVAS.height - size) / 2);
  const left = (PHONE_CANVAS.width - size) / 2;
  const reach = Math.max(PHONE_CANVAS.width, PHONE_CANVAS.height);

  // The inverse of the phone's transform (translate, then rotate about its centre).
  const throughStyle = useAnimatedStyle(
    () => ({
      transform: [
        { rotate: `${-away.value * T.scan.away.tilt}deg` },
        { translateX: -away.value * outX },
        { translateY: -away.value * outY },
      ],
    }),
    [outX, outY]
  );

  const bracketsStyle = useAnimatedStyle(() => ({
    transform: [
      {
        scale:
          (1 + breathe.value * (S.bracket.breatheScale - 1)) *
          (1 - close.value * (1 - S.bracket.foundScale)),
      },
    ],
  }));

  const box = size + 2 * S.bracket.outset;
  const corner = { width: S.bracket.length, height: S.bracket.length, borderColor: S.bracket.color };
  const r = S.window.radius + S.bracket.outset;
  const w = S.bracket.width;

  return (
    <View style={styles.fill}>
      {/* Through the phone: the page and the card behind it, at the page's own size. */}
      <Animated.View style={[StyleSheet.absoluteFill, styles.through, throughStyle]}>
        <View style={{ transform: [{ rotate: `${T.scan.tilt}deg` }] }}>
          <InvitationCard width={T.scan.cardWidth * CANVAS_PER_PHONE} />
        </View>
      </Animated.View>

      {/* One view with a very wide border: dim everywhere but the window. */}
      <View
        style={{
          position: 'absolute',
          left: left - reach,
          top: top - reach,
          width: size + 2 * reach,
          height: size + 2 * reach,
          borderWidth: reach,
          borderRadius: reach + S.window.radius,
          borderColor: S.window.dim,
        }}
      />

      <Animated.View
        style={[
          styles.brackets,
          { left: left - S.bracket.outset, top: top - S.bracket.outset, width: box, height: box },
          bracketsStyle,
        ]}>
        <View style={[styles.bracket, corner, { left: 0, top: 0, borderLeftWidth: w, borderTopWidth: w, borderTopLeftRadius: r }]} />
        <View style={[styles.bracket, corner, { right: 0, top: 0, borderRightWidth: w, borderTopWidth: w, borderTopRightRadius: r }]} />
        <View style={[styles.bracket, corner, { left: 0, bottom: 0, borderLeftWidth: w, borderBottomWidth: w, borderBottomLeftRadius: r }]} />
        <View style={[styles.bracket, corner, { right: 0, bottom: 0, borderRightWidth: w, borderBottomWidth: w, borderBottomRightRadius: r }]} />
        {found ? (
          <Animated.View entering={FadeIn.duration(S.found.fadeMs)} style={styles.found}>
            <Feather name="check" size={S.found.icon} color={Colors.onLight} />
          </Animated.View>
        ) : null}
      </Animated.View>

      <View style={[styles.scanTop, { paddingTop: T.safeTop + Camera.header.paddingTop }]}>
        <CircleIconButton glass icon="x" />
      </View>
      <Display size="xs" style={[styles.scanTitle, { top: top - S.titleGap }]}>
        {em(t('guest.scanHeadline'))}
      </Display>
    </View>
  );
}

/* ───────────────────────────── 2 · shoot ────────────────────────────── */

/** 13's layout with the app's own controls, over a still instead of the camera. */
function CameraScene() {
  const C = T.camera;
  const K = Camera;
  const [taken, setTaken] = useState(0);
  const blackout = useSharedValue(0);

  useEffect(() => {
    if (taken >= C.clicks) return;
    const timer = setTimeout(
      () => {
        blackout.value = withSequence(
          withTiming(1, { duration: 0 }),
          withDelay(K.blackout.holdMs, withTiming(0, { duration: K.blackout.openMs }))
        );
        setTaken((n) => n + 1);
      },
      taken === 0 ? C.firstMs : C.everyMs
    );
    return () => clearTimeout(timer);
  }, [C, K, blackout, taken]);

  const blackoutStyle = useAnimatedStyle(() => ({ opacity: blackout.value }));
  const lastShot = taken > 0 ? DEMO_VIEWFINDER[taken - 1] : null;
  const shown = Math.min(taken, DEMO_VIEWFINDER.length - 1);

  return (
    <View style={styles.fill}>
      <View style={styles.viewfinder}>
        {/* All three stay mounted and decoded: a shot changes which one shows, under the blackout. */}
        {DEMO_VIEWFINDER.map((source, i) => (
          <Image
            key={i}
            source={source}
            contentFit="cover"
            style={[StyleSheet.absoluteFill, i === shown ? null : styles.unseen]}
          />
        ))}
        <Animated.View style={[StyleSheet.absoluteFill, styles.blackout, blackoutStyle]} />

        <LinearGradient
          colors={K.scrim.top}
          style={[styles.scrimTop, { height: T.safeTop + K.scrim.topHeight }]}
        />
        <LinearGradient colors={K.scrim.bottom} style={styles.scrimBottom} />

        <View style={[styles.camHeader, { paddingTop: T.safeTop + K.header.paddingTop }]}>
          <View style={styles.camHeaderSide}>
            <CircleIconButton glass icon="x" />
          </View>
          <View style={styles.camHeaderCenter}>
            <Label small numberOfLines={1}>
              {t('landing.demoName')}
            </Label>
            <RollCounter shotsLeft={T.roll - taken} />
          </View>
          <View style={styles.camHeaderSide} />
        </View>

        <View style={styles.controls}>
          <GlassButton
            icon="zap-off"
            color={K.controls.flashColor[0]}
            accessibilityLabel={t('camera.flashOff')}
          />
          <ZoomSelector
            stops={ZOOM_STOPS}
            selected="1×"
            live=""
            onSelect={noop}
            onReset={noop}
          />
          <GlassButton icon="refresh-cw" accessibilityLabel={t('camera.switchCamera')} />
        </View>
      </View>

      <View style={[styles.camBottom, { paddingBottom: T.safeBottom + K.bottom.paddingBottom }]}>
        <View style={styles.camBottomSide}>
          <Glass radius={K.shots.radius} style={styles.camTile}>
            {lastShot !== null ? (
              <Image
                source={lastShot}
                style={StyleSheet.absoluteFill}
                contentFit="cover"
                transition={K.shots.fadeMs}
              />
            ) : (
              <Feather name="image" size={K.shots.iconSize} color={K.shots.iconColor} />
            )}
          </Glass>
        </View>

        <ShutterButton onFire={noop} pulse={taken} />

        <View style={[styles.camBottomSide, styles.camBottomRight]}>
          <Glass radius={K.shots.radius} style={styles.camTile}>
            <MaterialCommunityIcons
              name="qrcode"
              size={K.invite.iconSize}
              color={K.shots.iconColor}
            />
          </Glass>
        </View>
      </View>
    </View>
  );
}

/* ──────────────────────────── 3 · develop ───────────────────────────── */

/**
 * The album route's two states in one take: the gallery before the reveal,
 * scrolled up so the prints show, and at zero the developed album.
 */
function AlbumScene({
  still = false,
  drag,
  limits,
  onScrollable,
  zoomed,
  pull,
  onZoomClosed,
}: {
  still?: boolean;
  zoomed: Zoomed | null;
  pull: SharedValue<number>;
  onZoomClosed: () => void;
  /** The page's offset from where it came to rest: the drift, then the finger. */
  drag: SharedValue<number>;
  limits: { travel: number; tileW: number; tileH: number };
  /** The photos are out: the album can be scrolled now. */
  onScrollable: (on: boolean) => void;
}) {
  const C = T.album;
  const [left, setLeft] = useState<number>(still ? 0 : C.from);
  /** The list's offset: the heroes read it for their overscroll stretch (none here). */
  const scrollY = useSharedValue(0);
  /** How far the page has been "scrolled" up. */
  const scrolled = useSharedValue(still ? 1 : 0);
  /** The developed album's header over the developing one. */
  const developed = useSharedValue(still ? 1 : 0);

  const travel = limits.travel;

  useEffect(() => {
    drag.value = 0;
    if (still) {
      onScrollable(true);
      return;
    }
    scrolled.value = withDelay(
      C.scrollDelayMs,
      withTiming(1, { duration: C.scrollMs, easing: Easing.inOut(Easing.cubic) })
    );
    // Once, when the scene starts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (left <= 0) return;
    const timer = setTimeout(() => setLeft((n) => n - 1), left === C.from ? C.firstTickMs : C.tickMs);
    return () => clearTimeout(timer);
  }, [C, left]);

  const revealed = left <= 0;

  // The reveal: the album's header fades in over the developing one, and the
  // page drifts on, slowly — there are more photos below.
  useEffect(() => {
    if (!revealed || still) return;
    developed.value = withTiming(1, { duration: C.heroMs });
    drag.value = withDelay(
      C.driftDelayMs,
      withTiming(-C.drift, { duration: C.driftMs, easing: Easing.inOut(Easing.quad) })
    );
    // A finger may take over once the first photos are out; it stops the drift.
    const timer = setTimeout(() => onScrollable(true), T.scroll.readyMs);
    return () => clearTimeout(timer);
    // `onScrollable` is a state setter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [C, developed, drag, revealed, still]);

  const countdown = useMemo(() => {
    const now = new Date();
    return countdownParts(new Date(now.getTime() + left * 1000), now);
  }, [left]);
  const countdownLabel = `${countdown[0].value}${countdown[0].unit} ${countdown[1].value}${countdown[1].unit}`;

  const pageStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -scrolled.value * travel + drag.value }],
  }));
  const albumHeroStyle = useAnimatedStyle(() => ({ opacity: developed.value }));

  const rows = Array.from({ length: Math.ceil(DEMO_PRINTS.length / 3) }, (_, row) =>
    DEMO_PRINTS.slice(row * 3, row * 3 + 3)
  );

  return (
    <View style={styles.fill}>
      <Animated.View style={pageStyle}>
        <View>
          {/*
            Both headers are mounted from the start, the album's invisible on
            top: swapping one for the other at the reveal re-laid the picture
            out and showed as a hitch.
          */}
          <DevelopingHero
            title={t('landing.demoName')}
            image={DEMO_COVER}
            countdown={countdown}
            shotsTaken={C.photoCount}
            memberCount={C.memberCount}
            scrollY={scrollY}
            onOpenCamera={noop}
            onDevelop={noop}
            developing={false}
          />
          <Animated.View style={[StyleSheet.absoluteFill, albumHeroStyle]}>
            <AlbumHero
              title={t('landing.demoName')}
              photoCount={C.photoCount}
              memberCount={C.memberCount}
              image={DEMO_COVER}
              scrollY={scrollY}
              onSaveAll={noop}
              onShare={noop}
            />
          </Animated.View>
        </View>

        <View style={styles.grid}>
          {rows.map((row, r) => (
            <View key={r} style={styles.gridRow}>
              {row.map((print, c) => (
                <DemoTile
                  key={print.id}
                  print={print}
                  index={r * 3 + c}
                  revealed={revealed}
                  still={still}
                  countdown={countdownLabel}
                />
              ))}
            </View>
          ))}
        </View>
      </Animated.View>

      {zoomed ? (
        <TileZoom
          key={zoomed.index}
          zoomed={zoomed}
          pull={pull}
          width={limits.tileW}
          height={limits.tileH}
          onClosed={onZoomClosed}
        />
      ) : null}
    </View>
  );
}

/**
 * A tapped photo, coming forward from its tile to the middle of the display on
 * a spring, the album going dark behind it; `closing` sends it back to where
 * the tile stood. One view, moved and scaled — no layout per frame.
 *
 * At rest on the tile it *is* the tile: the same corner radius and the same
 * name on it, both fading as it grows — or it lands and then visibly changes
 * when the overlay goes (the user: "kind of a two stepped animation").
 */
function TileZoom({
  zoomed,
  pull,
  width,
  height,
  onClosed,
}: {
  zoomed: Zoomed;
  /** The finger's pull on the open photo. */
  pull: SharedValue<number>;
  width: number;
  height: number;
  onClosed: () => void;
}) {
  const Z = T.zoom;
  const open = useSharedValue(0);

  useEffect(() => {
    if (zoomed.closing) {
      open.value = withSpring(0, Z.close, (finished) => {
        if (finished) scheduleOnRN(onClosed);
      });
    } else {
      open.value = withSpring(1, Z.open);
    }
    // `onClosed` only clears the parent's state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [Z, open, zoomed.closing]);

  const grow = (PHONE_CANVAS.width * Z.width) / width;
  const dx = PHONE_CANVAS.width / 2 - (zoomed.x + width / 2);
  const dy = PHONE_CANVAS.height / 2 - (zoomed.y + height / 2);

  const dimStyle = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, open.value)) }));
  const photoStyle = useAnimatedStyle(
    () => {
      const shown = Math.min(1, Math.max(0, open.value));
      return {
        // The view is scaled, so the large photo's corner is divided by its growth.
        borderRadius: Album.tile.radius + shown * (Z.radius / grow - Album.tile.radius),
        transform: [
          { translateX: open.value * dx },
          { translateY: open.value * dy + pull.value },
          { scale: 1 + open.value * (grow - 1) },
        ],
      };
    },
    [dx, dy, grow]
  );
  const captionStyle = useAnimatedStyle(() => ({
    opacity: 1 - Math.min(1, Math.max(0, open.value * 3)),
  }));

  return (
    <>
      <Animated.View style={[StyleSheet.absoluteFill, styles.zoomDim, dimStyle]} />
      <Animated.View
        style={[
          styles.zoomPhoto,
          { left: zoomed.x, top: zoomed.y, width, height },
          photoStyle,
        ]}>
        <Image
          source={DEMO_PRINTS[zoomed.index].source}
          contentFit="cover"
          style={StyleSheet.absoluteFill}
        />
        <Animated.View style={[StyleSheet.absoluteFill, captionStyle]}>
          <LinearGradient colors={Album.tile.captionFade} style={styles.captionFade} />
          <Text style={styles.caption} numberOfLines={1}>
            {DEMO_PRINTS[zoomed.index].by}
          </Text>
        </Animated.View>
      </Animated.View>
    </>
  );
}

/** A print of the album; someone else's lies under its smudge until the reveal reaches it. */
function DemoTile({
  print,
  index,
  revealed,
  still,
  countdown,
}: {
  print: (typeof DEMO_PRINTS)[number];
  index: number;
  revealed: boolean;
  still: boolean;
  countdown: string;
}) {
  const C = T.album;
  const hidden = !print.mine;
  /** 1 hidden, 0 clear. */
  const veil = useSharedValue(still || !hidden ? 0 : 1);
  const pop = useSharedValue(1);
  const uri = RNImage.resolveAssetSource(print.source)?.uri ?? '';

  useEffect(() => {
    if (!revealed || still || !hidden) return;
    const delay = C.revealDelayMs + index * C.staggerMs;
    veil.value = withDelay(delay, withTiming(0, { duration: C.clearMs }));
    pop.value = withDelay(
      delay,
      withSequence(
        withTiming(C.popScale, { duration: C.clearMs / 2 }),
        withSpring(1, C.popSpring)
      )
    );
  }, [C, hidden, index, pop, revealed, still, veil]);

  const veilStyle = useAnimatedStyle(() => ({ opacity: veil.value }));
  const tileStyle = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));

  return (
    <Animated.View style={[styles.tileSlot, tileStyle]}>
      <PhotoTile
        id={print.id}
        uri={uri}
        accessibilityLabel=""
        register={noop}
        onPress={noop}
        style={styles.tile}>
        <LinearGradient colors={Album.tile.captionFade} style={styles.captionFade} />
        <Text style={styles.caption} numberOfLines={1}>
          {print.by}
        </Text>
      </PhotoTile>
      {hidden ? (
        <Animated.View style={[StyleSheet.absoluteFill, veilStyle]}>
          <HiddenPhotoTile
            blurhash={print.blurhash}
            author={print.by}
            countdown={countdown}
            style={styles.tileVeil}
          />
        </Animated.View>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  inner: {
    alignItems: 'center',
    gap: T.chapters.gap,
  },
  display: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  fill: {
    flex: 1,
    backgroundColor: Colors.bg,
    overflow: 'hidden',
  },

  stage: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  stageCard: {
    position: 'absolute',
  },

  /* scan */
  paper: {
    alignItems: 'center',
    backgroundColor: T.scan.card.paper,
  },
  paperBlock: {
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
  },
  paperName: {
    ...Typography.displayItalic,
    color: T.scan.card.ink,
  },
  paperLine: {
    ...Typography.labelSm,
    color: T.scan.card.inkSoft,
  },
  // The paper is the quiet zone: the code's own card and shadow are not drawn.
  paperQr: {
    padding: 0,
    borderRadius: 0,
    backgroundColor: 'transparent',
    shadowOpacity: 0,
    elevation: 0,
  },
  through: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  brackets: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bracket: {
    position: 'absolute',
  },
  found: {
    width: JoinSheet.scanner.found.size,
    height: JoinSheet.scanner.found.size,
    borderRadius: JoinSheet.scanner.found.size / 2,
    backgroundColor: Colors.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanTop: {
    position: 'absolute',
    top: 0,
    left: Camera.header.paddingX,
  },
  scanTitle: {
    position: 'absolute',
    left: Spacing.screenX,
    right: Spacing.screenX,
    textAlign: 'center',
    transform: [{ translateY: '-100%' }],
  },

  /* chapters */
  chapters: {
    height: T.chapters.height,
    flexDirection: 'row',
    gap: T.chapters.itemGap,
  },
  chapter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: T.chapters.labelGap,
  },
  track: {
    alignSelf: 'stretch',
    height: T.chapters.track,
    borderRadius: T.chapters.track / 2,
    backgroundColor: Colors.hairlineStrong,
    overflow: 'hidden',
  },
  trackFill: {
    width: '100%',
    transformOrigin: 'left',
    height: T.chapters.track,
    borderRadius: T.chapters.track / 2,
    backgroundColor: Colors.text,
  },

  /* camera — 13's own measures */
  viewfinder: {
    flex: 1,
    borderBottomLeftRadius: Camera.viewfinder.radius,
    borderBottomRightRadius: Camera.viewfinder.radius,
    overflow: 'hidden',
    backgroundColor: Camera.viewfinder.bg,
  },
  blackout: {
    backgroundColor: Camera.blackout.color,
  },
  unseen: {
    opacity: 0,
  },
  scrimTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  scrimBottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: Camera.scrim.bottomHeight,
  },
  camHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: Camera.header.paddingX,
    paddingBottom: Camera.header.paddingBottom,
  },
  camHeaderSide: {
    width: Camera.header.sideWidth,
  },
  camHeaderCenter: {
    flex: 1,
    alignItems: 'center',
    gap: Camera.header.nameGap,
  },
  controls: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: Camera.controls.height,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Camera.controls.paddingX,
    paddingBottom: Camera.controls.paddingBottom,
  },
  camBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Camera.bottom.paddingX,
    paddingTop: Camera.bottom.paddingTop,
  },
  camBottomSide: {
    width: Camera.bottom.sideWidth,
    alignItems: 'flex-start',
  },
  camBottomRight: {
    alignItems: 'flex-end',
  },
  camTile: {
    width: Camera.shots.size,
    height: Camera.shots.size,
    alignItems: 'center',
    justifyContent: 'center',
  },

  zoomDim: {
    backgroundColor: T.zoom.dim,
  },
  zoomPhoto: {
    position: 'absolute',
    overflow: 'hidden',
  },

  /* album — the album route's own measures */
  grid: {
    gap: Album.gap,
  },
  gridRow: {
    flexDirection: 'row',
    gap: Album.gap,
    paddingHorizontal: Album.gridPaddingX,
  },
  tileSlot: {
    flex: 1,
  },
  tile: {
    borderRadius: Album.tile.radius,
  },
  tileVeil: {
    flex: 1,
    borderRadius: Album.tile.radius,
  },
  captionFade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: Album.tile.captionFadeHeight,
  },
  caption: {
    ...Typography.tileCaptionSm,
    position: 'absolute',
    left: Album.tile.captionPaddingX,
    right: Album.tile.captionPaddingX,
    bottom: Album.tile.captionPaddingBottom,
    color: Colors.text,
  },
});
