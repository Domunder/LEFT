import SwiftUI
import UIKit

/*
  The app's iPhone mocks in the clip (2026-11-29, the user: the intro should
  explain the roll with "the iPhone mock from the camera access screen").

  - `PhoneFrame` is the app's and the website's frame (`phone-frame.tsx`,
    Mockify's iPhone 17 Pro, MIT; `Samples/iphone-frame.png`): the content is
    laid out on a 402 pt canvas and scaled into the display, so the mock is
    the real layout, small.
  - `CameraMockView` is the app's `CameraMock`: the event image in the look
    as the viewfinder, the name and the roll counter under the Dynamic
    Island, the shutter between its tiles. It can take a few photos by itself
    — the shutter gives, the viewfinder blinks, the counter rolls down one.
  - `PhoneStage` stands the phone at the top of a box and lets the box's
    lower edge cut it, going into the page under a gradient, as the app's
    `PermissionPrimer` does.
  - `MissionNoteMock` is "Next photo: …" popping out of the phone, wider than
    it and a little askew (the app's `MissionPhone`).

  Drawings only: nothing is pressable, VoiceOver reads each as one image.
*/

enum PhoneFrameTokens {
  static let frameWidth: CGFloat = 1350
  static let frameHeight: CGFloat = 2760
  static let screenLeft: CGFloat = 0.054815
  static let screenTop: CGFloat = 0.025725
  static let screenWidth: CGFloat = 0.88963
  static let screenHeight: CGFloat = 0.948188
  /// The display's corner radius, as a share of the frame's width.
  static let screenRadius: CGFloat = 0.146667
  static let canvasWidth: CGFloat = 402
  static let canvasHeight: CGFloat =
    (canvasWidth * frameHeight * screenHeight / (frameWidth * screenWidth)).rounded()

  static func height(for width: CGFloat) -> CGFloat { width * frameHeight / frameWidth }
}

/// `CameraMock` in theme.ts, in points of the 402 pt canvas.
enum CameraMockTokens {
  static let viewfinderRadius: CGFloat = 32
  /// Under the Dynamic Island.
  static let top: CGFloat = 74
  static let nameGap: CGFloat = 6
  static let nameSize: CGFloat = 13
  static let counterSize: CGFloat = 40
  static let suffixSize: CGFloat = 16
  static let topFade = [Color(hex: 0x0A0A0B).opacity(0.6), Color(hex: 0x0A0A0B).opacity(0)]
  static let topFadeHeight: CGFloat = 240
  static let barPaddingX: CGFloat = 40
  static let barPaddingTop: CGFloat = 26
  static let barPaddingBottom: CGFloat = 52
  static let tile: CGFloat = 52
  static let tileRadius: CGFloat = 14
  static let tileIcon: CGFloat = 20
  static let shutter: CGFloat = 78
  static let shutterRing: CGFloat = 4
  static let shutterGap: CGFloat = 4

  /// The photos it takes by itself.
  static let firstClick: Double = 1.1
  static let everyClick: Double = 1.5
  static let pressScale: CGFloat = 0.82
  static let blinkOpacity: Double = 0.85
}

/// `PermissionPrimer` / `MissionPhone` in theme.ts: the phone in its box.
enum PhoneStageTokens {
  /// The phone's width as a share of the box's, and its ceiling.
  static let share: CGFloat = 0.7
  static let maxWidth: CGFloat = 280
  /// The lower part of the box, where the phone goes into the page.
  static let fadeShare: CGFloat = 0.42
  static let fade = Gradient(stops: [
    .init(color: Theme.bg.opacity(0), location: 0),
    .init(color: Theme.bg.opacity(0.85), location: 0.65),
    .init(color: Theme.bg, location: 1),
  ])
  /// "Next photo: …": its width over the phone's, where it stands down the
  /// phone (in phone widths), its tilt, and its pop.
  static let noteWidth: CGFloat = 1.3
  static let noteAt: CGFloat = 0.62
  static let noteTilt: Double = -3
  static let noteFromScale: CGFloat = 0.55
  static let noteDelay: Double = 0.7
  static let noteSpring = Animation.spring(response: 0.62, dampingFraction: 0.58)
  static let notePaddingY: CGFloat = 12
  static let notePaddingX: CGFloat = 14
  static let noteRadius: CGFloat = 18
  static let noteBg = Color(hex: 0x1C1B1F).opacity(0.92)
  static let noteShadow = Color.black.opacity(0.45)
}

/// The frame's picture, read once.
private enum PhoneFrameImage {
  static let image: UIImage? = {
    let url = Bundle.main.url(forResource: "iphone-frame", withExtension: "png")
      ?? Bundle.main.url(forResource: "iphone-frame", withExtension: "png", subdirectory: "Samples")
    return url.flatMap { UIImage(contentsOfFile: $0.path) }
  }()
}

/// An iPhone around `content`, which is laid out on the 402 pt canvas.
struct PhoneFrame<Content: View>: View {
  let width: CGFloat
  @ViewBuilder let content: Content

  var body: some View {
    let T = PhoneFrameTokens.self
    let height = T.height(for: width)
    let screenWidth = width * T.screenWidth
    let screenHeight = height * T.screenHeight
    ZStack(alignment: .topLeading) {
      content
        .frame(width: T.canvasWidth, height: T.canvasHeight)
        .scaleEffect(screenWidth / T.canvasWidth, anchor: .topLeading)
        .frame(width: screenWidth, height: screenHeight, alignment: .topLeading)
        .background(Theme.bg)
        .clipShape(RoundedRectangle(cornerRadius: width * T.screenRadius, style: .continuous))
        .offset(x: width * T.screenLeft, y: height * T.screenTop)

      if let frame = PhoneFrameImage.image {
        Image(uiImage: frame)
          .resizable()
          .frame(width: width, height: height)
      } else {
        // Without the picture: a plain bezel, so the mock still reads as a phone.
        RoundedRectangle(cornerRadius: width * T.screenRadius * 1.1, style: .continuous)
          .strokeBorder(Color.white.opacity(0.18), lineWidth: width * T.screenLeft)
          .frame(width: width, height: height)
      }
    }
    .frame(width: width, height: height, alignment: .topLeading)
  }
}

/// The phone at the top of the box it is given, cut off by the box's lower
/// edge and going into the page there. `front` stands over the box at real
/// size, from `PhoneStageTokens.noteAt` down the phone: `front`, what pops out of it.
struct PhoneStage<Screen: View, Front: View>: View {
  @ViewBuilder let screen: Screen
  @ViewBuilder let front: (_ phoneWidth: CGFloat) -> Front

  var body: some View {
    GeometryReader { geo in
      let width = min(PhoneStageTokens.maxWidth, (geo.size.width * PhoneStageTokens.share).rounded())
      ZStack(alignment: .top) {
        PhoneFrame(width: width) { screen }
        LinearGradient(gradient: PhoneStageTokens.fade, startPoint: .top, endPoint: .bottom)
          .frame(height: geo.size.height * PhoneStageTokens.fadeShare)
          .frame(maxHeight: .infinity, alignment: .bottom)
        front(width)
          .padding(.top, width * PhoneStageTokens.noteAt)
      }
      .frame(width: geo.size.width, height: geo.size.height, alignment: .top)
      .clipped()
    }
    .accessibilityElement(children: .ignore)
  }
}

extension PhoneStage where Front == EmptyView {
  init(@ViewBuilder screen: () -> Screen) {
    self.screen = screen()
    self.front = { _ in EmptyView() }
  }
}

/// LEFT's camera as a still, for the inside of `PhoneFrame` — the app's `CameraMock`.
struct CameraMockView: View {
  let event: EventInfo
  /// Take this many photos by itself.
  var clicks = 0
  @Environment(\.accessibilityReduceMotion) private var reduceMotion
  @State private var taken = 0
  @State private var pressed = false
  @State private var blink = false

  private var left: Int? { event.rollSize.map { max(0, $0 - taken) } }

  var body: some View {
    let T = CameraMockTokens.self
    VStack(spacing: 0) {
      ZStack(alignment: .top) {
        CoverImage(event: event)
        LinearGradient(colors: T.topFade, startPoint: .top, endPoint: .bottom)
          .frame(height: T.topFadeHeight)
          .frame(maxHeight: .infinity, alignment: .top)

        VStack(spacing: T.nameGap) {
          Text(event.name.uppercased())
            .font(.custom("Inter-Medium", fixedSize: T.nameSize))
            .tracking(1.6)
            .foregroundStyle(Theme.textDim)
            .lineLimit(1)
          HStack(alignment: .firstTextBaseline, spacing: 6) {
            Text(left.map { "\($0)" } ?? "∞")
              .font(.custom("DMSerifDisplay-Regular", fixedSize: T.counterSize))
              .contentTransition(.numericText(countsDown: true))
            Text("left")
              .font(.custom("Inter-Regular", fixedSize: T.suffixSize))
              .foregroundStyle(CameraTokens.counterSuffix)
          }
          .foregroundStyle(Theme.text)
        }
        .padding(.top, T.top)
        .padding(.horizontal, T.barPaddingX)

        Theme.bg.opacity(blink ? T.blinkOpacity : 0)
      }
      .frame(maxWidth: .infinity, maxHeight: .infinity)
      .background(Theme.surfaceFaint)
      .clipShape(UnevenRoundedRectangle(bottomLeadingRadius: T.viewfinderRadius,
                                        bottomTrailingRadius: T.viewfinderRadius, style: .continuous))

      HStack {
        CoverImage(event: event)
          .frame(width: T.tile, height: T.tile)
          .background(Theme.surfaceSubtle)
          .clipShape(RoundedRectangle(cornerRadius: T.tileRadius, style: .continuous))
        Spacer()
        Circle()
          .strokeBorder(Theme.text, lineWidth: T.shutterRing)
          .frame(width: T.shutter, height: T.shutter)
          .overlay(
            Circle()
              .fill(Theme.text)
              .padding(T.shutterRing + T.shutterGap)
              .scaleEffect(pressed ? T.pressScale : 1)
          )
        Spacer()
        RoundedRectangle(cornerRadius: T.tileRadius, style: .continuous)
          .fill(Theme.surfaceSubtle)
          .frame(width: T.tile, height: T.tile)
          .overlay(
            Image(systemName: "person.badge.plus")
              .font(.system(size: T.tileIcon))
              .foregroundStyle(Theme.textMuted)
          )
      }
      .padding(.horizontal, T.barPaddingX)
      .padding(.top, T.barPaddingTop)
      .padding(.bottom, T.barPaddingBottom)
    }
    .background(Theme.bg)
    .accessibilityElement(children: .ignore)
    .accessibilityLabel("LEFT's camera: " + (event.rollSize.map { "\($0) photos left" } ?? "an unlimited roll"))
    // Again from the top whenever its page comes back.
    .task(id: clicks) { await shoot() }
  }

  private func shoot() async {
    taken = 0
    guard !reduceMotion, clicks > 0 else { return }
    let T = CameraMockTokens.self
    for index in 0..<clicks {
      let wait = index == 0 ? T.firstClick : T.everyClick
      try? await Task.sleep(nanoseconds: UInt64(wait * 1_000_000_000))
      if Task.isCancelled { return }
      withAnimation(.easeOut(duration: 0.09)) { pressed = true }
      withAnimation(.easeOut(duration: 0.05)) { blink = true }
      withAnimation(.spring(response: 0.3, dampingFraction: 1)) { taken += 1 }
      try? await Task.sleep(nanoseconds: 90_000_000)
      withAnimation(.easeOut(duration: 0.16)) { pressed = false }
      withAnimation(.easeOut(duration: 0.17)) { blink = false }
    }
  }
}

/// "Next photo: …" out in front of the phone, popping out of it once.
struct MissionNoteMock: View {
  let text: String
  let phoneWidth: CGFloat
  /// Pops when its page is shown, and again each time it comes back.
  var active = true
  @Environment(\.accessibilityReduceMotion) private var reduceMotion
  @State private var shown = false

  var body: some View {
    let T = PhoneStageTokens.self
    HStack(alignment: .top, spacing: 10) {
      Image(systemName: "target")
        .font(.system(size: 15, weight: .medium))
        .foregroundStyle(Theme.text)
        .padding(.top, 2)
      VStack(alignment: .leading, spacing: 2) {
        Text("Next photo")
          .font(Fonts.medium(12))
          .foregroundStyle(Theme.textMuted)
        Text(text)
          .font(Fonts.medium(15))
          .foregroundStyle(Theme.text)
          .fixedSize(horizontal: false, vertical: true)
      }
      Spacer(minLength: 0)
    }
    .padding(.vertical, T.notePaddingY)
    .padding(.horizontal, T.notePaddingX)
    .frame(width: phoneWidth * T.noteWidth)
    .background(T.noteBg, in: RoundedRectangle(cornerRadius: T.noteRadius, style: .continuous))
    .overlay(RoundedRectangle(cornerRadius: T.noteRadius, style: .continuous).stroke(Theme.hairlineStrong, lineWidth: 1))
    .shadow(color: T.noteShadow, radius: 18, y: 8)
    .rotationEffect(.degrees(T.noteTilt))
    .scaleEffect(shown || reduceMotion ? 1 : T.noteFromScale)
    .opacity(shown ? 1 : 0)
    .task(id: active) {
      shown = false
      guard active else { return }
      try? await Task.sleep(nanoseconds: UInt64(T.noteDelay * 1_000_000_000))
      if Task.isCancelled { return }
      withAnimation(reduceMotion ? .easeOut(duration: 0.3) : T.noteSpring) { shown = true }
    }
  }
}
