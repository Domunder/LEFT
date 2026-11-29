/**
 * Smooth edges for anything drawn at an angle (2026-11-29, the user: "when
 * pictures or polaroids are tilted I can see the pixels").
 *
 * iOS does not antialias the edges of a rotated view, and a white print on
 * the near-black page shows every step. The fix: this view is rasterized
 * (`shouldRasterizeIOS`, at the screen's scale) with a thin transparent margin
 * around its content. The parent's rotation then draws that bitmap with
 * filtering, and the print's edge — now inside the bitmap, not at its border
 * — comes out smooth.
 *
 * How to use it: the rotated (and shadowed) view stays outside, with no
 * background of its own; this goes inside it; the painted surface (paper,
 * border, rounding) goes inside this. A shadow belongs on the outer view —
 * inside the bitmap it would be cut at the margin. The margin is taken back
 * with a negative one, so the layout does not change.
 *
 * Content that changes every frame is redrawn into the bitmap every frame:
 * fine for one print, not for a long list of animated ones.
 */

import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { SmoothEdges as T } from '@/constants/theme';

export function SmoothEdges({
  children,
  fill = false,
  enabled = true,
  style,
}: {
  children: ReactNode;
  /** Fill the parent (a print whose outer view has the size). */
  fill?: boolean;
  /** Off for content that must not be a bitmap (a text field being typed in). */
  enabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View
      shouldRasterizeIOS={enabled}
      pointerEvents="box-none"
      style={[styles.margin, fill && styles.fill, style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  margin: {
    padding: T.margin,
    margin: -T.margin,
  },
  fill: {
    flex: 1,
  },
});
