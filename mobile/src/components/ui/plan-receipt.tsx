/**
 * 05.1's price summary (2026-12-01) — what the two choices cost, in one place.
 *
 * A line per part (the group, the roll, a creator's discount) and the sum under
 * a hairline. Before it the price stood in three places — beside the group,
 * in a line under the rolls and on the button — and the host had to add them
 * up. The card has the same height for a free and a paid event, so picking
 * another group moves nothing on the screen; only a discount adds a line.
 */

import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { Colors, Motion, PlanReceipt as T } from '@/constants/theme';
import { Typography } from '@/constants/typography';

export type ReceiptLine = {
  label: string;
  value: string;
  /** `quiet` for "Free" and "Included", `gold` for a discount. */
  tone?: 'plain' | 'quiet' | 'gold';
};

type PlanReceiptProps = {
  lines: ReceiptLine[];
  totalLabel: string;
  total: string;
  /** Fine print beside the total: "No subscription." */
  note?: string | null;
  style?: StyleProp<ViewStyle>;
};

const TONE = {
  plain: Colors.text,
  quiet: Colors.textDim,
  gold: Colors.gold,
} as const;

export function PlanReceipt({ lines, totalLabel, total, note, style }: PlanReceiptProps) {
  return (
    <View style={[styles.card, style]}>
      {lines.map((line) => (
        <View key={line.label} style={styles.line}>
          <Text style={styles.label} numberOfLines={1}>
            {line.label}
          </Text>
          {/* Keyed, so a changed amount fades in instead of swapping. */}
          <Animated.Text
            key={line.value}
            entering={FadeIn.duration(Motion.duration)}
            style={[styles.value, { color: TONE[line.tone ?? 'plain'] }]}>
            {line.value}
          </Animated.Text>
        </View>
      ))}

      <View style={styles.rule} />

      <View style={styles.totalRow} accessible accessibilityLabel={`${totalLabel}: ${total}`}>
        <View style={styles.totalText}>
          <Text style={styles.totalLabel}>{totalLabel}</Text>
          {note ? (
            <Text style={styles.note} numberOfLines={1}>
              {note}
            </Text>
          ) : null}
        </View>
        <Animated.Text
          key={total}
          entering={FadeIn.duration(Motion.duration)}
          style={styles.total}>
          {total}
        </Animated.Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: T.radius,
    borderWidth: 1,
    borderColor: T.border,
    backgroundColor: T.bg,
    paddingHorizontal: T.paddingX,
    paddingVertical: T.paddingY,
    gap: T.lineGap,
  },
  line: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: T.columnGap,
  },
  label: {
    ...Typography.bodySm,
    lineHeight: T.lineHeight,
    color: Colors.textMuted,
    flexShrink: 1,
  },
  value: {
    ...Typography.choice,
    fontSize: T.valueSize,
    lineHeight: T.lineHeight,
    fontVariant: ['tabular-nums'],
  },
  rule: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: T.rule,
    marginVertical: T.ruleGap,
  },
  // Held to one height, with or without the fine print.
  totalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: T.columnGap,
    minHeight: T.totalHeight,
  },
  totalText: {
    flexShrink: 1,
  },
  totalLabel: {
    ...Typography.choice,
    color: Colors.text,
  },
  note: {
    ...Typography.caption,
    lineHeight: T.noteLineHeight,
    color: Colors.textFaint,
  },
  total: {
    ...Typography.numeric,
    fontSize: T.totalSize,
    color: Colors.text,
  },
});
