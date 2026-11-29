/**
 * The sample album (2026-11-29, the user) — what the "Sample" pile on Moments
 * opens: a developed wedding, nine bundled photos. It is there while someone
 * has no developed moment of their own.
 *
 * **It looks like a real developed album** (the user, the same day): the
 * album's own `AlbumHero` with one of the photos as the header picture, the
 * name and the two counts, then the prints three to a row with the
 * photographer's name on each, the back button floating over it, and the
 * shared `PhotoViewer`.
 *
 * Nothing here is on the server and nothing can be done to it: where a real
 * album has "Save all" and "Share", a glass badge says that it is a sample,
 * and "Sample" stands top right where a real album has its ••• (the user).
 */

import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Stack, useRouter } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { type FlatList, Image as RNImage, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AlbumHero } from '@/components/ui/album-hero';
import { Glass, GlassButton } from '@/components/ui/glass';
import { GuestbookTeaser } from '@/components/ui/guestbook-teaser';
import { PhotoTile, useTileRegistry } from '@/components/ui/photo-tile';
import { PhotoViewer, type Rect, type ViewerPhoto } from '@/components/ui/photo-viewer';
import { Body } from '@/components/ui/typography';
import { SAMPLE_ALBUM, SAMPLE_PEOPLE } from '@/constants/sample-album';
import { SAMPLE_BOOK_ID, SAMPLE_GUESTBOOK } from '@/constants/sample-guestbook';
import { Album as T, Colors, Guestbook, Table } from '@/constants/theme';
import { Typography } from '@/constants/typography';
import { t } from '@/i18n';

/** The header picture: the album's first photo. */
const HERO = SAMPLE_ALBUM[0].source;
const N = Table.sample.note;

export default function SampleAlbumScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { register, rectOf } = useTileRegistry();
  const list = useRef<FlatList<ViewerPhoto>>(null);
  const [open, setOpen] = useState<{ index: number; origin: Rect | null } | null>(null);

  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    scrollY.value = event.contentOffset.y;
  });

  // Bundled pictures have a URI too, which is what the tiles and the viewer take.
  const photos = useMemo<ViewerPhoto[]>(
    () =>
      SAMPLE_ALBUM.map((photo) => {
        const uri = RNImage.resolveAssetSource(photo.source)?.uri ?? '';
        return {
          id: photo.id,
          thumbUri: uri,
          full: uri,
          width: photo.width,
          height: photo.height,
          caption: photo.by,
        };
      }),
    []
  );
  const count = photos.length;

  const originFor = useCallback((index: number) => rectOf(photos[index].id), [photos, rectOf]);
  // Keep the open photo's tile on screen, so the viewer can close into it.
  const follow = useCallback((index: number) => {
    list.current?.scrollToIndex({
      index: Math.floor(index / T.columns),
      animated: false,
      viewPosition: 0.5,
    });
  }, []);

  return (
    <View style={styles.root}>
      <Animated.FlatList
        ref={list}
        onScroll={onScroll}
        scrollEventThrottle={16}
        data={photos}
        keyExtractor={(photo) => photo.id}
        numColumns={T.columns}
        columnWrapperStyle={styles.row}
        contentContainerStyle={[styles.grid, { paddingBottom: insets.bottom + T.listPaddingBottom }]}
        showsVerticalScrollIndicator={false}
        onScrollToIndexFailed={() => {
          // The row is not laid out yet; the viewer then closes with a fade.
        }}
        ListHeaderComponent={
          <>
          <AlbumHero
            title={t('library.sampleName')}
            photoCount={count}
            memberCount={SAMPLE_PEOPLE}
            image={HERO}
            scrollY={scrollY}
            footer={
              <Glass radius={N.radius} style={styles.footer}>
                <Feather name="info" size={N.icon} color={Colors.textMuted} />
                <Body small color={Colors.text} style={styles.note}>
                  {t('library.sampleNote')}
                </Body>
              </Glass>
            }
          />
          {/* A sample guest book too, where a real album has its own. */}
          <GuestbookTeaser
            eventId={SAMPLE_BOOK_ID}
            sampleCount={SAMPLE_GUESTBOOK.length}
            style={styles.guestbook}
          />
          </>
        }
        renderItem={({ item, index }) => (
          <PhotoTile
            id={item.id}
            uri={item.thumbUri}
            accessibilityLabel={t('album.photoOfBy', {
              index: index + 1,
              count,
              author: item.caption ?? '',
            })}
            register={register}
            onPress={(origin) => setOpen({ index, origin })}
            style={styles.tile}>
            <LinearGradient
              pointerEvents="none"
              colors={T.tile.captionFade}
              style={styles.captionFade}
            />
            <Text style={styles.caption} numberOfLines={1}>
              {item.caption}
            </Text>
          </PhotoTile>
        )}
      />

      {/* A soft edge where the grid scrolls under the back button, as in the album. */}
      <LinearGradient
        pointerEvents="none"
        colors={[T.topFadeColor, 'rgba(16,16,16,0)']}
        style={[styles.topFade, { height: insets.top + T.topFade }]}
      />

      <View style={[styles.chrome, { top: insets.top + T.chromeInset }]} pointerEvents="box-none">
        <GlassButton
          icon="chevron-left"
          accessibilityLabel={t('common.back')}
          onPress={() => router.back()}
        />
        <Glass radius={Table.pile.badge.height / 2} style={styles.badge}>
          <Text style={styles.badgeLabel}>{t('library.sample')}</Text>
        </Glass>
      </View>

      {/* While a photo is open, a swipe in from the left edge closes the photo. */}
      <Stack.Screen options={{ gestureEnabled: !open }} />

      {open ? (
        <PhotoViewer
          photos={photos}
          initialIndex={open.index}
          origin={open.origin}
          originFor={originFor}
          onIndexChange={follow}
          onClose={() => setOpen(null)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  grid: {
    gap: T.gap,
  },
  row: {
    gap: T.gap,
    paddingHorizontal: T.gridPaddingX,
  },
  tile: {
    flex: 1 / T.columns,
    borderRadius: T.tile.radius,
  },
  captionFade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: T.tile.captionFadeHeight,
  },
  caption: {
    ...Typography.tileCaptionSm,
    position: 'absolute',
    left: T.tile.captionPaddingX,
    right: T.tile.captionPaddingX,
    bottom: T.tile.captionPaddingBottom,
    color: Colors.text,
  },
  // Where a real album has its two buttons.
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: N.gap,
    marginTop: T.hero.actionsGap,
    paddingHorizontal: N.paddingX,
    paddingVertical: N.paddingY,
  },
  guestbook: {
    marginHorizontal: Guestbook.teaser.albumMarginX,
    marginTop: Guestbook.teaser.albumMarginTop,
    marginBottom: Guestbook.teaser.albumMarginBottom,
  },
  badge: {
    height: Table.pile.badge.height,
    paddingHorizontal: Table.pile.badge.paddingX,
    justifyContent: 'center',
  },
  badgeLabel: {
    ...Typography.metaMd,
    color: Colors.text,
  },
  note: {
    flexShrink: 1,
  },
  topFade: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  chrome: {
    position: 'absolute',
    left: T.chromeInset,
    right: T.chromeInset,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
