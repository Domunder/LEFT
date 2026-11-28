/**
 * The invitation (1.3.0) — what a guest sees when they open an invite link:
 * the event image in the film's look, who invites, the event's name, and
 * under it what a guest needs to know, one fact per line: when it runs, when
 * the photos show, how many photos everyone gets.
 *
 * Centred since 2026-11-28 (the user, from a reference).
 *
 * Two forms of one drawing, so the host's preview cannot drift from what the
 * guest gets:
 *  - `InviteBackdrop` + `InviteText`: the picture behind the whole screen and
 *    the text over its foot — 11.
 *  - `InviteCardPreview` is that screen as a still: backdrop, text, the name
 *    field and Continue, none of it touchable. The designer shows it inside
 *    the phone and full screen.
 *  - `InviteHeader` is the picture in a box with the text at its foot.
 */

import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import {
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { LookPreview } from "./look-preview";
import { Body, Display } from "./typography";
import { Colors, Guest, InviteCard as T, Radii } from "@/constants/theme";
import { FontFamily, Typography } from "@/constants/typography";
import { t } from "@/i18n";
import {
  formatEndDate,
  formatEndTime,
  formatTimeUntil,
  isSameDay,
} from "@/lib/event-end";
import type { FilmLook, RevealChoice } from "@/lib/events";

export type InviteContent = {
  look: FilmLook;
  /** The event image: a bundled picture or a URL. */
  source: number | string;
  name: string;
  /** Left out when unknown — the chip is not drawn. */
  hostName?: string | null;
  endsAt: Date;
  /**
   * When it begins. Known only while the host creates the event (the server
   * keeps no start), so a guest's invitation says until when instead.
   */
  startsAt?: Date | null;
  /** null is the unlimited roll; undefined leaves the line out (not chosen yet). */
  rollSize?: number | null;
  /** Developed already: "Developed" instead of the time left. */
  developed?: boolean;
  /** When the photos show; left out is "at the end". */
  reveal?: RevealChoice | null;
};

type InviteHeaderProps = InviteContent & {
  style?: StyleProp<ViewStyle>;
  /** A short card: the whole picture is dimmed so the text reads on a bright one. */
  compact?: boolean;
};

/** The picture in a box of its own, with the text at its foot (the "film is ready" sheet; 11 above a list of names). */
export function InviteHeader({
  look,
  source,
  style,
  compact = false,
  ...text
}: InviteHeaderProps) {
  return (
    <View style={[styles.header, style]}>
      {/* Keyed so a new picture starts a fresh decode instead of showing the last one. */}
      <LookPreview key={String(source)} look={look} source={source} />
      <LinearGradient
        colors={compact ? T.compactFade : T.fade}
        locations={compact ? T.compactFadeLocations : T.fadeLocations}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      <InviteText {...text} />
    </View>
  );
}

/**
 * The picture behind a whole screen: 11 and its mock (2026-11-28, the user —
 * the fade belongs behind the name field and the button, not across the
 * picture). Fills its parent; the text, the field and the button are laid
 * over its dark lower part by the owner.
 */
export function InviteBackdrop({
  look,
  source,
}: Pick<InviteContent, "look" | "source">) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LookPreview key={String(source)} look={look} source={source} />
      <LinearGradient
        colors={T.fullFade}
        locations={T.fullFadeLocations}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}

type InviteTextProps = Omit<InviteContent, "look" | "source"> & {
  style?: StyleProp<ViewStyle>;
};

/** Who invites, the event's name and the facts — centred, over the picture. */
export function InviteText({
  name,
  hostName,
  endsAt,
  startsAt,
  rollSize,
  developed,
  reveal,
  style,
}: InviteTextProps) {
  // A delayed film develops later than it ends; a live one has nothing to wait for.
  const showsAt =
    reveal?.mode === "delayed"
      ? new Date(endsAt.getTime() + (reveal.delayHours ?? 0) * 3_600_000)
      : endsAt;
  const until =
    developed && reveal?.mode !== "delayed" ? null : formatTimeUntil(showsAt);
  const develops =
    reveal?.mode === "live"
      ? t("guest.inviteLive")
      : until !== null
        ? t("guest.inviteDevelops", { until })
        : t("guest.inviteDeveloped");
  const end = { date: formatEndDate(endsAt), time: formatEndTime(endsAt) };
  const runs = !startsAt
    ? t("guest.inviteUntil", end)
    : isSameDay(startsAt, endsAt)
      ? `${end.date}, ${formatEndTime(startsAt)} – ${end.time}`
      : `${formatEndDate(startsAt)}, ${formatEndTime(startsAt)} – ${end.date}, ${end.time}`;
  const roll =
    rollSize === undefined
      ? null
      : rollSize === null
        ? t("guest.rollEachUnlimited")
        : t("guest.rollEach", { count: rollSize });

  return (
    <View style={[styles.text, style]}>
      {hostName ? (
        <View style={styles.chip}>
          <Feather name="user" size={T.chip.icon} color={Colors.text} />
          <Text style={styles.chipText} numberOfLines={1}>
            {t("guest.invitedBy", { name: hostName })}
          </Text>
        </View>
      ) : null}

      <Display
        size="lg"
        numberOfLines={2}
        adjustsFontSizeToFit
        style={styles.name}
      >
        {name}
      </Display>

      <View style={styles.facts}>
        {developed ? null : <Fact icon="calendar" text={runs} />}
        <Fact icon={reveal?.mode === "live" ? "eye" : "lock"} text={develops} />
        {roll ? <Fact icon="camera" text={roll} /> : null}
      </View>
    </View>
  );
}

function Fact({
  icon,
  text,
}: {
  icon: React.ComponentProps<typeof Feather>["name"];
  text: string;
}) {
  return (
    <View style={styles.fact}>
      <Feather name={icon} size={T.facts.icon} color={T.facts.color} />
      <Body small color={T.facts.color} style={styles.factText}>
        {text}
      </Body>
    </View>
  );
}

/** 11 as a still, filling its parent. Nothing in it can be touched. */
export function InviteCardPreview(props: InviteContent) {
  return (
    <View
      style={styles.card}
      pointerEvents="none"
      accessible
      accessibilityRole="image"
      accessibilityLabel={t("onboarding.inviteCardA11y", { name: props.name })}
    >
      <InviteBackdrop look={props.look} source={props.source} />
      <InviteText {...props} />

      <View style={styles.form}>
        <View style={styles.field}>
          <Text style={styles.fieldText}>{t("guest.namePlaceholder")}</Text>
        </View>
        <View style={styles.button}>
          <Text style={styles.buttonText}>{t("common.continue")}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    justifyContent: "flex-end",
    backgroundColor: Colors.surfaceFaint,
    overflow: "hidden",
  },
  text: {
    paddingHorizontal: T.paddingX,
    paddingBottom: T.paddingBottom,
    alignItems: "center",
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: T.chip.gap,
    paddingVertical: T.chip.paddingY,
    paddingHorizontal: T.chip.paddingX,
    borderRadius: Radii.pill,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: T.chip.border,
    backgroundColor: T.chip.bg,
    marginBottom: T.chip.marginBottom,
    maxWidth: "100%",
  },
  chipText: {
    ...Typography.labelSm,
    color: Colors.text,
    flexShrink: 1,
  },
  name: {
    textAlign: "center",
    marginBottom: T.nameGap,
  },
  facts: {
    alignItems: "center",
    gap: T.facts.gap,
  },
  fact: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: T.facts.itemGap,
    maxWidth: "100%",
  },
  factText: {
    flexShrink: 1,
    textAlign: "center",
  },
  // Everything stands at the foot of the picture.
  card: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: Colors.bg,
  },
  form: {
    paddingHorizontal: T.paddingX,
    paddingTop: T.form.paddingTop,
    paddingBottom: T.form.paddingBottom,
    gap: T.form.gap,
  },
  field: {
    paddingVertical: Guest.field.paddingY,
    paddingHorizontal: Guest.field.paddingX,
    borderRadius: Radii.fieldLg,
    borderWidth: 1,
    borderColor: Guest.field.border,
    backgroundColor: Guest.field.bg,
  },
  fieldText: {
    fontFamily: FontFamily.regular,
    fontSize: Guest.field.fontSize,
    color: Colors.textGhost,
  },
  button: {
    height: T.form.buttonHeight,
    borderRadius: Radii.pill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.text,
  },
  buttonText: {
    ...Typography.button,
    color: Colors.bg,
  },
});
