import SwiftUI

/// The app's design tokens (`mobile/src/constants/theme.ts`, `typography.ts`),
/// the few the clip needs. Same values; change them there first.
enum Theme {
  static let bg = Color(hex: 0x101010)
  static let card = Color(hex: 0x141316)
  static let text = Color(hex: 0xF0EDE8)
  static let textMuted = text.opacity(0.55)
  static let textDim = text.opacity(0.42)
  static let textFaint = text.opacity(0.32)
  static let textGhost = text.opacity(0.22)
  static let onLight = Color(hex: 0x0B0B0C)
  static let hairline = Color.white.opacity(0.1)
  static let hairlineStrong = Color.white.opacity(0.14)
  static let field = Color.white.opacity(0.06)
  static let surfaceSubtle = Color.white.opacity(0.08)
  static let badgeScrim = Color.black.opacity(0.35)
  static let gold = Color(red: 240 / 255, green: 180 / 255, blue: 120 / 255).opacity(0.85)
  /** `Colors.green`: a mission done. */
  static let green = Color(red: 140 / 255, green: 220 / 255, blue: 120 / 255).opacity(0.85)

  static let gutter: CGFloat = 24
  static let pillHeight: CGFloat = 56
}

/// `Camera` in theme.ts — 13's full-screen viewfinder (2026-11-18).
enum CameraTokens {
  /// The viewfinder runs from the top edge to the shutter bar; its bottom corners are rounded.
  static let viewfinderRadius: CGFloat = 32
  static let viewfinderBg = Color(hex: 0x0A0A0C)

  static let headerPaddingX: CGFloat = 20
  static let headerPaddingTop: CGFloat = 8
  /// Both side slots, equal so the counter sits on the centre line.
  static let headerSideWidth: CGFloat = 76
  static let countdownTop: CGFloat = 12
  /// Under the safe area: where "Next photo" starts — directly under the roll
  /// counter since 1.3.0 (the missions capsule moved to the header's top right).
  static let armedOffset: CGFloat = 72
  /// The compact missions capsule in the header's right slot: target and "1/3".
  static let missionsTop: CGFloat = 6
  static let missionsHeight: CGFloat = 32
  static let missionsPaddingX: CGFloat = 11
  static let missionsGap: CGFloat = 5
  static let missionsIcon: CGFloat = 12
  static let missionsFont: CGFloat = 13

  static let scrimTop: [Color] = [.black.opacity(0.45), .black.opacity(0)]
  static let scrimTopHeight: CGFloat = 130
  static let scrimBottom: [Color] = [.black.opacity(0), .black.opacity(0.4)]
  static let scrimBottomHeight: CGFloat = 110

  /// "17 left": the numeral warms from this many down.
  static let counterLowAt = 3
  static let counterLow = Color(red: 240 / 255, green: 180 / 255, blue: 120 / 255).opacity(0.95)
  static let counterSuffix = Theme.text.opacity(0.55)

  /// Flash · zoom · flip along the frame's bottom edge.
  static let controlsHeight: CGFloat = 76
  static let controlsPaddingX: CGFloat = 24
  static let controlsPaddingBottom: CGFloat = 16
  static let controlSize: CGFloat = 44
  static let flashOff = Theme.text.opacity(0.6)

  static let zoomGap: CGFloat = 3
  static let zoomPaddingY: CGFloat = 4
  static let zoomPaddingX: CGFloat = 5
  static let zoomPillMinWidth: CGFloat = 42
  static let zoomPillHeight: CGFloat = 30
  static let zoomFontSize: CGFloat = 13
  static let zoomSelectedBg = Theme.text.opacity(0.16)
  static let zoomText = Theme.text.opacity(0.55)

  /// The "Your photos" tile left of the shutter, and the bottom row.
  static let tileSize: CGFloat = 46
  static let tileRadius: CGFloat = 12
  static let tileIcon = Theme.text.opacity(0.85)
  static let bottomPaddingX: CGFloat = 24
  static let bottomPaddingTop: CGFloat = 10
  static let bottomPaddingBottom: CGFloat = 16

  static let shutterSize: CGFloat = 76
  static let shutterRing: CGFloat = 3
  static let shutterRingColor = Theme.text.opacity(0.5)
  static let shutterDisc: CGFloat = 60
  static let shutterPressed: CGFloat = 0.86

  /// The status pill inside the frame's bottom edge.
  static let noteInset: CGFloat = 14
  static let noteBg = Color.black.opacity(0.52)
  static let noteBorder = Color.white.opacity(0.09)
  static let noteColor = Theme.text.opacity(0.8)

  static let queueColor = Theme.text.opacity(0.45)

  /// The countdown "01 d 23 h": the leading unit brighter than the trailing one.
  static let countdownValue: [Color] = [Theme.text, Theme.text.opacity(0.55)]
  static let countdownUnit: [Color] = [Theme.text.opacity(0.3), Theme.text.opacity(0.2)]
}

/// The gallery before the reveal (2026-11-23): the developing state as every
/// photo so far — the guest's own sharp, everyone else's as a smudge.
enum GalleryTokens {
  /// The event image heads the page, from the physical top edge.
  static let coverRatio: CGFloat = 0.46
  /// Where the title starts, as a share of the cover's height.
  static let titleAt: CGFloat = 0.5
  static let coverFade = Gradient(stops: [
    .init(color: Theme.bg.opacity(0.3), location: 0),
    .init(color: Theme.bg.opacity(0.1), location: 0.3),
    .init(color: Theme.bg.opacity(0.8), location: 0.75),
    .init(color: Theme.bg, location: 1),
  ])
  static let titleSize: CGFloat = 40
  static let countdownSize: CGFloat = 52
  static let countdownUnitSize: CGFloat = 13
  static let countdownGap: CGFloat = 10
  static let countsTop: CGFloat = 14
  static let actionsTop: CGFloat = 20
  static let actionsGap: CGFloat = 10
  static let ledeTop: CGFloat = 14
  static let gridTop: CGFloat = 24

  /// Three to a row, as the album and Your photos.
  static let columns = 3
  static let gap: CGFloat = 3
  static let tileAspect: CGFloat = 3 / 4
  static let tileRadius: CGFloat = 4
  static let tileBg = Color(hex: 0x141316)
  /// Name and time on someone else's tile, on a scrim at its foot.
  static let tileScrim: [Color] = [.black.opacity(0), .black.opacity(0.55)]
  static let tileScrimHeight: CGFloat = 46
  static let tilePadding: CGFloat = 7
  static let tileNameSize: CGFloat = 11
  static let tileTimeSize: CGFloat = 10
  static let tileName = Theme.text.opacity(0.9)
  static let tileTime = Theme.text.opacity(0.6)
  static let badgeSize: CGFloat = 22
  static let badgeIcon: CGFloat = 11
  static let badgeInset: CGFloat = 6

  /// A smudge is decoded this small and stretched to the tile.
  static let smudgeShort = 24
  static let smudgeLong = 32

  /// A tile's picture is decoded at most this many pixels along its long edge
  /// (an album can hold hundreds), and this many stay in memory.
  static let thumbPixels = 400
  static let thumbCacheLimit = 150
}

/// The album of a developed moment (2026-11-23), under the gallery's header
/// and on its grid: what it adds to `GalleryTokens`.
enum AlbumTokens {
  /// "Get LEFT": the one glass capsule, over the event image's fade.
  static let capsuleHeight: CGFloat = 48
  static let capsulePaddingX: CGFloat = 22
  static let capsuleGap: CGFloat = 8
  static let capsuleIcon: CGFloat = 15
  static let noteTop: CGFloat = 12
  /// Loading, empty and error, in the grid's place.
  static let stateTop: CGFloat = 40
  static let stateGap: CGFloat = 16
  static let retryWidth: CGFloat = 180

  /// "Demo": a quiet tag beside an eyebrow, and in the camera's header.
  static let demoGap: CGFloat = 8
  static let demoPaddingX: CGFloat = 8
  static let demoHeight: CGFloat = 20
  static let demoSize: CGFloat = 10
  static let demoTracking: CGFloat = 1.2
  static let demoBg = Color.white.opacity(0.1)
}

/// 11's invitation (1.3.0) — `InviteCard` in theme.ts.
enum InviteTokens {
  /// The picture as the whole screen's background: clear at the top, dark
  /// only behind the text, the name field and the button.
  static let fullFade = Gradient(stops: [
    .init(color: Theme.bg.opacity(0), location: 0.42),
    .init(color: Theme.bg.opacity(0.45), location: 0.62),
    .init(color: Theme.bg.opacity(0.82), location: 0.82),
    .init(color: Theme.bg.opacity(0.94), location: 1),
  ])
  /// The picture in a box above a host's list of names: dimmed all over, so
  /// the text reads on a bright one.
  static let compactFade = Gradient(stops: [
    .init(color: Theme.bg.opacity(0.3), location: 0),
    .init(color: Theme.bg.opacity(0.74), location: 0.4),
    .init(color: Theme.bg.opacity(0.94), location: 1),
  ])
  static let boxHeight: CGFloat = 250
  static let boxRadius: CGFloat = 24
  static let boxTop: CGFloat = 16
  static let boxPaddingBottom: CGFloat = 18
  static let paddingX: CGFloat = 4
  static let chipPaddingX: CGFloat = 12
  static let chipPaddingY: CGFloat = 6
  static let chipGap: CGFloat = 6
  static let chipIcon: CGFloat = 11
  static let chipFont: CGFloat = 12
  static let chipBg = Theme.bg.opacity(0.5)
  static let chipBorder = Color.white.opacity(0.14)
  static let chipBottom: CGFloat = 12
  static let nameSize: CGFloat = 40
  static let nameGap: CGFloat = 14
  static let factsGap: CGFloat = 7
  static let factGap: CGFloat = 8
  static let factIcon: CGFloat = 13
  static let factFont: CGFloat = 14
  static let factColor = Theme.text.opacity(0.78)
  /// Between the invitation and the name field under it.
  static let formTop: CGFloat = 24
  /// The headline under the box when the host listed names.
  static let listHeadline: CGFloat = 34
}

/// The guest book (1.3.0) — `Guestbook` in theme.ts. A print's text is part of
/// the drawing: sizes are fractions of its width and do not follow Dynamic Type.
enum GuestbookTokens {
  static let paper = Color(hex: 0xF6F3EC)
  static let paperEdge = Color(hex: 0xDCD7CC)
  static let ink = Color(hex: 0x23201C)
  static let inkSoft = Color(hex: 0x23201C).opacity(0.5)
  static let photoBg = Color(hex: 0xD9D5CC)
  static let photoEdge = Color.black.opacity(0.14)
  static let photoRadius: CGFloat = 2
  /// Corner radius as a fraction of the width, and its least value.
  static let radius: CGFloat = 0.022
  static let radiusMin: CGFloat = 3
  /// The paper border around the picture, as a fraction of the width.
  static let frame: CGFloat = 0.062
  /// The written strip under the picture.
  static let foot: CGFloat = 0.3
  static let noteSize: CGFloat = 0.1
  static let authorSize: CGFloat = 0.075
  static let authorMin: CGFloat = 10
  /// A note without a picture: larger words on the same print.
  static let textOnlyNoteSize: CGFloat = 0.115
  static let shadow = Color.black.opacity(0.35)
  static let shadowRadius: CGFloat = 9
  static let shadowY: CGFloat = 5
  /// Degrees; the grid's prints lie slightly askew, in this order.
  static let tilt: [Double] = [-2.2, 1.6, 1.2, -1.8, -0.8, 2.3]

  static let headerGap: CGFloat = 20
  static let introGap: CGFloat = 10
  static let introBottom: CGFloat = 28
  static let gridGap: CGFloat = 18
  static let gridBottom: CGFloat = 80
  static let gridNoteLines = 2
  static let pollSeconds: UInt64 = 20

  /// The row that advertises the book under the gallery's and the album's
  /// header and at the top of Your photos.
  static let teaserRadius: CGFloat = 18
  static let teaserPadding: CGFloat = 10
  static let teaserGap: CGFloat = 12
  static let teaserCopyGap: CGFloat = 1
  static let teaserTitle: CGFloat = 17
  static let teaserLine: CGFloat = 13
  static let teaserBg = Color.white.opacity(0.05)
  static let teaserBorder = Color.white.opacity(0.1)
  static let teaserIconBox: CGFloat = 40
  static let teaserIconRadius: CGFloat = 10
  static let teaserIcon: CGFloat = 18
  static let teaserIconTilt: Double = -6
  static let teaserChevron: CGFloat = 13
  static let teaserMarginX: CGFloat = 12
  static let teaserTop: CGFloat = 18
  static let teaserShotsBottom: CGFloat = 18

  /// "Add to the guest book": two rows on a sheet.
  static let chooserGap: CGFloat = 10
  static let chooserRowGap: CGFloat = 14
  static let chooserPadding: CGFloat = 14
  static let chooserRadius: CGFloat = 20
  static let chooserIconBox: CGFloat = 44
  static let chooserIconBg = Color.white.opacity(0.08)
  static let chooserIcon: CGFloat = 18
  static let chooserUsedOpacity: Double = 0.45

  /// The composer: the print, as wide as this share of the screen.
  static let composeWidth: CGFloat = 0.62
  static let composeGap: CGFloat = 22
  static let composeTilt: Double = -3
  static let noteMax = 150
  static let fieldRadius: CGFloat = 18
  static let fieldPadding: CGFloat = 16
  static let fieldMinHeight: CGFloat = 96
  /// The polaroid's picture: a centred square, this many pixels a side.
  static let photoPixels: CGFloat = 1080
  static let photoQuality: CGFloat = 0.8

  /// An entry opened large.
  static let detailBackdrop = Color.black.opacity(0.92)
  static let detailInset: CGFloat = 36
  static let detailActionGap: CGFloat = 18
  static let detailActionsBottom: CGFloat = 24
  static let detailButton: CGFloat = 48
  static let chromeInset: CGFloat = 12
}

/// The developing state's countdown: days, hours and minutes; minutes and
/// seconds in the last hour (the web camera's `renderCountdown()`).
func galleryCountdownParts(to end: Date, now: Date = .now) -> [(value: String, unit: String)] {
  let total = max(0, Int(end.timeIntervalSince(now)))
  let days = total / 86_400, hours = (total % 86_400) / 3600, minutes = (total % 3600) / 60, seconds = total % 60
  let pad = { (n: Int) in String(format: "%02d", n) }
  if days > 0 { return [(pad(days), "d"), (pad(hours), "h"), (pad(minutes), "m")] }
  if hours > 0 { return [(pad(hours), "h"), (pad(minutes), "m")] }
  return [(pad(minutes), "m"), (pad(seconds), "s")]
}

/// A tile's time left: "01d 23h", "05h 12m", "12m 05s" (the web's `tileCountdown()`).
func tileCountdown(to end: Date, now: Date = .now) -> String {
  countdownParts(to: end, now: now).map { $0.value + $0.unit }.joined(separator: " ")
}

/// The two units of `countdownParts()` in `lib/event-end.ts`: "01 d 23 h",
/// "05 h 12 m", "12 m 40 s".
func countdownParts(to end: Date, now: Date = .now) -> [(value: String, unit: String)] {
  let total = max(0, Int(end.timeIntervalSince(now)))
  let days = total / 86_400, hours = (total % 86_400) / 3600, minutes = (total % 3600) / 60, seconds = total % 60
  let pad = { (n: Int) in String(format: "%02d", n) }
  if days > 0 { return [(pad(days), "d"), (pad(hours), "h")] }
  if hours > 0 { return [(pad(hours), "h"), (pad(minutes), "m")] }
  return [(pad(minutes), "m"), (pad(seconds), "s")]
}

// MARK: Glass

/// The app's `Glass`: Liquid Glass on iOS 26, a blur with a tint before it,
/// a solid surface under Reduce Transparency. Only over imagery, never glass
/// on glass, and never fade a glass view itself (fade a wrapper).
struct GlassBackground<S: Shape>: ViewModifier {
  let shape: S
  var interactive = false
  @Environment(\.accessibilityReduceTransparency) private var reduceTransparency

  @ViewBuilder
  func body(content: Content) -> some View {
    if reduceTransparency {
      content.background(Theme.card, in: shape)
        .overlay(shape.stroke(Theme.hairline, lineWidth: 1))
    } else if #available(iOS 26.0, *) {
      content.glassEffect(interactive ? .regular.interactive() : .regular, in: shape)
    } else {
      content.background(.ultraThinMaterial, in: shape)
        .overlay(shape.stroke(Theme.hairline, lineWidth: 1))
    }
  }
}

extension View {
  func glass<S: Shape>(_ shape: S, interactive: Bool = false) -> some View {
    modifier(GlassBackground(shape: shape, interactive: interactive))
  }
}

/// The three families the app loads (`hooks/use-app-fonts.ts`), bundled in
/// `Fonts/`. Falls back to the system's when a face is missing.
enum Fonts {
  /// Newsreader Light: headlines.
  static func display(_ size: CGFloat) -> Font { .custom("Newsreader-Light", size: size, relativeTo: .largeTitle) }
  /// Newsreader Light Italic: the emphasised word in a headline.
  static func displayItalic(_ size: CGFloat) -> Font { .custom("Newsreader-LightItalic", size: size, relativeTo: .largeTitle) }
  /// DM Serif Display: numerals (the roll counter, the countdown).
  static func numeral(_ size: CGFloat) -> Font { .custom("DMSerifDisplay-Regular", size: size, relativeTo: .title) }
  static func body(_ size: CGFloat = 16) -> Font { .custom("Inter-Regular", size: size, relativeTo: .body) }
  static func medium(_ size: CGFloat = 16) -> Font { .custom("Inter-Medium", size: size, relativeTo: .body) }
  /// Uppercase eyebrow labels.
  static func label(_ size: CGFloat = 11) -> Font { .custom("Inter-Medium", size: size, relativeTo: .caption) }
}

extension Color {
  init(hex: UInt32) {
    self.init(
      red: Double((hex >> 16) & 0xFF) / 255,
      green: Double((hex >> 8) & 0xFF) / 255,
      blue: Double(hex & 0xFF) / 255
    )
  }
}

/// The off-white pill, the app's primary button (`PillButton`). Gives on
/// press-in like `PressScale`.
struct PillButtonStyle: ButtonStyle {
  var light = true
  @Environment(\.isEnabled) private var isEnabled

  func makeBody(configuration: Configuration) -> some View {
    configuration.label
      .font(Fonts.medium(16))
      .frame(maxWidth: .infinity, minHeight: Theme.pillHeight)
      .foregroundStyle(light ? Theme.onLight : Theme.text)
      .background(light ? Theme.text : Theme.field, in: Capsule())
      .opacity(isEnabled ? 1 : 0.35)
      .scaleEffect(configuration.isPressed ? 0.97 : 1)
      .animation(.spring(response: 0.25, dampingFraction: 1), value: configuration.isPressed)
  }
}

/// Small eyebrow above a headline.
struct Eyebrow: View {
  let text: String
  var body: some View {
    Text(text.uppercased())
      .font(Fonts.label())
      .tracking(1.6)
      .foregroundStyle(Theme.textFaint)
  }
}

/// "Demo" — marks the moment `start_demo()` made, so nobody takes the sample
/// guests for their own.
struct DemoTag: View {
  var body: some View {
    Text("DEMO")
      .font(Fonts.label(AlbumTokens.demoSize))
      .tracking(AlbumTokens.demoTracking)
      .foregroundStyle(Theme.textMuted)
      .padding(.horizontal, AlbumTokens.demoPaddingX)
      .frame(height: AlbumTokens.demoHeight)
      .background(AlbumTokens.demoBg, in: Capsule())
      .accessibilityLabel("Demo")
  }
}

/// "What should we *call you?*" — a headline whose second part is italic.
struct Headline: View {
  let plain: String
  let emphasis: String
  var size: CGFloat = 40

  var body: some View {
    (Text(plain).font(Fonts.display(size)) + Text(emphasis).font(Fonts.displayItalic(size)))
      .foregroundStyle(Theme.text)
      .fixedSize(horizontal: false, vertical: true)
  }
}
