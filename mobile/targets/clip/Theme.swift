import SwiftUI
import UIKit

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
  /// The app's `Colors.destructive`: delete, nothing else.
  static let destructive = Color(red: 1, green: 120 / 255, blue: 110 / 255).opacity(0.85)
  static let onLight = Color(hex: 0x0B0B0C)
  static let hairline = Color.white.opacity(0.1)
  static let hairlineStrong = Color.white.opacity(0.14)
  static let field = Color.white.opacity(0.06)
  static let surfaceSubtle = Color.white.opacity(0.08)
  static let surfaceFaint = Color.white.opacity(0.04)
  static let badgeScrim = Color.black.opacity(0.35)
  static let gold = Color(red: 240 / 255, green: 180 / 255, blue: 120 / 255).opacity(0.85)
  /** `Colors.green`: a mission done. */
  static let green = Color(red: 140 / 255, green: 220 / 255, blue: 120 / 255).opacity(0.85)

  /// `Spacing.screenX`.
  static let gutter: CGFloat = 28
  static let pillHeight: CGFloat = 56
}

/// `Springs` in theme.ts, in SwiftUI's two parameters (their `duration` is
/// the response). `settle` is the default, `momentum` only after a release
/// that carried a flick, `press` is touch-down feedback.
enum Motion {
  static let settle = Animation.spring(response: 0.38, dampingFraction: 1)
  static let momentum = Animation.spring(response: 0.42, dampingFraction: 0.82)
  static let press = Animation.spring(response: 0.18, dampingFraction: 1)
  /// The cross-fade that stands in for travel under Reduce Motion (`Viewer.fadeMs`).
  static let fade = Animation.easeOut(duration: 0.18)
}

/// `Press` in theme.ts: how far a control gives under the finger.
enum PressTokens {
  /// Pills and other wide controls.
  static let pill: CGFloat = 0.97
  /// Round icon buttons.
  static let icon: CGFloat = 0.9
  /// Cards and rows.
  static let card: CGFloat = 0.98
  /// Glass controls (`Glass.pressScale`).
  static let glass: CGFloat = 0.94
  /// A print in a grid.
  static let tile: CGFloat = 0.97
}

/// The app's buttons: `PillButton`, `CircleIconButton` and `GlassButton`
/// (`components/ui/pill-button.tsx`, `circle-back-button.tsx`, `glass.tsx`).
enum ButtonTokens {
  /// `PillPaddingY`, and the pill's side padding.
  static let pillPaddingY: CGFloat = 17
  static let pillPaddingX: CGFloat = 28
  static let pillGap: CGFloat = 8
  static let pillIcon: CGFloat = 16
  static let pillFont: CGFloat = 16
  /// The primary pill's top highlight and drop shadow (`Shadows.pill`).
  static let pillHighlight = Color.white.opacity(0.8)
  static let pillShadow = Color.black.opacity(0.3)
  static let pillShadowRadius: CGFloat = 6
  static let pillShadowY: CGFloat = 2
  /// `Colors.glassButton`: the quiet pill inside a sheet.
  static let quietFill = Color.white.opacity(0.11)
  static let disabledOpacity: Double = 0.4

  /// `CircleIconButton`: 38 pt, drawn; 44 pt, touched.
  static let circleSize: CGFloat = 38
  static let circleIcon: CGFloat = 16
  static let circleDisabledOpacity: Double = 0.3
  static let minTarget: CGFloat = 44

  /// `Glass` in theme.ts: the round control and the capsule with a label.
  static let glassSize: CGFloat = 44
  static let glassIcon: CGFloat = 18
  static let capsuleHeight: CGFloat = 36
  static let capsulePaddingX: CGFloat = 14
  static let capsuleGap: CGFloat = 7
  static let capsuleIcon: CGFloat = 15
  /// `Typography.durationPill` is Inter SemiBold 11; the clip bundles Regular
  /// and Medium only, so Medium a size up stands in.
  static let capsuleFont: CGFloat = 12
}

/// The app's bottom sheet (`components/ui/sheet.tsx`): a solid card with
/// rounded top corners and a handle. In the clip it is the system's sheet,
/// which brings the drag down to dismiss.
enum SheetTokens {
  /// `Radii.sheetSm`.
  static let radius: CGFloat = 26
  /// `DisplaySize.xs`: a sheet's headline.
  static let headline: CGFloat = 26
}

extension View {
  /// The app's sheet surface on the system's sheet: `Colors.card`, the top
  /// corners, the handle. Swipe down dismisses.
  func sheetSurface() -> some View {
    presentationDragIndicator(.visible)
      .presentationBackground(Theme.card)
      .presentationCornerRadius(SheetTokens.radius)
  }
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

  /// The last-shot tile left of the shutter, and the bottom row.
  static let tileSize: CGFloat = 46
  /// The upload count -> the invite tile.
  static let queueGap: CGFloat = 12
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

  /// Three to a row, as the album and the gallery (`Album.columns`, `gap`,
  /// `gridPaddingX`, `Album.tile`).
  static let columns = 3
  static let gap: CGFloat = 4
  static let gridPaddingX: CGFloat = 8
  static let gridBottom: CGFloat = 48
  static let tileAspect: CGFloat = 3 / 4
  static let tileRadius: CGFloat = 10
  static let tileBg = Color(hex: 0x141316)
  /// A frame with no smudge yet (`Album.developing.frameFill`).
  static let frameFill = Color.white.opacity(0.05)
  /// Over the smudge, so the name and the countdown read.
  static let smudgeDim = Color(red: 8 / 255, green: 8 / 255, blue: 10 / 255).opacity(0.18)
  /// The photographer's name at a print's foot, in Newsreader italic, on a fade.
  static let tileScrim: [Color] = [.black.opacity(0), .black.opacity(0.5)]
  static let tileScrimHeight: CGFloat = 40
  static let captionPaddingX: CGFloat = 7
  static let captionPaddingBottom: CGFloat = 6
  static let tileNameSize: CGFloat = 12
  /// The small glass countdown in the middle of a hidden print.
  static let timeHeight: CGFloat = 22
  static let timePaddingX: CGFloat = 8
  static let timeGap: CGFloat = 4
  static let timeIcon: CGFloat = 10
  static let timeFont: CGFloat = 11
  /// The glass target on a mission photo, top right.
  static let badgeSize: CGFloat = 24
  static let badgeIcon: CGFloat = 12
  static let badgeInset: CGFloat = 6

  /// A smudge is decoded this small and stretched to the tile.
  static let smudgeShort = 24
  static let smudgeLong = 32

  /// A tile's picture is decoded at most this many pixels along its long edge
  /// (an album can hold hundreds), and this many stay in memory.
  static let thumbPixels = 400
  static let thumbCacheLimit = 150
  /// Smudge -> thumbnail in the developed album (the app's `PhotoTile.fadeMs`).
  static let thumbFade: Double = 0.32
}

/// The header of the gallery and the album — the app's `AlbumHero` and
/// `DevelopingHero` (`Album.hero`, `Album.developing` in theme.ts): the event
/// image over two thirds of the screen, going dark towards the centred name,
/// the countdown or the two counts, and a row of glass capsules.
enum HeroTokens {
  /// The fade on top of the page that slides over the image (`PageFade`).
  static let pageFadeHeight: CGFloat = 96
  static let pageFade = Gradient(stops: [
    .init(color: Theme.bg.opacity(0), location: 0),
    .init(color: Theme.bg.opacity(0.7), location: 0.55),
    .init(color: Theme.bg, location: 1),
  ])
  static let heightRatio: CGFloat = 0.66
  static let minHeight: CGFloat = 420
  static let paddingX: CGFloat = 24
  static let paddingBottom: CGFloat = 20
  /// A trace of shade for the status bar, clear in the middle, the page's own dark at the foot.
  static let shade = Gradient(stops: [
    .init(color: Theme.bg.opacity(0.4), location: 0),
    .init(color: Theme.bg.opacity(0), location: 0.22),
    .init(color: Theme.bg.opacity(0.72), location: 0.68),
    .init(color: Theme.bg, location: 1),
  ])
  /// `DisplaySize.xl`.
  static let titleSize: CGFloat = 38
  static let titleLines = 3
  static let demoGap: CGFloat = 12

  /// The developing state: the countdown and "N photos so far".
  static let countdownGap: CGFloat = 18
  static let unitGap: CGFloat = 14
  static let valueUnitGap: CGFloat = 5
  static let countdownSize: CGFloat = 60
  static let countdownUnitSize: CGFloat = 15
  static let statGap: CGFloat = 12

  /// The developed album: "124 PHOTOS | 18 PEOPLE".
  static let statsTop: CGFloat = 14
  static let statsGap: CGFloat = 18
  static let statLabelGap: CGFloat = 7
  static let statValueSize: CGFloat = 22
  static let statLabelSize: CGFloat = 11
  static let statLabelTracking: CGFloat = 1.32
  static let dividerHeight: CGFloat = 18

  static let actionsTop: CGFloat = 22
  static let actionGap: CGFloat = 10
  static let noteTop: CGFloat = 14
  /// "Get the LEFT app" under the note, while the event runs.
  static let linkTop: CGFloat = 6
  static let linkGap: CGFloat = 6
  static let linkIcon: CGFloat = 14
  static let linkPaddingY: CGFloat = 8
  /// Opened from the camera's tile: wait for the first layout, then scroll
  /// to the guest's own photo.
  static let focusDelay: Double = 0.12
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
  /// Handwriting runs larger than type at the same size.
  static let noteSize: CGFloat = 0.115
  static let authorSize: CGFloat = 0.085
  static let authorMin: CGFloat = 11
  /// Room at each side of a written line, in font sizes: the handwriting's
  /// strokes swing past their letter's box.
  static let inkOverhang: CGFloat = 0.3
  /// A note without a picture: larger words on the same print.
  static let textOnlyNoteSize: CGFloat = 0.135
  /// A picture that has not developed yet.
  static let fog = Color(hex: 0xCFCABF)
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
  /// header.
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
  static let teaserIcon: CGFloat = 19
  static let teaserIconTilt: Double = -6
  static let teaserChevron: CGFloat = 14
  static let teaserMarginX: CGFloat = 12
  static let teaserTop: CGFloat = 18

  /// "Add to the guest book": two rows on a sheet.
  static let chooserGap: CGFloat = 10
  static let chooserRowGap: CGFloat = 14
  static let chooserPadding: CGFloat = 14
  static let chooserRadius: CGFloat = 20
  static let chooserIconBox: CGFloat = 44
  static let chooserIconBg = Color.white.opacity(0.08)
  static let chooserIcon: CGFloat = 18
  static let chooserChevron: CGFloat = 15
  static let chooserCopyGap: CGFloat = 2
  static let chooserUsedOpacity: Double = 0.45

  /// The composer: the print, as wide as this share of the screen.
  static let composeWidth: CGFloat = 0.62
  static let composeGap: CGFloat = 22
  /// The print comes out of a slot, lands askew, and its picture develops
  /// out of grey while the note is written (`Guestbook.compose`).
  static let slotHeight: CGFloat = 12
  static let slotOverhang: CGFloat = 16
  static let slotColor = Color(hex: 0x050505)
  static let slotBorder = Theme.text.opacity(0.16)
  static let windowPad: CGFloat = 18
  static let eject = Animation.spring(response: 0.9, dampingFraction: 0.82)
  static let ejectSeconds: Double = 0.9
  static let drop: CGFloat = 14
  static let composeTilt: Double = -3
  static let developDelay: Double = 0.25
  static let developSeconds: Double = 2.6
  static let composeFade: Double = 0.26
  static let countTop: CGFloat = 8
  /// A print's height over its width: the border, the picture and the foot.
  /// How far the print travels out of the slot.
  static let printAspect: CGFloat = 1.24
  static let noteMax = 150
  static let fieldRadius: CGFloat = 18
  static let fieldPadding: CGFloat = 16
  static let fieldMinHeight: CGFloat = 96
  /// The polaroid's picture: a centred square, this many pixels a side.
  static let photoPixels: CGFloat = 1080
  static let photoQuality: CGFloat = 0.8
  /// The top bar under the status bar, on the guest book's covers.
  static let barTop: CGFloat = 16

  /// The polaroid camera (`Guestbook.camera`): a square viewfinder that opens
  /// on the front camera.
  static let cameraRadius: CGFloat = 28
  static let cameraFrameBg = Color(hex: 0x0A0A0A)
  static let cameraNoteTop: CGFloat = 18
  static let cameraControlsBottom: CGFloat = 24
  static let cameraSide: CGFloat = 64

  /// An empty book's picture (`GuestbookWall`): a lit white wall with sample
  /// prints taped to it.
  static let wallAspect: CGFloat = 0.92
  static let wallRadius: CGFloat = 22
  static let wallLight = Gradient(stops: [
    .init(color: Color(hex: 0xF7F5F0), location: 0),
    .init(color: Color(hex: 0xEFECE5), location: 0.55),
    .init(color: Color(hex: 0xDEDAD1), location: 1),
  ])
  static let wallCorner: [Color] = [
    Color(red: 60 / 255, green: 52 / 255, blue: 40 / 255).opacity(0.10),
    Color(red: 60 / 255, green: 52 / 255, blue: 40 / 255).opacity(0),
    Color(red: 60 / 255, green: 52 / 255, blue: 40 / 255).opacity(0.08),
  ]
  /// Each print: left and top edge and width as shares of the wall, its tilt, the tape's own.
  static let wallSpots: [(x: CGFloat, y: CGFloat, width: CGFloat, tilt: Double, tape: Double)] = [
    (0.05, 0.08, 0.36, -5, 3),
    (0.44, 0.05, 0.26, 3, -6),
    (0.6, 0.4, 0.35, 5, -2),
    (0.27, 0.56, 0.27, -3, 5),
  ]
  /// The tape, in print widths; `tapeOver` of it stands above the print's edge.
  static let tapeWidth: CGFloat = 0.36
  static let tapeHeight: CGFloat = 0.1
  static let tapeOver: CGFloat = 0.45
  static let tapeColor = Color(red: 222 / 255, green: 208 / 255, blue: 170 / 255).opacity(0.82)
  /// Wall → copy → button.
  static let wallGap: CGFloat = 22

  /// An entry opened large (`Guestbook.detail`).
  static let detailScrim = Color.black.opacity(0.88)
  static let detailInset: CGFloat = 36
  static let detailActionGap: CGFloat = 18
  /// The buttons under the print, above the home indicator (the app's 54 is
  /// from the screen's edge).
  static let detailActionsBottom: CGFloat = 20
  static let detailCountWidth: CGFloat = 56
  static let detailCountFont: CGFloat = 12
  /// ✕, "2 / 7" and the bin at the top, under the safe area (the app's `topInset`, `topSide`).
  static let detailTopInset: CGFloat = 8
  static let detailTopSide: CGFloat = 16
  /// A drag down wakes after this, and gives way to a sideways one.
  static let detailDragSlop: CGFloat = 14
  /// Released past this distance, or with a flick projected this far, the print leaves.
  static let detailDismissDistance: CGFloat = 120
  static let detailFlick: CGFloat = 225
  static let detailLeave: Double = 0.2
  /// The page shows through again over this share of the screen's height.
  static let detailFadeOver: CGFloat = 0.4
  /// The print's size at the bottom of the screen.
  static let detailDragScale: CGFloat = 0.8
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

  /// Caveat is in the bundle (`Fonts/Caveat_500Medium.ttf`, `Caveat_400Regular.ttf`,
  /// listed under `UIAppFonts`). Asked once; without it the system's serif
  /// in italic stands in, as before 1.3.0.
  private static let hasHand = UIFont(name: "Caveat-Medium", size: 12) != nil
    && UIFont(name: "Caveat-Regular", size: 12) != nil

  /// Caveat Medium: what is written on a polaroid (`Typography.hand`). A
  /// fixed size: a print's text is part of the drawing.
  static func hand(_ size: CGFloat) -> Font {
    if hasHand { return Font.custom("Caveat-Medium", fixedSize: size) }
    return Font.system(size: size * 0.85, weight: .regular, design: .serif).italic()
  }
  /// Caveat Regular: the signature under it (`Typography.handSoft`).
  static func handSoft(_ size: CGFloat) -> Font {
    if hasHand { return Font.custom("Caveat-Regular", fixedSize: size) }
    return Font.system(size: size * 0.85, weight: .regular, design: .serif).italic()
  }
  /// Newsreader Light Italic at a fixed size: the photographer on a print.
  static func caption(_ size: CGFloat) -> Font { Font.custom("Newsreader-LightItalic", fixedSize: size) }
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

// MARK: Buttons

/// The app's `PressScale`: a control gives under the finger on touch-down, on
/// `Springs.press`, and springs back on release; the action commits on
/// release inside the target. It stays on under Reduce Motion — a few percent
/// of scale is feedback, not travel.
struct PressScaleStyle: ButtonStyle {
  var scale: CGFloat = PressTokens.glass

  func makeBody(configuration: Configuration) -> some View {
    configuration.label
      .scaleEffect(configuration.isPressed ? scale : 1)
      .animation(Motion.press, value: configuration.isPressed)
  }
}

/// The app's `PillButton`, a full-width pill.
///
/// - `primary`: off-white fill, dark text, a top highlight and a drop shadow —
///   a screen's one committing action.
/// - `secondary`: no fill, a hairline border, off-white text.
/// - `quiet`: the app's `glass` variant — a flat translucent fill and a
///   hairline, the quiet button on a sheet.
///
/// **Liquid Glass on iOS 26** (2026-11-29, the user: "more iOS-like buttons
/// across the clip"): the primary pill is glass tinted off-white, the others
/// clear glass, all reacting to the finger as the system's do; a disabled
/// primary is clear glass with dim text. Before iOS 26, and under Reduce
/// Transparency, the drawn surfaces above.
///
/// A `Label` as the button's label puts a 16 pt icon in front of the text.
struct PillButtonStyle: ButtonStyle {
  enum Variant {
    case primary, secondary, quiet
  }

  let variant: Variant
  @Environment(\.isEnabled) private var isEnabled
  @Environment(\.accessibilityReduceTransparency) private var reduceTransparency

  init(_ variant: Variant = .primary) {
    self.variant = variant
  }

  private var glass: Bool {
    if #available(iOS 26.0, *) { return !reduceTransparency }
    return false
  }

  private var tint: Color {
    if glass {
      if !isEnabled { return Theme.textDim }
      return variant == .primary ? Theme.onLight : Theme.text
    }
    return variant == .primary ? Theme.onLight : Theme.text
  }

  func makeBody(configuration: Configuration) -> some View {
    configuration.label
      .labelStyle(PillLabelStyle())
      .font(Fonts.medium(ButtonTokens.pillFont))
      .lineLimit(1)
      .foregroundStyle(tint)
      .padding(.vertical, ButtonTokens.pillPaddingY)
      .padding(.horizontal, ButtonTokens.pillPaddingX)
      .frame(maxWidth: .infinity, minHeight: Theme.pillHeight)
      .modifier(PillBackground(variant: variant, glass: glass, enabled: isEnabled))
      .contentShape(Capsule())
      // Glass shows "off" through its tint and text; a drawn pill by fading.
      .opacity(isEnabled || glass ? 1 : ButtonTokens.disabledOpacity)
      .scaleEffect(configuration.isPressed ? PressTokens.pill : 1)
      .animation(Motion.press, value: configuration.isPressed)
      .animation(.easeInOut(duration: 0.2), value: isEnabled)
  }
}

private struct PillBackground: ViewModifier {
  let variant: PillButtonStyle.Variant
  let glass: Bool
  let enabled: Bool

  @ViewBuilder
  func body(content: Content) -> some View {
    if !glass {
      content.background(PillSurface(variant: variant))
    } else if #available(iOS 26.0, *) {
      if variant == .primary && enabled {
        content.glassEffect(.regular.tint(Theme.text).interactive(), in: Capsule())
      } else {
        content.glassEffect(.regular.interactive(), in: Capsule())
      }
    } else {
      content.background(PillSurface(variant: variant))
    }
  }
}

private struct PillLabelStyle: LabelStyle {
  func makeBody(configuration: Configuration) -> some View {
    HStack(spacing: ButtonTokens.pillGap) {
      configuration.icon
        .font(.system(size: ButtonTokens.pillIcon, weight: .medium))
      configuration.title
    }
  }
}

private struct PillSurface: View {
  let variant: PillButtonStyle.Variant

  var body: some View {
    switch variant {
    case .primary:
      Capsule()
        .fill(Theme.text)
        .overlay(alignment: .top) {
          ButtonTokens.pillHighlight.frame(height: 1)
        }
        .clipShape(Capsule())
        .shadow(
          color: ButtonTokens.pillShadow,
          radius: ButtonTokens.pillShadowRadius,
          x: 0,
          y: ButtonTokens.pillShadowY
        )
    case .secondary:
      Capsule()
        .strokeBorder(Theme.hairlineStrong, lineWidth: 1)
    case .quiet:
      Capsule()
        .fill(ButtonTokens.quietFill)
        .overlay(Capsule().strokeBorder(Theme.hairlineStrong, lineWidth: 1))
    }
  }
}

/// The app's `CircleIconButton`: the round 38 pt control on the page — back,
/// close, plus. `glass` is for one that floats over a picture.
struct CircleIconButton: View {
  enum Variant {
    case flat, outline, light, glass
  }

  let icon: String
  var variant: Variant = .flat
  /// What VoiceOver says.
  let label: String
  let action: () -> Void
  @Environment(\.isEnabled) private var isEnabled

  @Environment(\.accessibilityReduceTransparency) private var reduceTransparency

  /// Every round control but the light one is glass on iOS 26 (2026-11-29).
  private var glass: Bool {
    if variant == .glass { return true }
    if #available(iOS 26.0, *) { return variant != .light && !reduceTransparency }
    return false
  }

  private var tint: Color {
    if variant == .light { return Theme.onLight }
    return glass ? Theme.text : Theme.textMuted
  }

  var body: some View {
    let slop = max(0, (ButtonTokens.minTarget - ButtonTokens.circleSize) / 2)
    Button(action: action) {
      Image(systemName: icon)
        .font(.system(size: ButtonTokens.circleIcon, weight: .medium))
        .foregroundStyle(tint)
        .frame(width: ButtonTokens.circleSize, height: ButtonTokens.circleSize)
        .modifier(CircleSurface(variant: glass ? .glass : variant))
        // 38 pt is under the 44 pt minimum; the slop carries it there.
        .padding(slop)
        .contentShape(Rectangle())
        .padding(-slop)
    }
    .buttonStyle(PressScaleStyle(scale: PressTokens.icon))
    .opacity(isEnabled ? 1 : ButtonTokens.circleDisabledOpacity)
    .accessibilityLabel(label)
  }
}

private struct CircleSurface: ViewModifier {
  let variant: CircleIconButton.Variant

  @ViewBuilder
  func body(content: Content) -> some View {
    switch variant {
    case .flat:
      content.background(Theme.surfaceSubtle, in: Circle())
    case .outline:
      content
        .background(Theme.surfaceFaint, in: Circle())
        .overlay(Circle().strokeBorder(Theme.hairline, lineWidth: 1))
    case .light:
      content.background(Theme.text, in: Circle())
    case .glass:
      content.glass(Circle(), interactive: true)
    }
  }
}

/// The app's `GlassButton`: a round 44 pt glass control, or — with a `title` —
/// a 36 pt glass capsule. For chrome that floats over a picture or a scrim;
/// never on another glass surface. It is dimmed through a wrapper, never the
/// glass itself.
struct GlassButton: View {
  var icon: String?
  var title: String?
  var tint: Color = Theme.text
  /// A 48 pt capsule — the waiting screen's two actions (the user, 2026-11-29).
  var large = false
  /// What VoiceOver says.
  let label: String
  let action: () -> Void
  @Environment(\.isEnabled) private var isEnabled

  private var height: CGFloat { large ? AlbumTokens.capsuleHeight : ButtonTokens.capsuleHeight }

  var body: some View {
    let slop = title == nil ? 0 : max(0, (ButtonTokens.minTarget - height) / 2)
    Button(action: action) {
      face
        .padding(.vertical, slop)
        .contentShape(Rectangle())
        .padding(.vertical, -slop)
    }
    .buttonStyle(PressScaleStyle(scale: PressTokens.glass))
    .opacity(isEnabled ? 1 : ButtonTokens.disabledOpacity)
    .accessibilityLabel(label)
  }

  @ViewBuilder private var face: some View {
    if let title {
      HStack(spacing: ButtonTokens.capsuleGap) {
        if let icon {
          Image(systemName: icon)
            .font(.system(size: large ? AlbumTokens.capsuleIcon : ButtonTokens.capsuleIcon, weight: .medium))
        }
        Text(title)
          .font(Fonts.medium(large ? 15 : ButtonTokens.capsuleFont))
          .lineLimit(1)
      }
      .foregroundStyle(tint)
      .padding(.horizontal, large ? AlbumTokens.capsulePaddingX : ButtonTokens.capsulePaddingX)
      .frame(height: height)
      .glass(Capsule(), interactive: true)
    } else {
      Image(systemName: icon ?? "circle")
        .font(.system(size: ButtonTokens.glassIcon, weight: .medium))
        .foregroundStyle(tint)
        .frame(width: ButtonTokens.glassSize, height: ButtonTokens.glassSize)
        .glass(Circle(), interactive: true)
    }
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

/// The window's own top inset (the status bar, the Dynamic Island).
///
/// A full-screen cover over a cover was laid out without its safe area on a
/// device (2026-11-29: the composer's ✕ and "Add" sat in the status bar), so
/// the guest book's covers pad their top bar from the window, not from the
/// safe area SwiftUI hands them.
@MainActor func windowTopInset() -> CGFloat {
  let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
  let windows = scenes.flatMap(\.windows)
  let window = windows.first(where: \.isKeyWindow) ?? windows.first
  return window?.safeAreaInsets.top ?? 0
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
