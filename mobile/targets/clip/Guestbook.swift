import ImageIO
import PhotosUI
import SwiftUI
import UIKit

/*
  The guest book in the clip (1.3.0) — the app's `(library)/guestbook/[id]`,
  `compose`, `components/ui/polaroid.tsx`, `guestbook-viewer.tsx` and
  `guestbook-teaser.tsx` in SwiftUI. The rules are the server's
  (`20261128030000_guestbook.sql` and the two after it):

  - Not part of the reveal: every member sees every entry right away.
  - One polaroid (an entry with a picture) and one note per guest, never
    counted against the roll; before, during and after the event.
  - The author edits the words and deletes; the host deletes any.

  Shown only while `events.guestbook` is true — on a server without the
  column that is never, and nothing here is reachable.

  Differences from the app, on purpose:
  - No selfie camera for the polaroid: a photo from the phone (`PhotosPicker`,
    which needs no permission) or a note. A second camera session in the clip
    was not worth the risk uncompiled.
  - The handwriting is the system's serif italic: the app's Caveat is not
    bundled in the clip (fonts count against its size).
  - No print coming out of a slot, no drag down to close an opened entry, no
    reporting (the clip's album has none either).
*/

// MARK: The row that advertises the book

/// "Guest book" under the gallery's and the album's header and at the top of
/// Your photos: a book on a small sheet of the polaroids' paper, how many
/// entries there are, and the way in. The owner draws it only when the
/// moment has a guest book (`ClipModel.hasGuestbook`).
struct GuestbookTeaser: View {
  let action: () -> Void
  @EnvironmentObject private var model: ClipModel

  private var line: String {
    let count = model.guestbook.count
    if count == 0 { return "Be the first to write something." }
    return count == 1 ? "1 entry" : "\(count) entries"
  }

  var body: some View {
    Button(action: action) {
      HStack(spacing: GuestbookTokens.teaserGap) {
        Image(systemName: "book")
          .font(.system(size: GuestbookTokens.teaserIcon, weight: .medium))
          .foregroundStyle(GuestbookTokens.ink)
          .frame(width: GuestbookTokens.teaserIconBox, height: GuestbookTokens.teaserIconBox)
          .background(
            GuestbookTokens.paper,
            in: RoundedRectangle(cornerRadius: GuestbookTokens.teaserIconRadius, style: .continuous)
          )
          .rotationEffect(.degrees(GuestbookTokens.teaserIconTilt))
          .accessibilityHidden(true)

        VStack(alignment: .leading, spacing: GuestbookTokens.teaserCopyGap) {
          Text("Guest book")
            .font(Fonts.display(GuestbookTokens.teaserTitle))
            .foregroundStyle(Theme.text)
            .lineLimit(1)
          Text(line)
            .font(Fonts.body(GuestbookTokens.teaserLine))
            .monospacedDigit()
            .foregroundStyle(Theme.textMuted)
            .lineLimit(2)
        }
        .frame(maxWidth: .infinity, alignment: .leading)

        Image(systemName: "chevron.right")
          .font(.system(size: GuestbookTokens.teaserChevron, weight: .semibold))
          .foregroundStyle(Theme.textMuted)
          .accessibilityHidden(true)
      }
      .padding(GuestbookTokens.teaserPadding)
      .background(
        GuestbookTokens.teaserBg,
        in: RoundedRectangle(cornerRadius: GuestbookTokens.teaserRadius, style: .continuous)
      )
      .overlay(
        RoundedRectangle(cornerRadius: GuestbookTokens.teaserRadius, style: .continuous)
          .stroke(GuestbookTokens.teaserBorder, lineWidth: 1)
      )
      .contentShape(Rectangle())
    }
    .buttonStyle(PressScaleStyle(scale: 0.98))
    .accessibilityElement(children: .ignore)
    .accessibilityLabel("Guest book. \(line)")
    .accessibilityAddTraits(.isButton)
  }
}

// MARK: The print

/// One entry as instant film: warm paper with a fine edge, the picture seated
/// in it, and a wide bottom edge written on — the note and "— Name". A note
/// without a picture is the same print with larger words where the picture
/// would be. Everything is sized from `width`, so the grid's small prints and
/// the large one are the same drawing.
struct PolaroidView: View {
  let note: String?
  let author: String
  let hasPhoto: Bool
  /// The picture: a signed URL (an entry) …
  var photo: URL?
  /// … or the one just chosen (the composer).
  var image: UIImage?
  let width: CGFloat
  /// The grid cuts the note short; an opened print shows all of it.
  var noteLines: Int?

  var body: some View {
    let border = (width * GuestbookTokens.frame).rounded()
    let inner = max(1, width - border * 2)
    let radius = max(GuestbookTokens.radiusMin, width * GuestbookTokens.radius)
    let footHeight = (width * GuestbookTokens.foot).rounded()
    let words = (note ?? "").trimmingCharacters(in: .whitespacesAndNewlines)

    VStack(spacing: 0) {
      if hasPhoto {
        ZStack {
          GuestbookTokens.photoBg
          if let image {
            Image(uiImage: image)
              .resizable()
              .scaledToFill()
              .frame(width: inner, height: inner)
              .clipped()
          } else {
            PolaroidPicture(url: photo)
              .frame(width: inner, height: inner)
              .clipped()
          }
        }
        .frame(width: inner, height: inner)
        .clipShape(RoundedRectangle(cornerRadius: GuestbookTokens.photoRadius, style: .continuous))
        .overlay(
          RoundedRectangle(cornerRadius: GuestbookTokens.photoRadius, style: .continuous)
            .stroke(GuestbookTokens.photoEdge, lineWidth: 1)
        )
        .accessibilityHidden(true)

        VStack(spacing: 2) {
          if !words.isEmpty {
            Text(words)
              .font(hand(width * GuestbookTokens.noteSize))
              .foregroundStyle(GuestbookTokens.ink)
              .multilineTextAlignment(.center)
              .lineLimit(noteLines)
              .minimumScaleFactor(0.8)
              .fixedSize(horizontal: false, vertical: true)
          }
          signature
        }
        .frame(width: inner)
        .frame(minHeight: footHeight)
      } else {
        VStack(spacing: 6) {
          Text(words)
            .font(hand(width * GuestbookTokens.textOnlyNoteSize))
            .foregroundStyle(GuestbookTokens.ink)
            .multilineTextAlignment(.center)
            .lineLimit(noteLines.map { $0 + 4 })
            .minimumScaleFactor(0.7)
            .fixedSize(horizontal: false, vertical: true)
          signature
        }
        .frame(width: inner)
        .frame(minHeight: inner + footHeight)
      }
    }
    .padding(.horizontal, border)
    .padding(.top, border)
    .frame(width: width)
    .background(GuestbookTokens.paper, in: RoundedRectangle(cornerRadius: radius, style: .continuous))
    .overlay(
      RoundedRectangle(cornerRadius: radius, style: .continuous)
        .stroke(GuestbookTokens.paperEdge, lineWidth: 1)
    )
    .shadow(color: GuestbookTokens.shadow, radius: GuestbookTokens.shadowRadius, x: 0, y: GuestbookTokens.shadowY)
    // A print's text is part of the drawing: it does not grow with the system's text size.
    .dynamicTypeSize(.large)
  }

  private var signature: some View {
    Text("— \(author)")
      .font(hand(max(GuestbookTokens.authorMin, width * GuestbookTokens.authorSize)))
      .foregroundStyle(GuestbookTokens.inkSoft)
      .lineLimit(1)
  }

  /// The app writes in Caveat; the clip bundles no handwriting, so the
  /// system's serif in italic stands in.
  private func hand(_ size: CGFloat) -> Font {
    Font.system(size: size, weight: .regular, design: .serif).italic()
  }
}

/// A polaroid's picture from its signed URL, decoded small and kept in state
/// (the book is re-read every 20 s; the picture is not).
private struct PolaroidPicture: View {
  let url: URL?
  @State private var loaded: UIImage?

  var body: some View {
    ZStack {
      if let loaded {
        Image(uiImage: loaded)
          .resizable()
          .scaledToFill()
      }
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity)
    .task(id: url) {
      guard let url else { return }
      if let picture = await PhotoLoader.thumbnail(url, maxPixel: Int(GuestbookTokens.photoPixels)) {
        loaded = picture
      }
    }
  }
}

// MARK: The picture for a polaroid

/// What the composer holds and uploads: the square, as an image and as the
/// JPEG that goes to the bucket. Made once off the main thread and only read
/// afterwards, hence unchecked.
struct PreparedPolaroid: @unchecked Sendable {
  let image: UIImage
  let jpeg: Data
  /// Pixels along each side.
  let side: Int
}

enum PolaroidPrep {
  /// A photo from the phone as the polaroid's picture: upright, a centred
  /// square, at most `photoPixels` a side, JPEG. Decoded small first — a
  /// 48 MP original must never be held whole in a clip's memory.
  static func prepare(_ data: Data) -> PreparedPolaroid? {
    let options: [CFString: Any] = [
      kCGImageSourceCreateThumbnailFromImageAlways: true,
      kCGImageSourceCreateThumbnailWithTransform: true,
      kCGImageSourceThumbnailMaxPixelSize: Int(GuestbookTokens.photoPixels) * 2,
    ]
    guard let source = CGImageSourceCreateWithData(data as CFData, nil),
          let small = CGImageSourceCreateThumbnailAtIndex(source, 0, options as CFDictionary)
    else { return nil }
    let side = min(small.width, small.height)
    guard side > 0 else { return nil }
    let crop = CGRect(x: (small.width - side) / 2, y: (small.height - side) / 2, width: side, height: side)
    guard let square = small.cropping(to: crop) else { return nil }

    let out = min(Int(GuestbookTokens.photoPixels), side)
    let format = UIGraphicsImageRendererFormat()
    format.scale = 1
    format.opaque = true
    let size = CGSize(width: out, height: out)
    let renderer = UIGraphicsImageRenderer(size: size, format: format)
    let image = renderer.image { _ in
      UIImage(cgImage: square).draw(in: CGRect(origin: .zero, size: size))
    }
    guard let jpeg = image.jpegData(compressionQuality: GuestbookTokens.photoQuality) else { return nil }
    return PreparedPolaroid(image: image, jpeg: jpeg, side: out)
  }
}

// MARK: The book

/// What the composer is opened with: a new polaroid (`picture`), a new note
/// (neither), or an entry whose words are changed (`editing`).
struct GuestbookDraft: Identifiable {
  let id = UUID()
  var picture: PreparedPolaroid?
  var editing: GuestbookEntry?
}

private enum GuestbookAddKind {
  case note, photo
}

/// The guest book: the prints two to a row, slightly askew, newest first. A
/// tap opens one large; the plus adds a note or a photo from the phone.
/// Re-read on appear and every 20 s — the clip has no realtime.
struct GuestbookScreen: View {
  let event: EventInfo
  @EnvironmentObject private var model: ClipModel
  @Environment(\.dismiss) private var dismiss

  @State private var choosing = false
  /// What the chooser's sheet was closed for; acted on once it is gone.
  @State private var pending: GuestbookAddKind?
  @State private var showPicker = false
  @State private var picked: PhotosPickerItem?
  @State private var draft: GuestbookDraft?
  @State private var open: GuestbookEntry?
  @State private var preparing = false
  @State private var error: String?

  private let columns = Array(
    repeating: GridItem(.flexible(), spacing: GuestbookTokens.gridGap, alignment: .top),
    count: 2
  )

  private var canAdd: Bool {
    model.hasGuestbook && model.guestbookLoaded && (model.canAddPolaroid || model.canAddNote)
  }

  private var lede: String {
    if !model.hasGuestbook { return "The host has switched the guest book off." }
    if model.guestbookLoaded, !model.canAddPolaroid, !model.canAddNote {
      return "You have left your polaroid and your note."
    }
    return "Leave one polaroid and one note. Everyone here sees it right away."
  }

  var body: some View {
    let entries = model.guestbook
    let printWidth = max(
      80,
      ((UIScreen.main.bounds.width - Theme.gutter * 2 - GuestbookTokens.gridGap) / 2).rounded(.down)
    )
    VStack(alignment: .leading, spacing: 0) {
      topBar
        .padding(.horizontal, Theme.gutter)
        .padding(.top, 16)

      ScrollView {
        VStack(alignment: .leading, spacing: 0) {
          Headline(plain: "The ", emphasis: "guest book.", size: 34)
            .padding(.top, GuestbookTokens.headerGap)
          Text(error ?? lede)
            .font(Fonts.body(14))
            .foregroundStyle(Theme.textMuted)
            .fixedSize(horizontal: false, vertical: true)
            .padding(.top, GuestbookTokens.introGap)
            .padding(.bottom, GuestbookTokens.introBottom)

          if entries.isEmpty {
            emptyState
          } else {
            LazyVGrid(columns: columns, spacing: GuestbookTokens.gridGap) {
              ForEach(Array(entries.enumerated()), id: \.element.id) { index, entry in
                Button { open = entry } label: {
                  PolaroidView(
                    note: entry.note, author: entry.author, hasPhoto: entry.hasPhoto,
                    photo: entry.photo, width: printWidth, noteLines: GuestbookTokens.gridNoteLines
                  )
                  .rotationEffect(.degrees(GuestbookTokens.tilt[index % GuestbookTokens.tilt.count]))
                }
                .buttonStyle(PressScaleStyle(scale: 0.97))
                .accessibilityElement(children: .ignore)
                .accessibilityLabel(label(for: entry))
                .accessibilityHint("Opens the entry")
              }
            }
            .padding(.bottom, GuestbookTokens.gridBottom)
          }
        }
        .padding(.horizontal, Theme.gutter)
        .frame(maxWidth: .infinity, alignment: .leading)
      }
      .scrollIndicators(.hidden)
    }
    .background(Theme.bg.ignoresSafeArea())
    .task {
      while !Task.isCancelled {
        await model.loadGuestbook()
        try? await Task.sleep(nanoseconds: GuestbookTokens.pollSeconds * 1_000_000_000)
      }
    }
    .sheet(isPresented: $choosing, onDismiss: runPending) {
      GuestbookAddSheet(canNote: model.canAddNote, canPolaroid: model.canAddPolaroid) { kind in
        pending = kind
        choosing = false
      }
    }
    .photosPicker(isPresented: $showPicker, selection: $picked, matching: .images)
    .onChange(of: picked) { _, item in
      guard let item else { return }
      prepare(item)
    }
    .fullScreenCover(item: $draft) { item in
      GuestbookComposer(draft: item).environmentObject(model)
    }
    .fullScreenCover(item: $open) { entry in
      GuestbookViewer(start: entry.id).environmentObject(model)
    }
  }

  private var topBar: some View {
    HStack {
      Button { dismiss() } label: {
        Image(systemName: "chevron.left")
          .font(.system(size: 16, weight: .medium))
          .foregroundStyle(Theme.text)
          .frame(width: 44, height: 44)
          .background(Theme.field, in: Circle())
          .overlay(Circle().stroke(Theme.hairline, lineWidth: 1))
      }
      .buttonStyle(PressScaleStyle())
      .accessibilityLabel("Back")

      Spacer(minLength: 0)

      if preparing {
        ProgressView()
          .tint(Theme.textMuted)
          .frame(width: 44, height: 44)
      } else if canAdd {
        Button { choosing = true } label: {
          Image(systemName: "plus")
            .font(.system(size: 17, weight: .semibold))
            .foregroundStyle(Theme.onLight)
            .frame(width: 44, height: 44)
            .background(Theme.text, in: Circle())
        }
        .buttonStyle(PressScaleStyle())
        .accessibilityLabel("Add an entry")
      }
    }
  }

  @ViewBuilder private var emptyState: some View {
    if model.guestbookLoaded {
      Text(model.hasGuestbook ? "Nobody has written yet. Be the first." : "Nothing was written.")
        .font(Fonts.body(14))
        .foregroundStyle(Theme.textMuted)
        .multilineTextAlignment(.center)
        .frame(maxWidth: .infinity)
        .padding(.top, 40)
    } else {
      ProgressView()
        .tint(Theme.textMuted)
        .frame(maxWidth: .infinity)
        .padding(.top, 40)
        .accessibilityLabel("Loading the guest book")
    }
  }

  private func label(for entry: GuestbookEntry) -> String {
    let kind = entry.hasPhoto ? "A polaroid" : "A note"
    if let note = entry.note, !note.isEmpty { return "\(kind) by \(entry.author): \(note)" }
    return "\(kind) by \(entry.author)"
  }

  /// The chooser's sheet is gone: now the picker or the composer may come up.
  private func runPending() {
    guard let kind = pending else { return }
    pending = nil
    error = nil
    switch kind {
    case .note:
      draft = GuestbookDraft(picture: nil, editing: nil)
    case .photo:
      showPicker = true
    }
  }

  /// The chosen photo, cut to the polaroid's square off the main thread, then
  /// on to the composer.
  private func prepare(_ item: PhotosPickerItem) {
    preparing = true
    error = nil
    Task {
      var prepared: PreparedPolaroid?
      if let data = try? await item.loadTransferable(type: Data.self) {
        prepared = await Task.detached { () -> PreparedPolaroid? in
          PolaroidPrep.prepare(data)
        }.value
      }
      picked = nil
      preparing = false
      if let prepared {
        draft = GuestbookDraft(picture: prepared, editing: nil)
      } else {
        error = "That photo couldn’t be read. Try another."
      }
    }
  }
}

/// "Add to the guest book": a photo from the phone or a note. A kind the
/// guest has used already is dimmed and says so.
private struct GuestbookAddSheet: View {
  let canNote: Bool
  let canPolaroid: Bool
  let pick: (GuestbookAddKind) -> Void

  var body: some View {
    VStack(alignment: .leading, spacing: 0) {
      Headline(plain: "Add to the ", emphasis: "guest book.", size: 30)
      VStack(spacing: GuestbookTokens.chooserGap) {
        row(
          icon: "photo", title: "Choose a photo",
          detail: canPolaroid ? "A picture from your phone, as a polaroid." : "Already added",
          enabled: canPolaroid
        ) { pick(.photo) }
        row(
          icon: "pencil", title: "Write a note",
          detail: canNote ? "Just a few words." : "Already added",
          enabled: canNote
        ) { pick(.note) }
      }
      .padding(.top, 20)
      Spacer(minLength: 0)
    }
    .padding(.horizontal, Theme.gutter)
    .padding(.top, 28)
    .padding(.bottom, 24)
    .frame(maxWidth: .infinity, alignment: .leading)
    .background(Theme.card.ignoresSafeArea())
    .presentationDetents([.medium])
    .presentationDragIndicator(.visible)
    .presentationBackground(Theme.card)
  }

  private func row(icon: String, title: String, detail: String, enabled: Bool,
                   action: @escaping () -> Void) -> some View {
    Button(action: action) {
      HStack(spacing: GuestbookTokens.chooserRowGap) {
        Image(systemName: icon)
          .font(.system(size: GuestbookTokens.chooserIcon, weight: .medium))
          .foregroundStyle(Theme.text)
          .frame(width: GuestbookTokens.chooserIconBox, height: GuestbookTokens.chooserIconBox)
          .background(GuestbookTokens.chooserIconBg, in: Circle())
          .accessibilityHidden(true)
        VStack(alignment: .leading, spacing: 2) {
          Text(title)
            .font(Fonts.medium(16))
            .foregroundStyle(Theme.text)
          Text(detail)
            .font(Fonts.body(13))
            .foregroundStyle(Theme.textMuted)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
      }
      .padding(GuestbookTokens.chooserPadding)
      .background(
        GuestbookTokens.teaserBg,
        in: RoundedRectangle(cornerRadius: GuestbookTokens.chooserRadius, style: .continuous)
      )
      .overlay(
        RoundedRectangle(cornerRadius: GuestbookTokens.chooserRadius, style: .continuous)
          .stroke(GuestbookTokens.teaserBorder, lineWidth: 1)
      )
      .contentShape(Rectangle())
    }
    .buttonStyle(PressScaleStyle(scale: 0.98))
    .opacity(enabled ? 1 : GuestbookTokens.chooserUsedOpacity)
    .disabled(!enabled)
    .accessibilityElement(children: .ignore)
    .accessibilityLabel("\(title). \(detail)")
    .accessibilityAddTraits(.isButton)
  }
}

// MARK: The composer

/// The print with the note typed under it, the 150-character counter, and
/// "Add". Also changes the words of an entry the guest wrote (`draft.editing`).
struct GuestbookComposer: View {
  let draft: GuestbookDraft
  @EnvironmentObject private var model: ClipModel
  @Environment(\.dismiss) private var dismiss
  @State private var note: String
  @State private var busy = false
  @State private var error: String?
  @FocusState private var focused: Bool

  init(draft: GuestbookDraft) {
    self.draft = draft
    _note = State(initialValue: draft.editing?.note ?? "")
  }

  private var trimmed: String { note.trimmingCharacters(in: .whitespacesAndNewlines) }
  /// A polaroid: a new one with its picture, or an entry that has one.
  private var hasPhoto: Bool {
    if let entry = draft.editing { return entry.hasPhoto }
    return draft.picture != nil
  }
  /// A polaroid may go without words; a note is its words.
  private var canSubmit: Bool {
    if busy || note.count > GuestbookTokens.noteMax { return false }
    return hasPhoto || !trimmed.isEmpty
  }
  private var author: String {
    if let entry = draft.editing { return entry.author }
    return model.memberName ?? "You"
  }
  private var buttonTitle: String {
    if draft.editing != nil { return busy ? "Saving…" : "Save" }
    return busy ? "Adding…" : "Add"
  }

  var body: some View {
    let printWidth = (UIScreen.main.bounds.width * GuestbookTokens.composeWidth).rounded()
    VStack(spacing: 0) {
      HStack {
        Button { dismiss() } label: {
          Image(systemName: "xmark")
            .font(.system(size: 15, weight: .semibold))
            .foregroundStyle(Theme.text)
            .frame(width: 44, height: 44)
            .background(Theme.field, in: Circle())
            .overlay(Circle().stroke(Theme.hairline, lineWidth: 1))
        }
        .buttonStyle(PressScaleStyle())
        .disabled(busy)
        .accessibilityLabel("Close")
        Spacer(minLength: 0)
        Text("\(note.count)/\(GuestbookTokens.noteMax)")
          .font(Fonts.medium(13))
          .monospacedDigit()
          .foregroundStyle(Theme.textMuted)
          .accessibilityLabel("\(note.count) of \(GuestbookTokens.noteMax) characters")
      }
      .padding(.top, 16)

      ScrollView {
        VStack(spacing: GuestbookTokens.composeGap) {
          headline
            .frame(maxWidth: .infinity, alignment: .leading)

          PolaroidView(
            note: note, author: author, hasPhoto: hasPhoto,
            photo: draft.editing?.photo, image: draft.picture?.image, width: printWidth
          )
          .rotationEffect(.degrees(GuestbookTokens.composeTilt))
          .padding(.vertical, 8)
          .accessibilityHidden(true)

          TextField("", text: $note, prompt: Text("Write something…").foregroundColor(Theme.textGhost), axis: .vertical)
            .lineLimit(2...5)
            .font(Fonts.body(17))
            .foregroundStyle(Theme.text)
            .tint(Theme.text)
            .focused($focused)
            .disabled(busy)
            .padding(GuestbookTokens.fieldPadding)
            .frame(minHeight: GuestbookTokens.fieldMinHeight, alignment: .topLeading)
            .background(
              Theme.field,
              in: RoundedRectangle(cornerRadius: GuestbookTokens.fieldRadius, style: .continuous)
            )
            .onChange(of: note) { _, value in
              if value.count > GuestbookTokens.noteMax {
                note = String(value.prefix(GuestbookTokens.noteMax))
              }
            }
            .accessibilityLabel("A few words")

          if let error {
            Text(error)
              .font(Fonts.body(14))
              .foregroundStyle(Theme.textMuted)
              .fixedSize(horizontal: false, vertical: true)
              .frame(maxWidth: .infinity, alignment: .leading)
          }
        }
        .padding(.top, GuestbookTokens.headerGap)
        .padding(.bottom, 16)
      }
      .scrollIndicators(.hidden)
      .scrollDismissesKeyboard(.interactively)

      Button(buttonTitle, action: submit)
        .buttonStyle(PillButtonStyle())
        .disabled(!canSubmit)
        .padding(.top, 8)
        .padding(.bottom, 12)
    }
    .padding(.horizontal, Theme.gutter)
    .background(Theme.bg.ignoresSafeArea())
    .onAppear { focused = true }
  }

  @ViewBuilder private var headline: some View {
    if draft.editing != nil {
      Headline(plain: "Change your ", emphasis: "words.", size: 30)
    } else if hasPhoto {
      Headline(plain: "Your ", emphasis: "polaroid.", size: 30)
    } else {
      Headline(plain: "Your ", emphasis: "note.", size: 30)
    }
  }

  private func submit() {
    guard canSubmit else { return }
    busy = true
    error = nil
    let text = note
    Task {
      defer { busy = false }
      do {
        if let entry = draft.editing {
          try await model.editGuestbookEntry(id: entry.id, note: text)
        } else {
          let side = draft.picture?.side ?? 0
          try await model.addGuestbookEntry(note: text, jpeg: draft.picture?.jpeg, width: side, height: side)
        }
        dismiss()
      } catch {
        self.error = messageFor(error)
      }
    }
  }
}

// MARK: An entry opened large

/// One print large on a dark page, paging sideways through the book like
/// Your photos' viewer. Its author can change the words and delete it; the
/// host can delete any.
struct GuestbookViewer: View {
  @EnvironmentObject private var model: ClipModel
  @Environment(\.dismiss) private var dismiss
  @State private var current: String
  @State private var editing: GuestbookDraft?
  @State private var confirmDelete = false
  @State private var busy = false
  @State private var error: String?

  init(start: String) {
    _current = State(initialValue: start)
  }

  private var entries: [GuestbookEntry] { model.guestbook }
  private var index: Int { entries.firstIndex { $0.id == current } ?? 0 }
  private var entry: GuestbookEntry? { entries.first { $0.id == current } }

  var body: some View {
    let printWidth = max(120, UIScreen.main.bounds.width - GuestbookTokens.detailInset * 2)
    ZStack {
      GuestbookTokens.detailBackdrop.ignoresSafeArea()

      TabView(selection: $current) {
        ForEach(entries) { item in
          PolaroidView(
            note: item.note, author: item.author, hasPhoto: item.hasPhoto,
            photo: item.photo, width: printWidth
          )
          .frame(maxWidth: .infinity, maxHeight: .infinity)
          .accessibilityElement(children: .ignore)
          .accessibilityLabel(label(for: item))
          .tag(item.id)
        }
      }
      .tabViewStyle(.page(indexDisplayMode: .never))

      VStack(spacing: 0) {
        topBar
        Spacer(minLength: 0)
        if let error {
          Text(error)
            .font(Fonts.body(14))
            .foregroundStyle(Theme.textMuted)
            .multilineTextAlignment(.center)
            .padding(.horizontal, Theme.gutter)
            .padding(.bottom, 12)
        }
        if let entry { actions(entry) }
      }
    }
    .onChange(of: model.guestbook) { _, list in
      // The entry shown was deleted (here or by someone else): show a
      // neighbour, or leave when the book is empty.
      if list.isEmpty {
        dismiss()
      } else if !list.contains(where: { $0.id == current }) {
        current = list[0].id
      }
    }
    .alert("Delete this entry?", isPresented: $confirmDelete) {
      Button("Delete", role: .destructive) { delete() }
      Button("Cancel", role: .cancel) {}
    } message: {
      Text("It is removed from the guest book for everyone.")
    }
    .fullScreenCover(item: $editing) { item in
      GuestbookComposer(draft: item).environmentObject(model)
    }
  }

  private var topBar: some View {
    HStack {
      Button { dismiss() } label: {
        Image(systemName: "xmark")
          .font(.system(size: 15, weight: .semibold))
          .foregroundStyle(Theme.text)
          .frame(width: 44, height: 44)
          .background(Theme.field, in: Circle())
          .overlay(Circle().stroke(Theme.hairline, lineWidth: 1))
      }
      .buttonStyle(PressScaleStyle())
      .accessibilityLabel("Close")

      Spacer(minLength: 0)
      Text("\(index + 1) / \(max(1, entries.count))")
        .font(Fonts.medium(14))
        .monospacedDigit()
        .foregroundStyle(Theme.text)
        .accessibilityLabel("Entry \(index + 1) of \(max(1, entries.count))")
      Spacer(minLength: 0)
      // Balances the close button so the counter stays centred.
      Color.clear.frame(width: 44, height: 44)
    }
    .padding(.horizontal, GuestbookTokens.chromeInset)
    .padding(.top, GuestbookTokens.chromeInset)
  }

  @ViewBuilder private func actions(_ entry: GuestbookEntry) -> some View {
    let canDelete = entry.mine || model.isHost
    if canDelete {
      HStack(spacing: GuestbookTokens.detailActionGap) {
        if entry.mine, model.hasGuestbook {
          actionButton("pencil", label: "Edit this entry") {
            error = nil
            editing = GuestbookDraft(picture: nil, editing: entry)
          }
        }
        if canDelete {
          actionButton("trash", label: "Delete this entry") {
            error = nil
            confirmDelete = true
          }
        }
      }
      .disabled(busy)
      .opacity(busy ? 0.5 : 1)
      .padding(.bottom, GuestbookTokens.detailActionsBottom)
    }
  }

  private func actionButton(_ symbol: String, label: String, action: @escaping () -> Void) -> some View {
    Button(action: action) {
      Image(systemName: symbol)
        .font(.system(size: 17, weight: .medium))
        .foregroundStyle(Theme.text)
        .frame(width: GuestbookTokens.detailButton, height: GuestbookTokens.detailButton)
        .background(Theme.surfaceSubtle, in: Circle())
        .overlay(Circle().stroke(Theme.hairline, lineWidth: 1))
    }
    .buttonStyle(PressScaleStyle(scale: 0.9))
    .accessibilityLabel(label)
  }

  private func label(for entry: GuestbookEntry) -> String {
    let kind = entry.hasPhoto ? "A polaroid" : "A note"
    if let note = entry.note, !note.isEmpty { return "\(kind) by \(entry.author): \(note)" }
    return "\(kind) by \(entry.author)"
  }

  private func delete() {
    guard let entry, !busy else { return }
    busy = true
    Task {
      defer { busy = false }
      do {
        // The list changing moves this viewer on (`onChange` above).
        try await model.deleteGuestbookEntry(entry)
      } catch {
        self.error = "Couldn’t delete the entry."
      }
    }
  }
}
