/**
 * A guest book entry as an instant print (1.3.0, step 9; redrawn 2026-11-29,
 * the user, from a mock — "instant film": the flat paper with a serif note
 * and a name in capitals did not read as a polaroid).
 *
 * Warm paper with a fine edge, a square picture seated in it, and a wide
 * bottom edge that is written on **by hand** (Caveat): the note, centred, and
 * "— Lea" under it. An entry without a picture is the same print with only
 * the words, so a grid of them stays even.
 *
 * Everything scales with `width`, so the grid's small prints and the large one
 * in the detail view are the same drawing. The one light surface in a dark
 * app, on purpose: it is a paper object lying on the page.
 *
 * `fog` is the picture still developing: 1 = milky grey, 0 = developed. The
 * composer drives it; everywhere else it is absent.
 */

import { Image } from 'expo-image';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { Guestbook as T } from '@/constants/theme';
import { Typography } from '@/constants/typography';

type PolaroidProps = {
  width: number;
  photoUri: string | null;
  note: string | null;
  author?: string | null;
  /** Degrees. The grid lays its prints down slightly askew. */
  tilt?: number;
  /** Lines of the note shown; the detail view shows all of it. */
  noteLines?: number;
  /** The picture still developing: 1 = grey, 0 = there. */
  fog?: SharedValue<number>;
  /** The note is still a placeholder: written fainter. */
  faint?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Polaroid({
  width,
  photoUri,
  note,
  author,
  tilt = 0,
  noteLines,
  fog,
  faint = false,
  style,
}: PolaroidProps) {
  const frame = width * T.frame;
  const inner = width - 2 * frame;
  const textOnly = photoUri === null;
  const noteSize = width * (textOnly ? T.textOnly.noteSize : T.noteSize);
  const authorSize = Math.max(T.authorMin, width * T.authorSize);

  const fogged = useAnimatedStyle(() => ({ opacity: fog ? fog.value : 0 }), [fog]);

  const words = (
    <>
      {note ? (
        <Text
          numberOfLines={noteLines}
          maxFontSizeMultiplier={T.maxFontScale}
          style={[
            styles.note,
            {
              fontSize: noteSize,
              lineHeight: noteSize * T.noteLine,
              paddingHorizontal: noteSize * T.inkOverhang,
            },
            faint ? styles.faint : null,
          ]}>
          {note}
        </Text>
      ) : null}
      {author ? (
        <Text
          numberOfLines={1}
          maxFontSizeMultiplier={T.maxFontScale}
          style={[
            styles.author,
            {
              fontSize: authorSize,
              lineHeight: authorSize * T.noteLine,
              paddingHorizontal: authorSize * T.inkOverhang,
            },
          ]}>
          {`— ${author}`}
        </Text>
      ) : null}
    </>
  );

  return (
    <View
      style={[
        styles.paper,
        {
          width,
          borderRadius: Math.max(T.radiusMin, width * T.radius),
          padding: frame,
          paddingBottom: 0,
          transform: [{ rotate: `${tilt}deg` }],
        },
        style,
      ]}>
      {textOnly ? (
        // The same height as a print with a picture, so the grid stays even.
        <View style={[styles.words, { minHeight: inner + width * T.foot, padding: frame }]}>
          {words}
        </View>
      ) : (
        <>
          <View style={[styles.photo, { width: inner, height: inner }]}>
            <Image
              source={{ uri: photoUri }}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
              transition={T.fadeMs}
            />
            {fog ? <Animated.View style={[styles.fog, fogged]} pointerEvents="none" /> : null}
          </View>
          <View style={[styles.words, { minHeight: width * T.foot, paddingVertical: frame / 2 }]}>
            {words}
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  paper: {
    backgroundColor: T.paper,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: T.paperEdge,
    shadowColor: T.shadow.color,
    shadowOpacity: T.shadow.opacity,
    shadowRadius: T.shadow.radius,
    shadowOffset: T.shadow.offset,
    elevation: T.shadow.elevation,
  },
  // Seated in the paper: a fine dark line around the picture.
  photo: {
    overflow: 'hidden',
    backgroundColor: T.photoBg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: T.photoEdge,
    borderRadius: T.photoRadius,
  },
  fog: {
    ...StyleSheet.absoluteFill,
    backgroundColor: T.fog,
  },
  words: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  note: {
    ...Typography.hand,
    color: T.ink,
    textAlign: 'center',
  },
  faint: {
    color: T.inkSoft,
  },
  author: {
    ...Typography.handSoft,
    color: T.inkSoft,
    textAlign: 'center',
  },
});
