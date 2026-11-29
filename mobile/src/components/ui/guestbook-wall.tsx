/**
 * An empty guest book's picture (2026-11-29, the user: "a wall, looking like
 * an actual wall in white, and some polaroids and notes on it"): a lit white
 * wall with four sample prints taped to it, so the screen shows what the book
 * becomes before anyone has written.
 *
 * The prints are the real `Polaroid`, small, each held by a strip of tape and
 * hung slightly askew. A drawing: nothing is pressable, a reader gets the
 * text and the button under it.
 */

import { LinearGradient } from 'expo-linear-gradient';
import { Image as RNImage, StyleSheet, View } from 'react-native';

import { Polaroid } from '@/components/ui/polaroid';
import { SAMPLE_GUESTBOOK } from '@/constants/sample-guestbook';
import { GuestbookWall as T } from '@/constants/theme';
import { t } from '@/i18n';

export function GuestbookWall({ width }: { width: number }) {
  const height = Math.round(width * T.aspect);

  return (
    <View
      style={[styles.wall, { width, height }]}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      {/* Light from above, falling off towards the floor. */}
      <LinearGradient colors={T.colors} locations={T.locations} style={StyleSheet.absoluteFill} />
      <LinearGradient
        colors={T.corner.colors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={StyleSheet.absoluteFill}
      />

      {SAMPLE_GUESTBOOK.map((entry, i) => {
        const spot = T.spots[i % T.spots.length];
        const printWidth = width * spot.width;
        const uri = entry.source !== null ? RNImage.resolveAssetSource(entry.source)?.uri ?? null : null;
        return (
          <View key={entry.id} style={[styles.print, { left: width * spot.x, top: height * spot.y }]}>
            <Polaroid
              width={printWidth}
              photoUri={uri}
              note={t(entry.noteKey)}
              author={entry.by}
              tilt={spot.tilt}
              noteLines={3}
            />
            {/* The tape that holds it. */}
            <View
              style={[
                styles.tape,
                {
                  width: printWidth * T.tape.width,
                  height: printWidth * T.tape.height,
                  left: printWidth * (0.5 - T.tape.width / 2),
                  top: -printWidth * T.tape.height * T.tape.over,
                  transform: [{ rotate: `${spot.tilt + spot.tape}deg` }],
                },
              ]}
            />
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wall: {
    borderRadius: T.radius,
    overflow: 'hidden',
    backgroundColor: T.colors[0],
  },
  print: {
    position: 'absolute',
  },
  tape: {
    position: 'absolute',
    backgroundColor: T.tape.color,
    borderRadius: 1,
  },
});
