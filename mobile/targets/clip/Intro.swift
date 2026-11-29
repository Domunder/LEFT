import SwiftUI
import UIKit

/*
  11.5 — how this moment works: the app's `(guest)/intro.tsx` (2026-11-21).

  Between the name (11) and the wait (12), once per moment and phone
  (`ClipModel.introSeen`), and again from 12's "How it works". The point the
  guests missed most: **the roll is limited.**

  Redone 2026-11-29 (the user: the camera access screen's iPhone, little
  text, "hidden until the end" and "developed together" as one page):

   1. The roll — the app's iPhone with LEFT's camera, taking three photos by
      itself, the counter rolling down ("24 photos. No retakes.")
   2. Missions, only when the moment has them — the same phone with "Next
      photo: …" popping out of it
   3. Together — the guest's own print clear between two hidden ones, and
      when the photos show → "Got it"

  Swipe or "Next"; "Skip" top right. It always continues through
  `ClipModel.finishIntro()`, which routes to 12, the camera or the
  developing state. A developed moment never shows it.
*/

/// `GuestIntro` in theme.ts.
private enum IntroTokens {
  static let headerTop: CGFloat = 8
  static let headerHeight: CGFloat = 44
  static let visualGap: CGFloat = 24
  static let textGap: CGFloat = 10
  static let headline: CGFloat = 32
  static let printWidth: CGFloat = 124
  static let sideScale: CGFloat = 0.82
  static let printGap: CGFloat = 10
  static let printRadius: CGFloat = 10
  static let hiddenBlur: CGFloat = 14
  static let hiddenDim = Color(red: 8 / 255, green: 8 / 255, blue: 10 / 255).opacity(0.45)
  static let chip = Theme.bg.opacity(0.55)
  static let tagInset: CGFloat = 8
  static let tagHeight: CGFloat = 20
  static let tagPaddingX: CGFloat = 8
  /// The time the photos show, under the prints.
  static let whenTop: CGFloat = 22
  static let whenHeight: CGFloat = 36
  static let whenPaddingX: CGFloat = 16
  static let footerGap: CGFloat = 20
  static let footerBottom: CGFloat = 12
  static let dot: CGFloat = 6
  static let dotActive: CGFloat = 18
  static let dotGap: CGFloat = 6
}

/// One of the general missions, as an example.
private let exampleMission = "A photo with someone you’ve never met"

/// "Sat, 22 Nov" and "23:00" — `formatEndDate()` / `formatEndTime()` in `lib/event-end.ts`.
enum EndFormat {
  static func date(_ value: Date) -> String {
    value.formatted(.dateTime.weekday(.abbreviated).day().month(.abbreviated))
  }

  static func time(_ value: Date) -> String {
    value.formatted(.dateTime.hour(.twoDigits(amPM: .abbreviated)).minute(.twoDigits))
  }
}

struct IntroScreen: View {
  let event: EventInfo
  @EnvironmentObject private var model: ClipModel
  @State private var page = 0

  private enum Page: Hashable {
    case roll, missions(Int), together
  }

  private var pages: [Page] {
    var list: [Page] = [.roll]
    if let count = event.missionsPerGuest, count > 0 { list.append(.missions(count)) }
    list.append(.together)
    return list
  }

  var body: some View {
    let pages = self.pages
    let last = page >= pages.count - 1
    VStack(spacing: 0) {
      HStack(spacing: 16) {
        Eyebrow(text: event.name)
          .lineLimit(1)
          .frame(maxWidth: .infinity, alignment: .leading)
        if !last {
          Button("Skip") { model.finishIntro() }
            .font(Fonts.medium(14))
            .foregroundStyle(Theme.textMuted)
            .buttonStyle(PressScaleStyle())
            .frame(minHeight: ButtonTokens.minTarget)
            .accessibilityLabel("Skip the introduction")
        }
      }
      .frame(minHeight: IntroTokens.headerHeight)
      .padding(.top, IntroTokens.headerTop)
      .padding(.horizontal, Theme.gutter)

      TabView(selection: $page) {
        ForEach(Array(pages.enumerated()), id: \.offset) { index, item in
          pageView(item, active: index == page)
            .padding(.horizontal, Theme.gutter)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .tag(index)
        }
      }
      .tabViewStyle(.page(indexDisplayMode: .never))

      VStack(spacing: IntroTokens.footerGap) {
        PageDots(count: pages.count, current: page)
        Button(last ? "Got it" : "Next") {
          if last {
            model.finishIntro()
          } else {
            withAnimation(.easeInOut(duration: 0.3)) { page = min(page + 1, pages.count - 1) }
          }
        }
        .buttonStyle(PillButtonStyle())
      }
      .padding(.horizontal, Theme.gutter)
      .padding(.bottom, IntroTokens.footerBottom)
    }
  }

  @ViewBuilder
  private func pageView(_ item: Page, active: Bool) -> some View {
    switch item {
    case .roll: rollPage(active)
    case let .missions(count): missionsPage(count, active: active)
    case .together: togetherPage
    }
  }

  /// The picture takes what the words leave; the words stand at the foot,
  /// at the same place on every page.
  private func layout<Visual: View, Words: View>(@ViewBuilder visual: () -> Visual,
                                                 @ViewBuilder words: () -> Words) -> some View {
    VStack(spacing: IntroTokens.visualGap) {
      visual()
        .frame(maxWidth: .infinity, maxHeight: .infinity)
      VStack(spacing: IntroTokens.textGap) {
        words()
      }
      .multilineTextAlignment(.center)
      .frame(maxWidth: .infinity)
      .layoutPriority(1)
    }
  }

  private func caption(_ text: String) -> some View {
    Text(text)
      .font(Fonts.body(15))
      .foregroundStyle(Theme.textDim)
      .fixedSize(horizontal: false, vertical: true)
  }

  // MARK: The pages

  private func rollPage(_ active: Bool) -> some View {
    layout {
      PhoneStage { CameraMockView(event: event, clicks: active ? 3 : 0) }
    } words: {
      if let roll = event.rollSize {
        Headline(plain: "\(roll) photos.\n", emphasis: "No retakes.", size: IntroTokens.headline)
      } else {
        Headline(plain: "Shoot ", emphasis: "freely.", size: IntroTokens.headline)
      }
    }
  }

  private func missionsPage(_ count: Int, active: Bool) -> some View {
    layout {
      PhoneStage {
        CameraMockView(event: event)
      } front: { width in
        MissionNoteMock(text: exampleMission, phoneWidth: width, active: active)
      }
    } words: {
      Headline(plain: "Your ", emphasis: "missions.", size: IntroTokens.headline)
      caption(count == 1 ? "One photo, planned for you." : "\(count) photos, planned for you.")
    }
  }

  /// "Hidden until the end" and "Developed together", one page (the user,
  /// 2026-11-29), by the host's reveal mode (1.3.0).
  private var togetherPage: some View {
    let live = event.revealMode == "live"
    let shown = event.delayedRevealAt ?? event.endsAt
    // The others' prints: two stock pictures seeded by the event, as `samplesFor`.
    let sides = EventCover.sampleIndices(seed: event.id, count: 3).dropFirst().map { $0 + 1 }
    let side = IntroTokens.printWidth * IntroTokens.sideScale
    return layout {
      VStack(spacing: IntroTokens.whenTop) {
        HStack(spacing: IntroTokens.printGap) {
          if live {
            OpenPrint(number: sides.first ?? 1, width: side)
          } else {
            HiddenPrint(number: sides.first ?? 1, width: side)
          }
          CoverImage(event: event)
            .frame(width: IntroTokens.printWidth, height: IntroTokens.printWidth * 4 / 3)
            .background(Theme.surfaceSubtle)
            .overlay(alignment: .bottomLeading) {
              Text("Yours")
                .font(Fonts.medium(11))
                .foregroundStyle(Theme.text)
                .padding(.horizontal, IntroTokens.tagPaddingX)
                .frame(height: IntroTokens.tagHeight)
                .background(IntroTokens.chip, in: Capsule())
                .padding(IntroTokens.tagInset)
            }
            .clipShape(RoundedRectangle(cornerRadius: IntroTokens.printRadius, style: .continuous))
          if live {
            OpenPrint(number: sides.last ?? 2, width: side)
          } else {
            HiddenPrint(number: sides.last ?? 2, width: side)
          }
        }
        .accessibilityHidden(true)

        HStack(spacing: 8) {
          Image(systemName: live ? "eye" : "lock")
            .font(.system(size: 13, weight: .medium))
          Text(live ? "Live" : "\(EndFormat.date(shown)) · \(EndFormat.time(shown))")
            .font(Fonts.medium(14))
            .monospacedDigit()
        }
        .foregroundStyle(Theme.text)
        .padding(.horizontal, IntroTokens.whenPaddingX)
        .frame(height: IntroTokens.whenHeight)
        .background(Theme.surfaceSubtle, in: Capsule())
      }
    } words: {
      if live {
        Headline(plain: "Everyone sees ", emphasis: "everything.", size: IntroTokens.headline)
        caption("Photos show up as they’re taken.")
      } else {
        Headline(plain: "Developed ", emphasis: "together.", size: IntroTokens.headline)
        caption("Everyone’s photos stay hidden until then.")
      }
    }
  }
}

/// Someone else's print, clear — a live reveal shows everything.
private struct OpenPrint: View {
  let number: Int
  let width: CGFloat
  @State private var image: UIImage?

  var body: some View {
    ZStack {
      Theme.surfaceSubtle
      if let image {
        Image(uiImage: image)
          .resizable()
          .scaledToFill()
          .frame(width: width, height: width * 4 / 3)
      }
    }
    .frame(width: width, height: width * 4 / 3)
    .clipShape(RoundedRectangle(cornerRadius: IntroTokens.printRadius, style: .continuous))
    .task(id: number) { image = samplePicture(number) }
  }
}

/// Someone else's print: a stock picture, blurred past recognition and dimmed.
private struct HiddenPrint: View {
  let number: Int
  let width: CGFloat
  @State private var image: UIImage?

  var body: some View {
    ZStack {
      Theme.surfaceSubtle
      if let image {
        Image(uiImage: image)
          .resizable()
          .scaledToFill()
          .frame(width: width, height: width * 4 / 3)
          .blur(radius: IntroTokens.hiddenBlur, opaque: true)
      }
      IntroTokens.hiddenDim
    }
    .frame(width: width, height: width * 4 / 3)
    .clipShape(RoundedRectangle(cornerRadius: IntroTokens.printRadius, style: .continuous))
    .task(id: number) { image = samplePicture(number) }
  }
}

/// The app's `ProgressDots`: the current page a short bar, the rest dots.
struct PageDots: View {
  let count: Int
  let current: Int

  var body: some View {
    HStack(spacing: IntroTokens.dotGap) {
      ForEach(0..<count, id: \.self) { index in
        Capsule()
          .fill(index == current ? Theme.text : Theme.textGhost)
          .frame(width: index == current ? IntroTokens.dotActive : IntroTokens.dot, height: IntroTokens.dot)
      }
    }
    .animation(.spring(response: 0.3, dampingFraction: 1), value: current)
    .accessibilityElement(children: .ignore)
    .accessibilityLabel("Page \(current + 1) of \(count)")
  }
}
