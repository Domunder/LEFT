/**
 * A sample photo developed with one look — the artwork of 03's cards. With
 * `source` it draws any picture through the look instead: the event image
 * (2026-11-21) on 12, 09, the Moments card and the creation step.
 *
 * Draws `assets/images/look-sample.jpg` through the same shader and the same
 * uniforms the camera bakes into a JPEG (`lib/look-shader.ts`), so what a host
 * picks here is what their guests' pictures get.
 *
 * Fills its parent. Until the image has decoded and the view has been measured
 * it draws nothing, and the card's own background shows.
 */

import { Canvas, Fill, ImageShader, Shader } from '@shopify/react-native-skia';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { FilmLook } from '@/lib/events';
import { useLookImage } from '@/lib/look-images';
import { lookEffect, lookUniforms } from '@/lib/look-shader';

const SAMPLE = require('@/assets/images/look-sample.jpg');

/** When a canvas is painted again after it first could be. */
const REDRAW_AFTER_MS = [120, 600];

type LookPreviewProps = {
  look: FilmLook;
  /** A bundled picture (`require`) or a URL. Defaults to the look sample. */
  source?: number | string;
};

export function LookPreview({ look, source = SAMPLE }: LookPreviewProps) {
  // Decoded once and kept for bundled pictures, so a preview that mounts later
  // has its picture on the first render (`lib/look-images.ts`).
  const image = useLookImage(source);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const ready = image !== null && size.width > 0 && size.height > 0;

  /*
    Drawn again shortly after it first can be. On 03 a canvas sometimes stayed
    empty until something else re-rendered the screen (the user, 2026-11-28,
    twice): its first draw seems to go missing when the native view is not
    ready for it yet. Each redraw hands the shader a fresh uniforms object,
    which is what makes Skia paint again — the picture itself is unchanged.
  */
  const [redraw, setRedraw] = useState(0);
  useEffect(() => {
    if (!ready) return;
    const timers = REDRAW_AFTER_MS.map((ms) => setTimeout(() => setRedraw((n) => n + 1), ms));
    return () => timers.forEach(clearTimeout);
  }, [ready]);

  const uniforms = useMemo(
    () => ({ ...lookUniforms(look, size.width, size.height) }),
    // `redraw` is the point: a new object for the same values.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [look, size.width, size.height, redraw]
  );

  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        setSize({ width, height });
      }}>
      {ready ? (
        // Keyed on its size: a canvas that was first laid out at another size
        // (inside a moving or late-measured parent) is made afresh rather than
        // left showing nothing until something else re-renders it.
        <Canvas key={`${size.width}x${size.height}`} style={StyleSheet.absoluteFill}>
          <Fill>
            <Shader source={lookEffect()} uniforms={uniforms}>
              <ImageShader
                image={image}
                fit="cover"
                tx="clamp"
                ty="clamp"
                rect={{ x: 0, y: 0, width: size.width, height: size.height }}
              />
            </Shader>
          </Fill>
        </Canvas>
      ) : null}
    </View>
  );
}
