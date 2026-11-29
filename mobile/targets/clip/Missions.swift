import SwiftUI

/*
  Missions in the clip (2026-11-18) — the app's camera chrome and sheets
  (`components/ui/mission-chrome.tsx`, `mission-sheet.tsx`, `name-picker.tsx`)
  in SwiftUI. Same copy, same rules:

  - A compact capsule in the camera header's top right (a target and "1/3",
    since 1.3.0; "Missions 1/3" under the roll counter before) opens the list;
    tapping an open mission arms the next shot, "Next photo: …" sits directly
    under the roll counter with an × to let it go.
  - In Your shots, a photo can be marked afterwards ("Which mission?").
  - 11 offers the names the host listed for personal missions, as badges.
  - No intro sheet in the clip (the user's call), and no haptics.
*/

// MARK: Camera chrome

/// "Missions 1/3" — opens the list. `compact`: the camera header's top right
/// (1.3.0), a target and "1/3" only.
struct MissionCapsule: View {
  let done: Int
  let total: Int
  var compact = false
  let action: () -> Void

  private var all: Bool { total > 0 && done >= total }

  var body: some View {
    Button(action: action) {
      HStack(spacing: CameraTokens.missionsGap) {
        Image(systemName: all ? "checkmark" : "target")
          .font(.system(size: CameraTokens.missionsIcon, weight: .medium))
        Text(compact ? "\(done)/\(total)" : "Missions \(done)/\(total)")
          .font(Fonts.medium(CameraTokens.missionsFont))
          .monospacedDigit()
          .lineLimit(1)
          .dynamicTypeSize(...DynamicTypeSize.xxLarge)
      }
      .foregroundStyle(all ? Theme.green : Theme.text)
      .padding(.horizontal, CameraTokens.missionsPaddingX)
      .frame(height: compact ? CameraTokens.missionsHeight : 28)
      .glass(Capsule(), interactive: true)
      .padding(8)
      .contentShape(Rectangle())
      .padding(-8)
    }
    .buttonStyle(PressScaleStyle())
    .accessibilityLabel("Missions, \(done) of \(total) done")
    .accessibilityHint("Shows your missions")
  }
}

/// "Next photo: …" at the viewfinder's top edge, with an × to let it go.
struct ArmedNote: View {
  let text: String
  /// A tap on the note opens the list, as the capsule does.
  let open: () -> Void
  let clear: () -> Void

  @Environment(\.accessibilityReduceMotion) private var reduceMotion

  var body: some View {
    HStack(spacing: 6) {
      Button(action: open) {
        HStack(spacing: 6) {
          Image(systemName: "target")
            .font(.system(size: 12, weight: .medium))
            .foregroundStyle(Theme.text)
          (Text("Next photo: ").foregroundStyle(Theme.textMuted) + Text(text).foregroundStyle(Theme.text))
            .font(Fonts.body(13))
            .lineLimit(2)
            .multilineTextAlignment(.leading)
        }
        .contentShape(Rectangle())
      }
      .buttonStyle(.plain)
      .accessibilityLabel("Next photo: \(text)")
      .accessibilityHint("Shows your missions")
      Button(action: clear) {
        Image(systemName: "xmark")
          .font(.system(size: 11, weight: .semibold))
          .foregroundStyle(Theme.text)
          .frame(width: 28, height: 28)
          .contentShape(Rectangle())
      }
      .buttonStyle(PressScaleStyle(scale: 0.85))
      .accessibilityLabel("Not for a mission")
    }
    .padding(.leading, 12)
    .padding(.trailing, 6)
    .padding(.vertical, 3)
    // Fade a wrapper, never the glass itself.
    .glass(Capsule())
    .padding(.horizontal, 18)
    .frame(maxHeight: .infinity, alignment: .top)
    // Arrives from the capsule that armed it, and leaves the same way.
    .transition(reduceMotion ? .opacity : .offset(y: -10).combined(with: .opacity))
  }
}

// MARK: Sheets

/// The list on the camera: tap an open mission, the next photo is for it.
struct MissionListSheet: View {
  @EnvironmentObject private var model: ClipModel
  @Environment(\.dismiss) private var dismiss

  var body: some View {
    let done = model.missions.filter { $0.photoId != nil }.count
    SheetBody(
      plain: "Your ",
      emphasis: "missions.",
      lede: done == model.missions.count
        ? "All done. Photos stay hidden until the film is developed."
        : "Pick one, then take the photo."
    ) {
      ForEach(model.missions) { mission in
        let isDone = mission.photoId != nil
        let isArmed = mission.id == model.armedId
        MissionRow(mission: mission, dimmed: isDone) {
          if isDone {
            Label("Done", systemImage: "checkmark").foregroundStyle(Theme.green)
          } else if isArmed {
            Label("Next photo", systemImage: "target").foregroundStyle(Theme.text)
          } else {
            Image(systemName: "camera").foregroundStyle(Theme.textMuted)
          }
        } action: {
          model.arm(mission)
          dismiss()
        }
        .disabled(isDone)
        .accessibilityLabel(isDone ? "\(mission.body). Done." :
          isArmed ? "\(mission.body). Your next photo is for this." : mission.body)
      }
    }
  }
}

/// "Which mission?" — marks a photo afterwards, from Your shots.
struct MissionPicker: View {
  let photoId: String
  let done: () -> Void
  @EnvironmentObject private var model: ClipModel
  @State private var busy = false
  @State private var error: String?

  var body: some View {
    let current = model.mission(for: photoId)
    SheetBody(
      plain: "Which ",
      emphasis: "mission?",
      lede: "Mark what this photo was for. Nobody sees it until the film is developed."
    ) {
      ForEach(model.missions) { mission in
        let here = mission.id == current?.id
        let elsewhere = !here && mission.photoId != nil
        MissionRow(
          mission: mission,
          detail: elsewhere ? "Done with another photo. Picking it moves it here." : nil
        ) {
          if here { Image(systemName: "checkmark").foregroundStyle(Theme.text) }
        } action: {
          here ? done() : pick(mission.id)
        }
        .accessibilityLabel(here ? "\(mission.body). This photo." :
          elsewhere ? "\(mission.body). Done with another photo." : mission.body)
      }
      PlainRow(text: "Not a mission") {
        if current == nil { Image(systemName: "checkmark").foregroundStyle(Theme.text) }
      } action: {
        current == nil ? done() : pick(nil)
      }
      if let error {
        Text(error)
          .font(Fonts.body(13))
          .foregroundStyle(Theme.textMuted)
      }
    }
    .disabled(busy)
  }

  private func pick(_ missionId: String?) {
    busy = true
    error = nil
    Task {
      defer { busy = false }
      do {
        try await model.tag(photoId: photoId, missionId: missionId)
        done()
      } catch let failure as ClipError where failure.hint == "event_closed" {
        error = "The film is developed. Missions are locked."
      } catch let failure as ClipError where failure.hint == "not_yours" {
        error = "That mission isn’t one of yours."
      } catch {
        self.error = messageFor(error)
      }
    }
  }
}

/// Headline, lede and rows. The sheet is as tall as they are (2026-11-29,
/// the user: half the screen stood empty under two rows), and scrolls once
/// they outgrow the screen.
private struct SheetBody<Rows: View>: View {
  let plain: String
  let emphasis: String
  let lede: String
  @ViewBuilder let rows: Rows
  @State private var height: CGFloat = 320

  var body: some View {
    ScrollView {
      VStack(alignment: .leading, spacing: 0) {
        Headline(plain: plain, emphasis: emphasis, size: SheetTokens.headline)
        Text(lede)
          .font(Fonts.body(14))
          .foregroundStyle(Theme.textMuted)
          .fixedSize(horizontal: false, vertical: true)
          .padding(.top, 8)
        VStack(spacing: 8) { rows }
          .padding(.top, 20)
      }
      .padding(.horizontal, Theme.gutter)
      .padding(.top, 28)
      .padding(.bottom, 24)
      .onGeometryChange(for: CGFloat.self) { $0.size.height } action: { height = $0 }
    }
    .scrollBounceBehavior(.basedOnSize)
    .scrollIndicators(.hidden)
    .background(Theme.card.ignoresSafeArea())
    // The system's sheet on the app's surface, fitted: swipe down dismisses.
    .presentationDetents([.height(height)])
    .sheetSurface()
  }
}

private struct MissionRow<Trailing: View>: View {
  let mission: Mission
  var detail: String?
  var dimmed = false
  @ViewBuilder let trailing: Trailing
  let action: () -> Void

  var body: some View {
    Button(action: action) {
      HStack(spacing: 12) {
        VStack(alignment: .leading, spacing: 4) {
          if mission.personal {
            Eyebrow(text: "Just for you")
          }
          Text(mission.body)
            .font(Fonts.body(16))
            .foregroundStyle(dimmed ? Theme.textDim : Theme.text)
            .multilineTextAlignment(.leading)
            .fixedSize(horizontal: false, vertical: true)
          if let detail {
            Text(detail)
              .font(Fonts.body(13))
              .foregroundStyle(Theme.textMuted)
              .fixedSize(horizontal: false, vertical: true)
          }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        trailing
          .font(Fonts.medium(13))
          .labelStyle(.titleAndIcon)
      }
      .padding(.horizontal, 16)
      .padding(.vertical, 14)
      .background(Theme.field, in: RoundedRectangle(cornerRadius: 16, style: .continuous))
      .overlay(RoundedRectangle(cornerRadius: 16, style: .continuous).stroke(Theme.hairline, lineWidth: 1))
      .contentShape(Rectangle())
    }
    .buttonStyle(PressScaleStyle(scale: PressTokens.card))
  }
}

private struct PlainRow<Trailing: View>: View {
  let text: String
  @ViewBuilder let trailing: Trailing
  let action: () -> Void

  var body: some View {
    Button(action: action) {
      HStack {
        Text(text)
          .font(Fonts.body(16))
          .foregroundStyle(Theme.text)
          .frame(maxWidth: .infinity, alignment: .leading)
        trailing.font(Fonts.medium(13))
      }
      .padding(.horizontal, 16)
      .padding(.vertical, 14)
      .background(Theme.field, in: RoundedRectangle(cornerRadius: 16, style: .continuous))
      .overlay(RoundedRectangle(cornerRadius: 16, style: .continuous).stroke(Theme.hairline, lineWidth: 1))
      .contentShape(Rectangle())
    }
    .buttonStyle(PressScaleStyle(scale: PressTokens.card))
    .accessibilityLabel(text)
  }
}

// MARK: 11 — the host's names

/// `NameBadges` and the add badge.
enum NameBadgeTokens {
  static let gap: CGFloat = 8
  static let paddingX: CGFloat = 18
  static let height: CGFloat = 44
  static let font: CGFloat = 15
  static let icon: CGFloat = 13
  static let iconGap: CGFloat = 6
  static let hintGap: CGFloat = 14
}

/// The names the host listed for personal missions, as badges that wrap
/// (2026-11-29, the user, replacing one full-width row per name): solid
/// off-white when chosen, a faint fill and a hairline when not. Tapping one
/// picks it and puts the field away again. Only names nobody else holds.
struct NameBadges: View {
  @EnvironmentObject private var model: ClipModel

  var body: some View {
    VStack(alignment: .leading, spacing: NameBadgeTokens.hintGap) {
      Text("Tap yours if you’re here.")
        .font(Fonts.body(15))
        .foregroundStyle(Theme.textDim)
      FlowLayout(spacing: NameBadgeTokens.gap) {
        ForEach(model.names) { name in
          badge(name)
        }
      }
    }
    .animation(.easeInOut(duration: 0.2), value: model.names)
    .animation(.spring(response: 0.3, dampingFraction: 1), value: model.pickedName)
    .transition(.opacity)
  }

  private func badge(_ name: MissionName) -> some View {
    let selected = !model.typingName && model.pickedName == name.id
    return Button {
      model.pickedName = name.id
      model.typingName = false
      model.nameError = nil
    } label: {
      HStack(spacing: NameBadgeTokens.iconGap) {
        if selected {
          Image(systemName: "checkmark")
            .font(.system(size: NameBadgeTokens.icon, weight: .semibold))
        }
        Text(name.name)
          .font(Fonts.medium(NameBadgeTokens.font))
          .lineLimit(1)
      }
      .foregroundStyle(selected ? Theme.onLight : Theme.text)
      .padding(.horizontal, NameBadgeTokens.paddingX)
      .frame(height: NameBadgeTokens.height)
      .background(selected ? Theme.text : Theme.field, in: Capsule())
      .overlay(Capsule().stroke(selected ? Theme.text : Theme.hairlineStrong, lineWidth: 1))
      .contentShape(Capsule())
    }
    .buttonStyle(PressScaleStyle(scale: PressTokens.icon))
    .disabled(model.busy)
    .accessibilityLabel(name.name)
    .accessibilityAddTraits(selected ? .isSelected : [])
  }
}

/// "+ Add your name" — above Continue, for a guest the host did not list.
struct AddNameBadge: View {
  let action: () -> Void

  var body: some View {
    Button(action: action) {
      HStack(spacing: NameBadgeTokens.iconGap) {
        Image(systemName: "plus")
          .font(.system(size: NameBadgeTokens.icon, weight: .semibold))
        Text("Add your name")
          .font(Fonts.medium(NameBadgeTokens.font))
      }
      .foregroundStyle(Theme.text)
      .padding(.horizontal, NameBadgeTokens.paddingX)
      .frame(height: NameBadgeTokens.height)
      .overlay(Capsule().strokeBorder(Theme.hairlineStrong, style: StrokeStyle(lineWidth: 1, dash: [4, 3])))
      .contentShape(Capsule())
    }
    .buttonStyle(PressScaleStyle(scale: PressTokens.icon))
    .accessibilityLabel("Not on the list. Add your name")
  }
}

/// Lays its children out in rows, left to right, wrapping at the edge.
struct FlowLayout: Layout {
  var spacing: CGFloat = 8

  func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
    let rows = arrange(width: proposal.width ?? .infinity, subviews: subviews)
    let height = rows.last.map { $0.y + $0.height } ?? 0
    let width = rows.map(\.width).max() ?? 0
    return CGSize(width: proposal.width ?? width, height: height)
  }

  func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
    let rows = arrange(width: bounds.width, subviews: subviews)
    for row in rows {
      var x = bounds.minX
      for index in row.indices {
        let size = subviews[index].sizeThatFits(.unspecified)
        subviews[index].place(at: CGPoint(x: x, y: bounds.minY + row.y),
                              proposal: ProposedViewSize(width: min(size.width, bounds.width), height: size.height))
        x += min(size.width, bounds.width) + spacing
      }
    }
  }

  private struct Row {
    var indices: [Int] = []
    var y: CGFloat = 0
    var width: CGFloat = 0
    var height: CGFloat = 0
  }

  private func arrange(width: CGFloat, subviews: Subviews) -> [Row] {
    var rows: [Row] = []
    var row = Row()
    for index in subviews.indices {
      let size = subviews[index].sizeThatFits(.unspecified)
      let itemWidth = min(size.width, width)
      let needed = row.indices.isEmpty ? itemWidth : row.width + spacing + itemWidth
      if !row.indices.isEmpty && needed > width {
        rows.append(row)
        row = Row(y: row.y + row.height + spacing)
      }
      row.width = row.indices.isEmpty ? itemWidth : row.width + spacing + itemWidth
      row.height = max(row.height, size.height)
      row.indices.append(index)
    }
    if !row.indices.isEmpty { rows.append(row) }
    return rows
  }
}
