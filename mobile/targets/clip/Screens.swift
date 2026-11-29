import StoreKit
import SwiftUI
import UIKit

struct RootView: View {
  @EnvironmentObject private var model: ClipModel

  var body: some View {
    ZStack {
      Theme.bg.ignoresSafeArea()
      switch model.phase {
      case .starting:
        ProgressView().tint(Theme.textMuted)
      case .noInvite:
        MessageScreen(
          eyebrow: "LEFT",
          plain: "Scan an ",
          emphasis: "invite.",
          message: "Point your camera at the host’s QR code, or open the link they sent you.",
          retry: demoAction,
          retryLabel: "Try the demo"
        )
      case .name:
        NameScreen()
      case let .intro(event):
        IntroScreen(event: event)
      case let .waiting(event):
        WaitingScreen(event: event)
      case let .camera(event):
        CameraScreen(event: event)
      case let .developing(event):
        DevelopingScreen(event: event)
      case let .failed(message):
        MessageScreen(eyebrow: "LEFT", plain: "Something ", emphasis: "went wrong.", message: message,
                      retry: retryAction)
      }
    }
    .animation(.easeInOut(duration: 0.25), value: model.phase)
  }

  /// "Try again" only when there is a code to retry. Spelled out rather than a
  /// `cond ? { … } : nil` inline: that ternary sank the whole body's type
  /// check in Xcode 27.1 ("failed to produce diagnostic", 2026-11-18).
  private var retryAction: (@MainActor () -> Void)? {
    guard model.canRetry else { return nil }
    let model = self.model
    return { model.retry() }
  }

  /// The clip was opened without a link (2026-11-23: from TestFlight it sat on
  /// "Scan an invite" with nothing to tap): the demo is always there.
  private var demoAction: (@MainActor () -> Void)? {
    let model = self.model
    return { model.tryDemo() }
  }
}

// MARK: 11 — Name

/// The app's `(guest)/name.tsx`. One question, "What's your name?" (the user,
/// 2026-11-29: not "What should we call you?" and then "Are you one of
/// these?"). With names the host listed for personal missions, they stand
/// under it as badges to tap (`NameBadges`), and "+ Add your name" waits
/// above Continue — tapped, it becomes the field there. Without, the field
/// alone. Picking a host's name makes it the guest's name. Reached again from
/// 12 (`changingName`) until the start.
struct NameScreen: View {
  @EnvironmentObject private var model: ClipModel
  @State private var name = ""
  @FocusState private var focused: Bool

  private var trimmed: String { name.trimmingCharacters(in: .whitespacesAndNewlines) }
  private var hasNames: Bool { !model.names.isEmpty }
  private var chosen: MissionName? { model.names.first { $0.id == model.pickedName } }
  /// The name the group will see: the host's, or what they typed.
  private var finalName: String { hasNames && !model.typingName ? (chosen?.name ?? "") : trimmed }
  private var canContinue: Bool { model.namesLoaded && !finalName.isEmpty && !model.busy }

  /// The invitation (1.3.0), when the server has one; never when changing a name.
  private var invite: InvitePreview? { model.changingName ? nil : model.invite }
  /// The picture is the whole screen and the invitation stands over its foot:
  /// an invitation, and no list of names from the host.
  private var fullInvite: Bool { invite != nil && model.namesLoaded && !hasNames }
  /// The picture in a box above the host's names.
  private var boxedInvite: Bool { invite != nil && model.namesLoaded && hasNames }
  /// Nothing is drawn before both answers are in, so the plain screen does
  /// not flash in front of the invitation.
  private var ready: Bool { model.changingName || (model.inviteLoaded && model.namesLoaded) }
  /// The field stands in the foot, above Continue: always without the
  /// host's names, after "+ Add your name" with them.
  private var showsField: Bool { model.namesLoaded && (!hasNames || model.typingName) }

  var body: some View {
    ZStack {
      if let invite, fullInvite {
        InviteBackdrop(invite: invite)
          .transition(.opacity)
      }

      VStack(spacing: 0) {
        // Scrolls only when it has to (many names, large text), without a
        // bar. The invitation stands at the foot of the picture, so the page
        // is at least as tall as its window and laid out from the bottom.
        GeometryReader { geo in
          ScrollView {
            content
              .frame(maxWidth: .infinity, minHeight: geo.size.height,
                     alignment: fullInvite ? .bottomLeading : .topLeading)
          }
          .scrollBounceBehavior(.basedOnSize)
          .scrollIndicators(.hidden)
          .scrollDismissesKeyboard(.never)
        }

        foot
      }
      .padding(.horizontal, Theme.gutter)
      .opacity(ready ? 1 : 0)

      if !ready {
        ProgressView().tint(Theme.textMuted)
      }
    }
    .onAppear {
      if model.changingName, let current = model.memberName { name = current }
    }
    .task {
      model.beginNames()
      // The invitation first (one call; nil on a server without it), then the
      // names, asked again every few seconds so a name someone else takes disappears.
      await model.loadInvite()
      while !Task.isCancelled {
        await model.loadNames()
        try? await Task.sleep(nanoseconds: 10_000_000_000)
      }
    }
    .onChange(of: model.namesLoaded) { _, loaded in
      // The field alone is the screen: focus it, as before. Under an
      // invitation the guest reads first; the keyboard waits for a tap.
      if loaded, !hasNames, invite == nil { focused = true }
    }
    .animation(.easeInOut(duration: 0.2), value: model.namesLoaded)
    .animation(.easeInOut(duration: 0.2), value: model.typingName)
    .animation(.easeInOut(duration: 0.25), value: ready)
  }

  private func submit() {
    guard canContinue else { return }
    let personId = hasNames && !model.typingName ? chosen?.id : nil
    model.join(name: finalName, personId: personId)
  }

  private var content: some View {
    VStack(alignment: .leading, spacing: 0) {
      if model.changingName {
        CircleIconButton(icon: "chevron.left", label: "Back") { model.cancelChangeName() }
          .padding(.top, 16)
      }

      if let invite, fullInvite {
        // The invitation says who and what; no headline over it.
        InviteText(invite: invite)
          .frame(maxWidth: .infinity)
          .padding(.horizontal, InviteTokens.paddingX)
      } else {
        if let invite, boxedInvite {
          InviteBox(invite: invite)
            .padding(.top, InviteTokens.boxTop)
          Headline(plain: "What’s your ", emphasis: "name?", size: InviteTokens.listHeadline)
            .padding(.top, 24)
        } else {
          Headline(plain: "What’s your ", emphasis: "name?", size: 40)
            .padding(.top, model.changingName ? 24 : 56)
        }

        if hasNames {
          NameBadges()
            .padding(.top, 20)
        }
      }

      if let error = model.nameError {
        Text(error)
          .font(Fonts.body(14))
          .foregroundStyle(Theme.textMuted)
          .padding(.top, 16)
      }
    }
    .padding(.bottom, 16)
    .frame(maxWidth: .infinity, alignment: .leading)
  }

  /// Above Continue: "+ Add your name", or the field.
  private var foot: some View {
    VStack(spacing: 12) {
      if showsField {
        field.transition(.opacity)
      } else if hasNames {
        AddNameBadge {
          model.pickedName = nil
          model.typingName = true
          model.nameError = nil
          // The field is not there yet in this frame.
          DispatchQueue.main.asyncAfter(deadline: .now() + 0.05) { focused = true }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .transition(.opacity)
      }

      Button(model.busy ? (model.changingName ? "Saving…" : "Joining…") : "Continue", action: submit)
        .buttonStyle(PillButtonStyle())
        .disabled(!canContinue)
    }
    .padding(.top, 8)
    .padding(.bottom, 12)
  }

  private var field: some View {
    TextField("", text: $name, prompt: Text("Your name").foregroundColor(Theme.textGhost))
      .font(Fonts.body(18))
      .foregroundStyle(Theme.text)
      .tint(Theme.text)
      .textContentType(.name)
      .textInputAutocapitalization(.words)
      .autocorrectionDisabled()
      .submitLabel(.done)
      .focused($focused)
      .onSubmit(submit)
      .onChange(of: name) { _, value in
        if value.count > ClipConfig.maxNameLength { name = String(value.prefix(ClipConfig.maxNameLength)) }
      }
      .padding(.horizontal, 22)
      .frame(height: Theme.pillHeight)
      .background(Theme.field, in: Capsule())
      .overlay(Capsule().stroke(Theme.hairlineStrong, lineWidth: 1))
      .disabled(model.busy)
  }
}

// MARK: 11 — The invitation (1.3.0)

/// One line of the invitation: an icon and a fact.
private struct InviteFact: Identifiable {
  let icon: String
  let text: String
  var id: String { icon + text }
}

/// What a guest needs to know, one fact per line: when it runs, when the
/// photos show, how many photos everyone gets (`InviteText` in
/// `components/ui/invite-card.tsx`).
private func inviteFacts(_ invite: InvitePreview, now: Date = Date()) -> [InviteFact] {
  var list: [InviteFact] = []
  var over = invite.status == "developed"
  if let end = invite.endsAt, end <= now { over = true }

  if !over {
    if let start = invite.startsAt, start > now, invite.status == "setup" {
      list.append(InviteFact(icon: "play.circle", text: "Starts \(EndFormat.date(start)), \(EndFormat.time(start))"))
    }
    if let end = invite.endsAt {
      list.append(InviteFact(icon: "calendar", text: "Until \(EndFormat.date(end)), \(EndFormat.time(end))"))
    }
  }

  if invite.revealMode == "live" {
    list.append(InviteFact(icon: "eye", text: "Photos show live"))
  } else if invite.revealMode == "delayed", let end = invite.endsAt {
    let at = end.addingTimeInterval(Double(invite.revealDelayHours ?? 0) * 3600)
    if over, at <= now {
      list.append(InviteFact(icon: "photo.on.rectangle", text: "Developed"))
    } else {
      list.append(InviteFact(icon: "lock", text: "Photos show \(EndFormat.date(at)), \(EndFormat.time(at))"))
    }
  } else if over {
    list.append(InviteFact(icon: "photo.on.rectangle", text: "Developed"))
  } else {
    list.append(InviteFact(icon: "lock", text: "Photos show when it ends"))
  }

  if let roll = invite.rollSize {
    list.append(InviteFact(icon: "camera", text: "\(roll) photos each"))
  } else {
    list.append(InviteFact(icon: "camera", text: "Unlimited photos each"))
  }
  return list
}

/// Who invites, the event's name and the facts — centred, over the picture.
private struct InviteText: View {
  let invite: InvitePreview

  var body: some View {
    let facts = inviteFacts(invite)
    VStack(spacing: 0) {
      if let host = invite.hostName, !host.isEmpty {
        HStack(spacing: InviteTokens.chipGap) {
          Image(systemName: "person")
            .font(.system(size: InviteTokens.chipIcon, weight: .medium))
            .accessibilityHidden(true)
          Text("Invited by \(host)")
            .font(Fonts.medium(InviteTokens.chipFont))
            .lineLimit(1)
        }
        .foregroundStyle(Theme.text)
        .padding(.horizontal, InviteTokens.chipPaddingX)
        .padding(.vertical, InviteTokens.chipPaddingY)
        .background(InviteTokens.chipBg, in: Capsule())
        .overlay(Capsule().stroke(InviteTokens.chipBorder, lineWidth: 1))
        .padding(.bottom, InviteTokens.chipBottom)
      }

      Text(invite.name)
        .font(Fonts.display(InviteTokens.nameSize))
        .foregroundStyle(Theme.text)
        .multilineTextAlignment(.center)
        .lineLimit(2)
        .minimumScaleFactor(0.6)
        .accessibilityAddTraits(.isHeader)

      VStack(spacing: InviteTokens.factsGap) {
        ForEach(facts) { fact in
          HStack(spacing: InviteTokens.factGap) {
            Image(systemName: fact.icon)
              .font(.system(size: InviteTokens.factIcon))
              .accessibilityHidden(true)
            Text(fact.text)
              .font(Fonts.body(InviteTokens.factFont))
              .monospacedDigit()
              .multilineTextAlignment(.center)
              .fixedSize(horizontal: false, vertical: true)
          }
          .foregroundStyle(InviteTokens.factColor)
        }
      }
      .padding(.top, InviteTokens.nameGap)
    }
  }
}

/// The event image as the whole screen's background, in the moment's look:
/// clear at the top, dark only behind the invitation, the field and the button.
private struct InviteBackdrop: View {
  let invite: InvitePreview

  var body: some View {
    GeometryReader { geo in
      CoverImage(eventId: invite.eventId, cover: invite.cover, look: invite.look)
        .frame(width: geo.size.width, height: geo.size.height)
        .overlay(LinearGradient(gradient: InviteTokens.fullFade, startPoint: .top, endPoint: .bottom))
        .clipped()
    }
    .ignoresSafeArea()
    .allowsHitTesting(false)
  }
}

/// The picture in a box of its own with the invitation at its foot — 11 above
/// a host's list of names, as the app's `InviteHeader`.
private struct InviteBox: View {
  let invite: InvitePreview

  var body: some View {
    ZStack(alignment: .bottom) {
      CoverImage(eventId: invite.eventId, cover: invite.cover, look: invite.look)
      LinearGradient(gradient: InviteTokens.compactFade, startPoint: .top, endPoint: .bottom)
      InviteText(invite: invite)
        .padding(.horizontal, 16)
        .padding(.bottom, InviteTokens.boxPaddingBottom)
    }
    .frame(maxWidth: .infinity)
    .frame(height: InviteTokens.boxHeight)
    .background(Theme.surfaceSubtle)
    .clipShape(RoundedRectangle(cornerRadius: InviteTokens.boxRadius, style: .continuous))
  }
}

// MARK: 12 — Waiting

/// `Waiting` in theme.ts.
private enum WaitingTokens {
  /// The event image covers most of the screen (2026-11-29, the user: "show
  /// more of the invitation picture"); the words stand over its foot.
  static let backdropRatio: CGFloat = 0.78
  static let fade = Gradient(stops: [
    .init(color: Theme.bg.opacity(0.2), location: 0),
    .init(color: Theme.bg.opacity(0), location: 0.22),
    .init(color: Theme.bg.opacity(0.1), location: 0.5),
    .init(color: Theme.bg.opacity(0.8), location: 0.8),
    .init(color: Theme.bg, location: 1),
  ])
  static let headlineGap: CGFloat = 18
  static let pingGap: CGFloat = 10
  static let pingSize: CGFloat = 22
  static let dotSize: CGFloat = 11
  static let pingScale: CGFloat = 2.4
  static let pingOpacity: Double = 0.45
  static let pingDuration: Double = 2
  static let factsTop: CGFloat = 12
  static let factGap: CGFloat = 12
  static let factIcon: CGFloat = 15
  static let footTop: CGFloat = 36
  static let footGap: CGFloat = 10
  static let chromeInset: CGFloat = 8
}

/// The app's `(guest)/waiting.tsx`, redone 2026-11-29 (the user): the event
/// image in the moment's look over most of the screen, the wait and the
/// facts as plain lines with icons under it, and two glass capsules centred —
/// "How it works" (replays the intro) and, with a host's list of names,
/// "On the list?" / "Change name". A glass QR button top right invites more
/// people.
struct WaitingScreen: View {
  let event: EventInfo
  @EnvironmentObject private var model: ClipModel
  @State private var hostName: String?
  @State private var showInvite = false

  /// "Are you on the list?" (2026-11-19, the user): back to 11 to switch to
  /// or from a host's name, while there is one to pick and until the start.
  private var mine: MissionName? { model.names.first(where: \.isMine) }

  var body: some View {
    GeometryReader { geo in
      let full = geo.size.height + geo.safeAreaInsets.top + geo.safeAreaInsets.bottom
      let backdrop = (full * WaitingTokens.backdropRatio).rounded()
      ZStack(alignment: .top) {
        // Drawn from the physical top edge, under the status bar.
        CoverImage(event: event)
          .frame(width: geo.size.width, height: backdrop)
          .overlay(LinearGradient(gradient: WaitingTokens.fade, startPoint: .top, endPoint: .bottom))
          .clipped()
          .offset(y: -geo.safeAreaInsets.top)
          .allowsHitTesting(false)

        // Scrolls only when it has to — large text can push it past the fold.
        ScrollView {
          VStack(alignment: .leading, spacing: 0) {
            content
            foot
          }
          .padding(.horizontal, Theme.gutter)
          .padding(.bottom, 12)
          .frame(maxWidth: .infinity, minHeight: geo.size.height, alignment: .bottomLeading)
        }
        .scrollBounceBehavior(.basedOnSize)
        .scrollIndicators(.hidden)
      }
      .overlay(alignment: .topTrailing) { qrButton }
    }
    .animation(.easeInOut(duration: 0.2), value: model.names)
    .task(id: event.id) {
      // The copy reads fine without the name ("the host").
      hostName = try? await Server.shared.hostName(eventId: event.id)
    }
    .task {
      while !Task.isCancelled {
        await model.loadNames()
        try? await Task.sleep(nanoseconds: 10_000_000_000)
      }
    }
    .sheet(isPresented: $showInvite) {
      if let code = model.inviteCode {
        InviteSheet(code: code, eventName: event.name)
      }
    }
  }

  private var content: some View {
    VStack(alignment: .leading, spacing: 0) {
      Eyebrow(text: event.name)
      Headline(plain: "Almost ", emphasis: "there.", size: 38).padding(.top, 10)

      HStack(spacing: WaitingTokens.pingGap) {
        WaitPing()
        (Text("Waiting for ").foregroundColor(Theme.textDim)
          + Text(hostName ?? "the host").foregroundColor(Theme.text)
          + Text(" to start.").foregroundColor(Theme.textDim))
          .font(Fonts.body(16))
          .fixedSize(horizontal: false, vertical: true)
      }
      .padding(.top, WaitingTokens.headlineGap)
      .padding(.leading, -WaitingTokens.pingSize * (WaitingTokens.pingScale - 1) / 2)

      // The facts as plain lines under the wait, one per line, each with
      // its icon — as chips they read as buttons (the user, 2026-11-29).
      VStack(alignment: .leading, spacing: WaitingTokens.factGap) {
        // A planned start (1.3.0): the cameras open on their own.
        if let start = event.startsAt, start > Date() {
          fact("play.circle", "Starts \(EndFormat.date(start)), \(EndFormat.time(start))")
        }
        fact("camera", event.rollSize.map { "\($0) photos each" } ?? "Unlimited photos")
        fact(event.revealMode == "live" ? "eye" : "lock", showsLine)
      }
      .padding(.top, WaitingTokens.factsTop)
    }
    .frame(maxWidth: .infinity, alignment: .leading)
  }

  /// When the photos show, by the host's reveal mode.
  private var showsLine: String {
    if event.revealMode == "live" { return "Photos show as they’re taken" }
    let at = event.delayedRevealAt ?? event.endsAt
    return "Developed \(EndFormat.date(at)), \(EndFormat.time(at))"
  }

  /// A fact: an icon in the ping's column, then the line.
  private func fact(_ icon: String, _ label: String) -> some View {
    HStack(spacing: WaitingTokens.pingGap) {
      Image(systemName: icon)
        .font(.system(size: WaitingTokens.factIcon, weight: .regular))
        .foregroundStyle(Theme.textDim)
        .frame(width: WaitingTokens.pingSize * WaitingTokens.pingScale)
        .accessibilityHidden(true)
      Text(label)
        .font(Fonts.body(16))
        .foregroundStyle(Theme.text)
        .monospacedDigit()
        .fixedSize(horizontal: false, vertical: true)
    }
    // The same column as the ping above: icons under its dot, words under its words.
    .padding(.leading, -WaitingTokens.pingSize * (WaitingTokens.pingScale - 1) / 2)
  }

  /// Two larger glass capsules, centred at the foot — the only buttons here.
  private var foot: some View {
    HStack(spacing: WaitingTokens.footGap) {
      GlassButton(icon: "info.circle", title: "How it works", large: true, label: "How it works") {
        model.replayIntro()
      }
      if !model.names.isEmpty {
        GlassButton(icon: mine == nil ? "person.crop.circle.badge.questionmark" : "pencil",
                    title: mine == nil ? "On the list?" : "Change name",
                    large: true,
                    label: mine == nil ? "Are you on the host’s list?" : "Change your name") {
          model.changeName()
        }
        .transition(.opacity)
      }
    }
    .frame(maxWidth: .infinity)
    .padding(.top, WaitingTokens.footTop)
  }

  /// Glass, because it floats over the event image.
  private var qrButton: some View {
    GlassButton(icon: "qrcode", label: "Invite") { showInvite = true }
      .padding(.top, WaitingTokens.chromeInset)
      .padding(.trailing, Theme.gutter)
      .accessibilityHint("Shows the QR code and the link to this moment")
      .opacity(model.inviteCode == nil ? 0 : 1)
      .disabled(model.inviteCode == nil)
  }
}

/// The artboard's `wait-ping` — a ring expanding out of a solid dot and
/// fading, identical on every cycle. Still under Reduce Motion.
private struct WaitPing: View {
  @Environment(\.accessibilityReduceMotion) private var reduceMotion
  @State private var pulse = false

  var body: some View {
    ZStack {
      Circle()
        .fill(Theme.text)
        .frame(width: WaitingTokens.pingSize, height: WaitingTokens.pingSize)
        .scaleEffect(pulse ? WaitingTokens.pingScale : 1)
        .opacity(reduceMotion ? 0 : (pulse ? 0 : WaitingTokens.pingOpacity))
      Circle()
        .fill(Theme.text)
        .frame(width: WaitingTokens.dotSize, height: WaitingTokens.dotSize)
    }
    // As wide as the ring grows, so nothing clips it.
    .frame(width: WaitingTokens.pingSize * WaitingTokens.pingScale,
           height: WaitingTokens.pingSize * WaitingTokens.pingScale)
    .accessibilityHidden(true)
    .onAppear {
      guard !reduceMotion else { return }
      withAnimation(.easeOut(duration: WaitingTokens.pingDuration).repeatForever(autoreverses: false)) {
        pulse = true
      }
    }
  }
}

/// 09 for a guest (12 and the camera): the QR code and the link. As tall
/// as what it holds (2026-11-29, the user: full screen left a gap between the
/// link and "Share link"), like the app's `invite-sheet`.
struct InviteSheet: View {
  let code: String
  let eventName: String
  @State private var qr: UIImage?
  @State private var height: CGFloat = 560

  private var url: URL? { InviteQR.url(code: code) }

  var body: some View {
    VStack(spacing: 0) {
      Eyebrow(text: eventName).padding(.top, 32)
      Headline(plain: "Invite ", emphasis: "more people.", size: 30)
        .multilineTextAlignment(.center)
        .padding(.top, 10)

      ZStack {
        Color.white
        if let qr {
          Image(uiImage: qr)
            .interpolation(.none)
            .resizable()
            .scaledToFit()
            .padding(16)
        }
      }
      .frame(width: 220, height: 220)
      .clipShape(RoundedRectangle(cornerRadius: 20, style: .continuous))
      .padding(.top, 24)
      .accessibilityLabel("QR code for the invite link")

      if let url {
        Text(url.absoluteString.replacingOccurrences(of: "https://", with: ""))
          .font(Fonts.body(14))
          .foregroundStyle(Theme.textMuted)
          .textSelection(.enabled)
          .padding(.top, 14)

        ShareLink(item: url) { Label("Share link", systemImage: "square.and.arrow.up") }
          .buttonStyle(PillButtonStyle())
          .padding(.top, 24)
      }
    }
    .padding(.horizontal, Theme.gutter)
    .padding(.bottom, 12)
    .frame(maxWidth: .infinity)
    .fixedSize(horizontal: false, vertical: true)
    .onGeometryChange(for: CGFloat.self) { $0.size.height } action: { height = $0 }
    .frame(maxHeight: .infinity, alignment: .top)
    .task { qr = url.flatMap { InviteQR.image(for: $0.absoluteString) } }
    // The system's sheet on the app's surface, fitted: swipe down dismisses.
    .presentationDetents([.height(height)])
    .sheetSurface()
  }
}

// MARK: Developing

/// The developing state. Until everyone's photos are revealed it is the
/// gallery before the reveal (`GalleryView`, 2026-11-23); once they are, the
/// group's album (`AlbumView`). The clock decides the switch, to the second,
/// as `is_event_revealed()` does (1.3.0): at the end by default, a delay
/// after it, or — a live reveal — from the start, while the event still runs.
///
/// Reached from the camera, it goes back like a pushed screen: the "Camera"
/// capsule, or a swipe in from the left edge — while the cameras are open and
/// the roll has shots left (`ClipModel.backToCamera()` is the judge).
struct DevelopingScreen: View {
  let event: EventInfo
  @EnvironmentObject private var model: ClipModel
  @State private var showStore = false

  private var canShoot: Bool { !event.isDeveloped() && model.shotsLeft != 0 }

  var body: some View {
    TimelineView(.periodic(from: .now, by: 1)) { context in
      if event.isRevealed(now: context.date) {
        AlbumView(event: event, now: context.date, showStore: $showStore)
      } else {
        GalleryView(event: event, now: context.date, showStore: $showStore)
      }
    }
    .modifier(EdgeSwipeBack(slideOut: true, enabled: canShoot, resets: true) { model.backToCamera() })
    .appStoreOverlay(isPresented: $showStore) {
      SKOverlay.AppClipConfiguration(position: .bottom)
    }
  }
}

// MARK: The header (the app's `AlbumHero` and `DevelopingHero`)

/// How tall the event image stands: two thirds of the screen, from its
/// physical top edge.
private func heroHeight(_ geo: GeometryProxy) -> CGFloat {
  let full = geo.size.height + geo.safeAreaInsets.top + geo.safeAreaInsets.bottom
  return max(HeroTokens.minHeight, (full * HeroTokens.heightRatio).rounded())
}

/// Once, when the camera's tile asked for it (`ClipModel.focusMine`): scroll
/// the moment's screen to the guest's own photo, so it opens where "Your
/// photos" used to. Without one of their own it stays at the top.
@MainActor private func focusOwn(_ id: String?, proxy: ScrollViewProxy, model: ClipModel) {
  guard model.focusMine else { return }
  model.focusMine = false
  guard let id else { return }
  // After the first layout: the grid's tiles must exist to be scrolled to.
  DispatchQueue.main.asyncAfter(deadline: .now() + HeroTokens.focusDelay) {
    proxy.scrollTo(id, anchor: .center)
  }
}

/// The event image in the moment's look, going dark towards the page. Drawn
/// behind the page from the physical top edge; the grid slides over it.
private struct HeroCover: View {
  let event: EventInfo
  let width: CGFloat
  let height: CGFloat
  /// The safe area's top inset, which the image runs under.
  let top: CGFloat

  var body: some View {
    CoverImage(event: event)
      .frame(width: width, height: height)
      .overlay(LinearGradient(gradient: HeroTokens.shade, startPoint: .top, endPoint: .bottom))
      .clipped()
      .offset(y: -top)
      .allowsHitTesting(false)
  }
}

/// The page under the header: solid, with a fade on top of it, so the grid
/// slides over the event image without a hard edge when scrolled up
/// (2026-11-29, the user). At rest the fade lies on the image's own dark foot.
private struct PageFade: ViewModifier {
  func body(content: Content) -> some View {
    content.background(alignment: .top) {
      VStack(spacing: 0) {
        LinearGradient(gradient: HeroTokens.pageFade, startPoint: .top, endPoint: .bottom)
          .frame(height: HeroTokens.pageFadeHeight)
        Theme.bg
      }
      .padding(.top, -HeroTokens.pageFadeHeight)
      .allowsHitTesting(false)
    }
  }
}

/// The moment's name, centred, in the display serif.
private struct HeroTitle: View {
  let name: String
  let demo: Bool

  var body: some View {
    VStack(spacing: HeroTokens.demoGap) {
      if demo { DemoTag() }
      Text(name)
        .font(Fonts.display(HeroTokens.titleSize))
        .foregroundStyle(Theme.text)
        .multilineTextAlignment(.center)
        .lineLimit(HeroTokens.titleLines)
        .minimumScaleFactor(0.7)
        .accessibilityAddTraits(.isHeader)
    }
  }
}

/// The large countdown — "01 d 23 h", minutes and seconds in the last hour
/// (`countdownParts`, as the app's).
private struct HeroCountdown: View {
  let end: Date
  let now: Date
  /// How VoiceOver finishes the sentence: "…until the film is developed".
  let spoken: String

  var body: some View {
    let parts = countdownParts(to: end, now: now)
    HStack(alignment: .firstTextBaseline, spacing: HeroTokens.unitGap) {
      ForEach(Array(parts.enumerated()), id: \.offset) { _, part in
        HStack(alignment: .firstTextBaseline, spacing: HeroTokens.valueUnitGap) {
          Text(part.value)
            .font(Fonts.numeral(HeroTokens.countdownSize))
            .foregroundStyle(Theme.text)
          Text(part.unit)
            .font(Fonts.body(HeroTokens.countdownUnitSize))
            .foregroundStyle(Theme.textMuted)
        }
      }
    }
    .monospacedDigit()
    .lineLimit(1)
    .minimumScaleFactor(0.6)
    .accessibilityElement(children: .ignore)
    .accessibilityLabel(parts.map { "\($0.value) \($0.unit)" }.joined(separator: ", ") + " " + spoken)
  }
}

/// "124 PHOTOS | 18 PEOPLE" — the two counts of a developed album.
private struct HeroStats: View {
  let photos: Int
  let people: Int

  var body: some View {
    HStack(spacing: HeroTokens.statsGap) {
      stat(photos, photos == 1 ? "Photo" : "Photos")
      Rectangle()
        .fill(Theme.textFaint)
        .frame(width: 1, height: HeroTokens.dividerHeight)
      stat(people, people == 1 ? "Person" : "People")
    }
    .accessibilityElement(children: .ignore)
    .accessibilityLabel("\(photos) \(photos == 1 ? "photo" : "photos"), \(people) \(people == 1 ? "person" : "people")")
  }

  private func stat(_ value: Int, _ label: String) -> some View {
    HStack(alignment: .firstTextBaseline, spacing: HeroTokens.statLabelGap) {
      Text("\(value)")
        .font(Fonts.numeral(HeroTokens.statValueSize))
        .foregroundStyle(Theme.text)
      Text(label.uppercased())
        .font(Fonts.label(HeroTokens.statLabelSize))
        .tracking(HeroTokens.statLabelTracking)
        .foregroundStyle(Theme.textDim)
    }
  }
}

/// A line of quiet copy in the header, centred.
private struct HeroLine: View {
  let text: String

  var body: some View {
    Text(text)
      .font(Fonts.body(14))
      .monospacedDigit()
      .foregroundStyle(Theme.textMuted)
      .multilineTextAlignment(.center)
      .fixedSize(horizontal: false, vertical: true)
  }
}

/// The header's glass capsules, side by side; one under the other where the
/// row does not fit (a narrow phone, large text).
private struct HeroActions<Buttons: View>: View {
  @ViewBuilder let buttons: Buttons

  var body: some View {
    ViewThatFits(in: .horizontal) {
      HStack(spacing: HeroTokens.actionGap) { buttons }
      VStack(spacing: HeroTokens.actionGap) { buttons }
    }
  }
}

/// "Get the LEFT app" as a quiet underlined link under the header's note
/// (2026-11-29, the user: three capsules — Camera, Develop now, Get LEFT —
/// did not fit a row and stood on top of each other). The row keeps the
/// moment's own actions; the store is a line of its own.
private struct GetLeftLink: View {
  let action: () -> Void

  var body: some View {
    Button(action: action) {
      HStack(spacing: HeroTokens.linkGap) {
        Image(systemName: "arrow.down.circle")
          .font(.system(size: HeroTokens.linkIcon, weight: .medium))
        Text("Get the LEFT app")
          .font(Fonts.medium(14))
          .underline()
      }
      .foregroundStyle(Theme.text)
      .padding(.vertical, HeroTokens.linkPaddingY)
      .contentShape(Rectangle())
    }
    .buttonStyle(PressScaleStyle(scale: PressTokens.pill))
    .accessibilityLabel("Get LEFT. Shows LEFT in the App Store.")
  }
}

/// The photographer's name at a print's foot, on a fade (`Album.tile`).
private struct TileCaption: View {
  let name: String

  var body: some View {
    ZStack(alignment: .bottomLeading) {
      LinearGradient(colors: GalleryTokens.tileScrim, startPoint: .top, endPoint: .bottom)
        .frame(height: GalleryTokens.tileScrimHeight)
      Text(name)
        .font(Fonts.caption(GalleryTokens.tileNameSize))
        .foregroundStyle(Theme.text)
        .lineLimit(1)
        .padding(.horizontal, GalleryTokens.captionPaddingX)
        .padding(.bottom, GalleryTokens.captionPaddingBottom)
    }
    .frame(maxWidth: .infinity, alignment: .leading)
    .allowsHitTesting(false)
  }
}

// MARK: The album

/// The album of a developed moment — the app's `AlbumHero` over the prints:
/// the event image with the name and the two counts, "Get LEFT" as a glass
/// capsule where the app has "Save all" and "Share", then every photo three
/// to a row, oldest first, the photographer's name on each print. A tap opens
/// the viewer the gallery uses. Looking only — saving, sharing and moderation
/// are the full app's.
///
/// With a live reveal (1.3.0) it is shown while the event still runs: then
/// the header is the developing state's — the countdown to the end, the way
/// back to the camera and the host's "Develop now".
private struct AlbumView: View {
  let event: EventInfo
  let now: Date
  @Binding var showStore: Bool
  @EnvironmentObject private var model: ClipModel
  @State private var open: AlbumItem?
  @State private var showBook = false
  /// The host's "Develop now" asks first.
  @State private var confirmEnd = false
  @Namespace private var zoom

  /// A live reveal, and the event is not over yet.
  private var running: Bool { !event.isDeveloped(now: now) }

  private let columns = Array(
    repeating: GridItem(.flexible(), spacing: GalleryTokens.gap),
    count: GalleryTokens.columns
  )

  var body: some View {
    let items = model.album
    GeometryReader { geo in
      let hero = heroHeight(geo)
      ZStack(alignment: .top) {
        HeroCover(event: event, width: geo.size.width, height: hero, top: geo.safeAreaInsets.top)

        ScrollViewReader { proxy in
          ScrollView {
            VStack(spacing: 0) {
              header(count: items.count)
                .padding(.horizontal, HeroTokens.paddingX)
                .padding(.bottom, HeroTokens.paddingBottom)
                .frame(maxWidth: .infinity, minHeight: max(0, hero - geo.safeAreaInsets.top), alignment: .bottom)
                // Over the page's fade, which reaches up behind it.
                .zIndex(1)
              VStack(spacing: 0) {
                if model.hasGuestbook {
                  GuestbookTeaser { showBook = true }
                    .padding(.horizontal, GuestbookTokens.teaserMarginX)
                    .padding(.top, GuestbookTokens.teaserTop)
                }
                prints(items)
                  .padding(.top, GalleryTokens.gridTop)
                  .padding(.bottom, GalleryTokens.gridBottom)
              }
              .frame(maxWidth: .infinity)
              .modifier(PageFade())
            }
          }
          .scrollIndicators(.hidden)
          .onAppear {
            // From the camera's tile (a live reveal): the guest's own first photo.
            let me = model.userId
            focusOwn(items.first { me != nil && $0.userId == me }?.id, proxy: proxy, model: model)
          }
        }
      }
    }
    .task(id: event.id) {
      await model.loadAlbum()
      await model.loadGuestbook()
    }
    .fullScreenCover(item: $open) { item in
      PhotoViewer(start: item.id, event: event, zoom: zoom,
                  items: model.album.map(\.shot), authors: model.albumAuthors)
        .environmentObject(model)
    }
    .fullScreenCover(isPresented: $showBook) {
      GuestbookScreen(event: event).environmentObject(model)
    }
    .alert("Develop now?", isPresented: $confirmEnd) {
      Button("Develop now") { model.developNow() }
      Button("Cancel", role: .cancel) {}
    } message: {
      Text("The cameras close for everyone. This can’t be undone.")
    }
  }

  // MARK: Header

  @ViewBuilder private func header(count: Int) -> some View {
    if running {
      runningHeader(count: count)
    } else {
      developedHeader(count: count)
    }
  }

  /// While a live reveal's event runs: the countdown to the end, back to the
  /// camera, "Get LEFT" and the host's "Develop now" — as the gallery before
  /// the reveal has them.
  private func runningHeader(count: Int) -> some View {
    let people = model.albumPeople
    return VStack(spacing: 0) {
      HeroTitle(name: event.name, demo: model.isDemo)
      HeroLine(text: "The event ends in")
        .padding(.top, HeroTokens.statGap)
      HeroCountdown(end: event.endsAt, now: now, spoken: "until the event ends")
      // Nothing to count: the page under it says why.
      if count > 0 {
        HeroLine(text: "\(count) \(count == 1 ? "photo" : "photos") so far from \(people) \(people == 1 ? "person" : "people")")
          .padding(.top, HeroTokens.statGap)
      }
      if model.shotsLeft != 0 || model.isHost {
        HeroActions { runningButtons }
          .padding(.top, HeroTokens.actionsTop)
      }
      if let failure = model.endError {
        HeroLine(text: failure)
          .padding(.top, HeroTokens.noteTop)
      }
      HeroLine(text: "Photos show live: everyone sees them as they’re taken.")
        .padding(.top, HeroTokens.noteTop)
      GetLeftLink { showStore = true }
        .padding(.top, HeroTokens.linkTop)
    }
    .frame(maxWidth: .infinity)
  }

  @ViewBuilder private var runningButtons: some View {
    if model.shotsLeft != 0 {
      GlassButton(icon: "camera", title: "Camera", label: "Back to the camera") {
        model.backToCamera()
      }
    }
    if model.isHost {
      GlassButton(
        icon: "sunrise",
        title: model.ending ? "Developing…" : "Develop now",
        label: "Develop now. Ends the event for everyone."
      ) { confirmEnd = true }
        .disabled(model.ending)
    }
  }

  private func developedHeader(count: Int) -> some View {
    VStack(spacing: 0) {
      HeroTitle(name: event.name, demo: model.isDemo)
      // Nothing to count: the page under it says why.
      if count > 0 {
        HeroStats(photos: count, people: model.albumPeople)
          .padding(.top, HeroTokens.statsTop)
      }
      GlassButton(icon: "arrow.down.circle", title: "Get LEFT", label: "Get LEFT. Shows LEFT in the App Store.") {
        showStore = true
      }
      .padding(.top, HeroTokens.actionsTop)
      HeroLine(text: model.isDemo
        ? "That was the demo. Get LEFT to start a moment of your own."
        : "Save and share in the app.")
        .padding(.top, HeroTokens.noteTop)
    }
    .frame(maxWidth: .infinity)
  }

  // MARK: Prints

  @ViewBuilder private func prints(_ items: [AlbumItem]) -> some View {
    if !items.isEmpty {
      LazyVGrid(columns: columns, spacing: GalleryTokens.gap) {
        ForEach(items) { item in
          printTile(item)
        }
      }
      .padding(.horizontal, GalleryTokens.gridPaddingX)
    } else if case let .failed(message) = model.albumState {
      VStack(spacing: AlbumTokens.stateGap) {
        Text(message)
          .font(Fonts.body(14))
          .foregroundStyle(Theme.textMuted)
          .multilineTextAlignment(.center)
        Button("Try again") { model.reloadAlbum() }
          .buttonStyle(PillButtonStyle(.secondary))
          .frame(width: AlbumTokens.retryWidth)
      }
      .frame(maxWidth: .infinity)
      .padding(.horizontal, Theme.gutter)
      .padding(.top, AlbumTokens.stateTop)
    } else if model.albumState == .loading {
      ProgressView()
        .tint(Theme.textMuted)
        .frame(maxWidth: .infinity)
        .padding(.top, AlbumTokens.stateTop)
        .accessibilityLabel("Loading the photos")
    } else {
      Text(running ? "No photos yet. The first one shows up here." : "No photos were taken.")
        .font(Fonts.body(14))
        .foregroundStyle(Theme.textMuted)
        .multilineTextAlignment(.center)
        .frame(maxWidth: .infinity)
        .padding(.horizontal, Theme.gutter)
        .padding(.top, AlbumTokens.stateTop)
    }
  }

  private func printTile(_ item: AlbumItem) -> some View {
    Button { open = item } label: {
      GalleryTokens.tileBg
        .aspectRatio(GalleryTokens.tileAspect, contentMode: .fit)
        .overlay {
          GalleryThumb(url: item.shot.thumb, blurhash: item.shot.blurhash, portrait: item.shot.portrait)
        }
        .overlay(alignment: .bottom) { TileCaption(name: item.author) }
        .clipShape(RoundedRectangle(cornerRadius: GalleryTokens.tileRadius, style: .continuous))
    }
    .buttonStyle(PressScaleStyle(scale: PressTokens.tile))
    .zoomSource(id: item.id, in: zoom)
    .accessibilityLabel("Photo by \(item.author)")
    .accessibilityHint("Opens the photo")
  }
}

// MARK: The gallery before the reveal

/// The gallery before the reveal (2026-11-23, the user) — the app's
/// `DevelopingHero` over the grid: the event image with the name and the
/// countdown, how many photos so far from how many people, "Camera" and the
/// host's "Develop now" as glass capsules, then every photo of the film,
/// newest first — the guest's own sharp (a tap opens the viewer), everyone
/// else's as the blurhash their phone sent, with the photographer's name and
/// the time left. The files themselves stay behind RLS until the developing.
private struct GalleryView: View {
  let event: EventInfo
  let now: Date
  @Binding var showStore: Bool
  @EnvironmentObject private var model: ClipModel
  @State private var open: ShotItem?
  @State private var showBook = false
  /// The host's "Develop now" asks first.
  @State private var confirmEnd = false
  @Namespace private var zoom

  private let columns = Array(
    repeating: GridItem(.flexible(), spacing: GalleryTokens.gap),
    count: GalleryTokens.columns
  )

  /// The event is over and a delayed reveal is still to come (1.3.0): the
  /// cameras are closed, the smudges stay, the countdown runs to the reveal.
  private var over: Bool { event.isDeveloped(now: now) }

  var body: some View {
    let tiles = model.galleryTiles
    GeometryReader { geo in
      let hero = heroHeight(geo)
      ZStack(alignment: .top) {
        HeroCover(event: event, width: geo.size.width, height: hero, top: geo.safeAreaInsets.top)

        ScrollViewReader { proxy in
          ScrollView {
            VStack(spacing: 0) {
              header(count: tiles.count)
                .padding(.horizontal, HeroTokens.paddingX)
                .padding(.bottom, HeroTokens.paddingBottom)
                .frame(maxWidth: .infinity, minHeight: max(0, hero - geo.safeAreaInsets.top), alignment: .bottom)
                // Over the page's fade, which reaches up behind it.
                .zIndex(1)
              VStack(spacing: 0) {
                if model.hasGuestbook {
                  GuestbookTeaser { showBook = true }
                    .padding(.horizontal, GuestbookTokens.teaserMarginX)
                    .padding(.top, GuestbookTokens.teaserTop)
                }
                grid(tiles)
                  .padding(.top, GalleryTokens.gridTop)
                  .padding(.bottom, GalleryTokens.gridBottom)
              }
              .frame(maxWidth: .infinity)
              .modifier(PageFade())
            }
          }
          .scrollIndicators(.hidden)
          .onAppear {
            // From the camera's tile: the guest's own newest photo.
            // (Only the guest's own tiles have no `userId`.)
            focusOwn(tiles.first { $0.userId == nil }?.id, proxy: proxy, model: model)
          }
        }
      }
    }
    .task(id: event.id) {
      await model.loadShots()
      await model.loadGallery()
      await model.loadGuestbook()
    }
    .fullScreenCover(item: $open) { shot in
      PhotoViewer(start: shot.id, event: event, zoom: zoom)
        .environmentObject(model)
    }
    .fullScreenCover(isPresented: $showBook) {
      GuestbookScreen(event: event).environmentObject(model)
    }
    .alert("Develop now?", isPresented: $confirmEnd) {
      Button("Develop now") { model.developNow() }
      Button("Cancel", role: .cancel) {}
    } message: {
      Text("Everyone’s photos are revealed right away. This can’t be undone.")
    }
  }

  // MARK: Header

  private func header(count: Int) -> some View {
    let people = model.galleryPeople
    return VStack(spacing: 0) {
      HeroTitle(name: event.name, demo: model.isDemo)
      // To the end while the event runs; after it, to a delayed reveal —
      // then a line says what the countdown runs to.
      if over {
        HeroLine(text: "Everyone’s photos show in")
          .padding(.top, HeroTokens.statGap)
      }
      HeroCountdown(end: event.waitsFor(now: now), now: now,
                    spoken: over ? "until everyone’s photos show" : "until the film is developed")
        .padding(.top, over ? 0 : HeroTokens.countdownGap)
      // Nothing to count yet: the grid says so.
      if count > 0 {
        HeroLine(text: "\(count) \(count == 1 ? "photo" : "photos") so far from \(people) \(people == 1 ? "person" : "people")")
          .padding(.top, HeroTokens.statGap)
      }
      // Nothing to press (the event is over, a guest): no empty row.
      if (!over && model.shotsLeft != 0) || model.isHost {
        HeroActions { buttons }
          .padding(.top, HeroTokens.actionsTop)
      }
      if let failure = model.endError {
        HeroLine(text: failure)
          .padding(.top, HeroTokens.noteTop)
      }
      HeroLine(text: lede)
        .padding(.top, HeroTokens.noteTop)
      GetLeftLink { showStore = true }
        .padding(.top, HeroTokens.linkTop)
    }
    .frame(maxWidth: .infinity)
  }

  @ViewBuilder private var buttons: some View {
    // As `backToCamera()` decides it: while the event runs and the roll has
    // shots left.
    if !over, model.shotsLeft != 0 {
      GlassButton(icon: "camera", title: "Camera", label: "Back to the camera") {
        model.backToCamera()
      }
    }
    // The host need not wait for the clock (`end_event()`); in a demo that is
    // the visitor. Also after the end, while a delayed reveal is still to come.
    if model.isHost {
      GlassButton(
        icon: "sunrise",
        title: model.ending ? "Developing…" : "Develop now",
        label: "Develop now. Reveals everyone’s photos."
      ) { confirmEnd = true }
        .disabled(model.ending)
    }
  }

  /// What the guest is told under the buttons, by where the moment stands.
  private var lede: String {
    if over {
      return "The event is over. Everyone’s photos clear up when the countdown ends."
    }
    var when = "when the film is developed"
    if let at = event.delayedRevealAt {
      when = "on \(EndFormat.date(at)) at \(EndFormat.time(at))"
    }
    if model.shotsLeft == 0 {
      return "That was your last photo. Everyone else’s clear up \(when)."
    }
    return "Only yours are sharp for now. Everyone else’s clear up \(when)."
  }

  // MARK: Grid

  @ViewBuilder private func grid(_ tiles: [GalleryTile]) -> some View {
    if tiles.isEmpty {
      Text("No photos yet. The first one shows up here.")
        .font(Fonts.body(14))
        .foregroundStyle(Theme.textMuted)
        .multilineTextAlignment(.center)
        .frame(maxWidth: .infinity)
        .padding(.horizontal, Theme.gutter)
        .padding(.top, 24)
    } else {
      // A tile counts down to when it clears up: the end, or a delayed reveal.
      let time = tileCountdown(to: event.delayedRevealAt ?? event.endsAt, now: now)
      LazyVGrid(columns: columns, spacing: GalleryTokens.gap) {
        ForEach(tiles) { tile in
          switch tile.kind {
          case let .mine(shot):
            mineTile(shot)
          case let .theirs(blurhash, author, portrait):
            TheirTile(blurhash: blurhash, portrait: portrait, author: author, time: time)
          }
        }
      }
      .padding(.horizontal, GalleryTokens.gridPaddingX)
    }
  }

  private func mineTile(_ shot: ShotItem) -> some View {
    let mission = model.mission(for: shot.id)
    return Button { open = shot } label: {
      GalleryTokens.tileBg
        .aspectRatio(GalleryTokens.tileAspect, contentMode: .fit)
        .overlay { GalleryThumb(url: shot.thumb) }
        .clipShape(RoundedRectangle(cornerRadius: GalleryTokens.tileRadius, style: .continuous))
        .overlay(alignment: .topTrailing) {
          if mission != nil { MissionBadge() }
        }
    }
    .buttonStyle(PressScaleStyle(scale: PressTokens.tile))
    .zoomSource(id: shot.id, in: zoom)
    .accessibilityLabel("Your photo" + (mission.map { ", for the mission: \($0.body)" } ?? ""))
    .accessibilityHint("Opens the photo")
  }
}

/// Someone else's photo before the reveal (`hidden-photo-tile.tsx`): its
/// smudge stretched to the tile (an empty frame without one), a small glass
/// countdown in the middle, the photographer's name at the foot. Not
/// tappable — there is nothing more to see yet.
private struct TheirTile: View {
  let blurhash: String?
  let portrait: Bool
  let author: String
  let time: String

  var body: some View {
    GalleryTokens.frameFill
      .aspectRatio(GalleryTokens.tileAspect, contentMode: .fit)
      .overlay {
        if let blurhash, let smudge = BlurhashCache.image(blurhash, portrait: portrait) {
          Image(uiImage: smudge)
            .resizable()
            .interpolation(.medium)
            .scaledToFill()
            .overlay(GalleryTokens.smudgeDim)
        }
      }
      .overlay { badge }
      .overlay(alignment: .bottom) { TileCaption(name: author) }
      .clipShape(RoundedRectangle(cornerRadius: GalleryTokens.tileRadius, style: .continuous))
      .accessibilityElement(children: .ignore)
      .accessibilityLabel("A photo by \(author), hidden for another \(time)")
  }

  /// Glass, because it floats over the smudge.
  private var badge: some View {
    HStack(spacing: GalleryTokens.timeGap) {
      Image(systemName: "clock")
        .font(.system(size: GalleryTokens.timeIcon, weight: .medium))
      Text(time)
        .font(Fonts.medium(GalleryTokens.timeFont))
        .monospacedDigit()
        .lineLimit(1)
    }
    .foregroundStyle(Theme.text)
    .padding(.horizontal, GalleryTokens.timePaddingX)
    .frame(height: GalleryTokens.timeHeight)
    .glass(Capsule())
    .dynamicTypeSize(...DynamicTypeSize.large)
  }
}

/// A photo on a tile of the gallery or the album: a file while it is queued,
/// a signed URL once uploaded, decoded small. Loaded once into state (the gallery redraws every
/// second for its countdowns) and kept in a small cache across tiles.
/// A tile's picture. With a blurhash (the developed album, 2026-11-29, as in
/// the app) the tile opens as a soft smudge of its own colours and the
/// thumbnail fades in over it, instead of an empty tile that pops.
private struct GalleryThumb: View {
  let url: URL?
  var blurhash: String? = nil
  var portrait = true
  @State private var image: UIImage?

  var body: some View {
    ZStack {
      if let blurhash, image == nil, let smudge = BlurhashCache.image(blurhash, portrait: portrait) {
        Image(uiImage: smudge)
          .resizable()
          .interpolation(.medium)
          .scaledToFill()
          .transition(.opacity)
      }
      if let image {
        Image(uiImage: image)
          .resizable()
          .scaledToFill()
          .transition(.opacity)
      }
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity)
    .clipped()
    .task(id: url) {
      guard let url else { image = nil; return }
      if let hit = ThumbCache.images[url] { image = hit; return }
      guard let loaded = await PhotoLoader.thumbnail(url, maxPixel: GalleryTokens.thumbPixels) else { return }
      ThumbCache.store(loaded, for: url)
      // Over a smudge it develops; without one it simply appears, as before.
      if blurhash != nil {
        withAnimation(.easeOut(duration: GalleryTokens.thumbFade)) { image = loaded }
      } else {
        image = loaded
      }
    }
  }
}

@MainActor
private enum ThumbCache {
  static var images: [URL: UIImage] = [:]

  static func store(_ image: UIImage, for url: URL) {
    if images.count >= GalleryTokens.thumbCacheLimit { images.removeAll(keepingCapacity: true) }
    images[url] = image
  }
}

// MARK: Messages

struct MessageScreen: View {
  let eyebrow: String
  let plain: String
  let emphasis: String
  let message: String
  var retry: (@MainActor () -> Void)?
  var retryLabel = "Try again"

  var body: some View {
    VStack(alignment: .leading, spacing: 0) {
      Eyebrow(text: eyebrow).padding(.top, 48)
      Headline(plain: plain, emphasis: emphasis, size: 40).padding(.top, 14)
      Text(message)
        .font(Fonts.body(15))
        .foregroundStyle(Theme.textMuted)
        .padding(.top, 20)
      Spacer()
      if let retry {
        Button(retryLabel, action: retry)
          .buttonStyle(PillButtonStyle())
          .padding(.bottom, 12)
      }
    }
    .padding(.horizontal, Theme.gutter)
    .frame(maxWidth: .infinity, alignment: .leading)
  }
}
