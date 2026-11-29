import AVFoundation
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

  A polaroid is a selfie from the square camera (`PolaroidCameraScreen`,
  2026-11-29, the user) or a photo from the phone (`PhotosPicker`, which needs
  no permission). An empty book shows the app's wall of sample prints.

  Different from the app, on purpose: no reporting (the clip's album has none
  either).

  Like the app since 2026-11-29: the handwriting is Caveat (bundled in
  `Fonts/`), the print comes out of a slot in the composer and develops out
  of grey, and an opened entry pages sideways, drags down to close and goes
  back with a swipe in from the left edge.
*/

// MARK: The row that advertises the book

/// "Guest book" under the gallery's and the album's header: a book on a small
/// sheet of the polaroids' paper, how many entries there are, and the way in.
/// The owner draws it only when the moment has a guest book
/// (`ClipModel.hasGuestbook`).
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
    .buttonStyle(PressScaleStyle(scale: PressTokens.card))
    .accessibilityElement(children: .ignore)
    .accessibilityLabel("Guest book. \(line)")
    .accessibilityAddTraits(.isButton)
  }
}

// MARK: The print

/// One entry as instant film (`components/ui/polaroid.tsx`): warm paper with
/// a fine edge, the picture seated in it, and a wide bottom edge written on
/// by hand (Caveat) — the note and "— Name". A note without a picture is the
/// same print with larger words where the picture would be. Everything is
/// sized from `width`, so the grid's small prints and the large one are the
/// same drawing.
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
  /// The picture still developing: 1 = milky grey, 0 = there. The composer
  /// drives it; everywhere else it is 0.
  var fog: Double = 0
  /// The note is still a placeholder: written fainter.
  var faint = false
  /// Written on in place (the composer; the app's `writable`, 2026-11-29):
  /// the bottom edge is a text field in the same hand.
  var writing: Binding<String>?
  var focus: FocusState<Bool>.Binding?

  var body: some View {
    let border = (width * GuestbookTokens.frame).rounded()
    let inner = max(1, width - border * 2)
    let radius = max(GuestbookTokens.radiusMin, width * GuestbookTokens.radius)
    let footHeight = (width * GuestbookTokens.foot).rounded()

    VStack(spacing: 0) {
      if hasPhoto {
        picture(inner)
        words(size: width * GuestbookTokens.noteSize, lines: noteLines)
          .padding(.vertical, border / 2)
          .frame(width: inner)
          .frame(minHeight: footHeight)
      } else {
        // The same height as a print with a picture, so the grid stays even.
        words(size: width * GuestbookTokens.textOnlyNoteSize, lines: noteLines.map { $0 + 4 })
          .padding(.vertical, border)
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
        .strokeBorder(GuestbookTokens.paperEdge, lineWidth: 1)
    )
    .shadow(color: GuestbookTokens.shadow, radius: GuestbookTokens.shadowRadius, x: 0, y: GuestbookTokens.shadowY)
    // A print's text is part of the drawing: it does not grow with the system's text size.
    .dynamicTypeSize(.large)
  }

  /// Seated in the paper: a fine dark line around the picture.
  private func picture(_ inner: CGFloat) -> some View {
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
      GuestbookTokens.fog
        .opacity(fog)
        .allowsHitTesting(false)
    }
    .frame(width: inner, height: inner)
    .clipShape(RoundedRectangle(cornerRadius: GuestbookTokens.photoRadius, style: .continuous))
    .overlay(
      RoundedRectangle(cornerRadius: GuestbookTokens.photoRadius, style: .continuous)
        .strokeBorder(GuestbookTokens.photoEdge, lineWidth: 1)
    )
    .accessibilityHidden(true)
  }

  /// The note, centred, and the signature under it.
  private func words(size: CGFloat, lines: Int?) -> some View {
    let text = (note ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
    let authorSize = max(GuestbookTokens.authorMin, width * GuestbookTokens.authorSize)
    return VStack(spacing: 0) {
      if let writing {
        handField(writing, size: size)
      } else if !text.isEmpty {
        Text(text)
          .font(Fonts.hand(size))
          .foregroundStyle(faint ? GuestbookTokens.inkSoft : GuestbookTokens.ink)
          .multilineTextAlignment(.center)
          .lineLimit(lines)
          .minimumScaleFactor(0.75)
          .fixedSize(horizontal: false, vertical: true)
          // Room for the strokes that swing past their letter's box.
          .padding(.horizontal, size * GuestbookTokens.inkOverhang)
      }
      Text("— \(author)")
        .font(Fonts.handSoft(authorSize))
        .foregroundStyle(GuestbookTokens.inkSoft)
        .lineLimit(1)
        .padding(.horizontal, authorSize * GuestbookTokens.inkOverhang)
    }
  }

  /// The note typed straight onto the paper: no box, the ink's colour.
  @ViewBuilder private func handField(_ text: Binding<String>, size: CGFloat) -> some View {
    let field = TextField(
      "", text: text,
      prompt: Text("Tap to write…").foregroundColor(GuestbookTokens.inkSoft),
      axis: .vertical
    )
    .font(Fonts.hand(size))
    .foregroundStyle(GuestbookTokens.ink)
    .tint(GuestbookTokens.ink)
    .multilineTextAlignment(.center)
    .lineLimit(1...6)
    .padding(.horizontal, size * GuestbookTokens.inkOverhang)
    .accessibilityLabel("A few words")
    if let focus {
      field.focused(focus)
    } else {
      field
    }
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
  case note, photo, camera
}

/// The guest book (`(library)/guestbook/[id].tsx`): the prints two to a row,
/// slightly askew, newest first. A tap opens one large; the plus adds a note
/// or a photo from the phone. Re-read on appear and every 20 s — the clip has
/// no realtime.
///
/// A full-screen cover that behaves like a pushed screen: the back button, or
/// a swipe in from the left edge (`EdgeSwipeBack`), with what is under it
/// showing behind the sliding page.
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
  /// The polaroid camera is up.
  @State private var shooting = false
  /// What it took; on to the composer once its cover is gone.
  @State private var taken: PreparedPolaroid?
  /// The entry the viewer was opened on; nil: closed. The viewer pages by
  /// itself from there.
  @State private var open: String?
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
    ZStack {
      page
      // An entry, large: over the page and its top bar, in the same
      // coordinate space — it fades in and out by itself.
      if let start = open {
        GuestbookViewer(start: start, onClose: { open = nil }, onEdit: edit)
          .zIndex(1)
      }
    }
    .background(Theme.bg.ignoresSafeArea())
    // While an entry is open, the edge belongs to the viewer's own swipe.
    .modifier(EdgeSwipeBack(slideOut: true, enabled: open == nil) { dismiss() })
    .presentationBackground(.clear)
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
    .fullScreenCover(isPresented: $shooting, onDismiss: afterCamera) {
      PolaroidCameraScreen(look: event.look) { prepared in
        taken = prepared
        shooting = false
      }
    }
    .fullScreenCover(item: $draft) { item in
      GuestbookComposer(draft: item).environmentObject(model)
    }
  }

  /// The camera's cover is gone: the composer may come up with its picture.
  private func afterCamera() {
    guard let picture = taken else { return }
    taken = nil
    draft = GuestbookDraft(picture: picture, editing: nil)
  }

  private var page: some View {
    VStack(alignment: .leading, spacing: 0) {
      topBar
        .padding(.horizontal, Theme.gutter)
        .padding(.top, windowTopInset() + GuestbookTokens.barTop)

      ScrollView {
        VStack(alignment: .leading, spacing: 0) {
          Headline(plain: "The ", emphasis: "guest book.", size: 32)
            .padding(.top, GuestbookTokens.headerGap)
          Text(error ?? lede)
            .font(Fonts.body(14))
            .foregroundStyle(Theme.textDim)
            .fixedSize(horizontal: false, vertical: true)
            .padding(.top, GuestbookTokens.introGap)
            .padding(.bottom, GuestbookTokens.introBottom)

          if model.guestbook.isEmpty {
            emptyState
          } else {
            prints
          }
        }
        .padding(.horizontal, Theme.gutter)
        .frame(maxWidth: .infinity, alignment: .leading)
      }
      .scrollIndicators(.hidden)
    }
    .ignoresSafeArea(.container, edges: .top)
  }

  private var prints: some View {
    let entries = model.guestbook
    let printWidth = max(
      80,
      ((UIScreen.main.bounds.width - Theme.gutter * 2 - GuestbookTokens.gridGap) / 2).rounded(.down)
    )
    return LazyVGrid(columns: columns, spacing: GuestbookTokens.gridGap) {
      ForEach(Array(entries.enumerated()), id: \.element.id) { index, entry in
        Button { open = entry.id } label: {
          PolaroidView(
            note: entry.note, author: entry.author, hasPhoto: entry.hasPhoto,
            photo: entry.photo, width: printWidth, noteLines: GuestbookTokens.gridNoteLines
          )
          .rotationEffect(.degrees(GuestbookTokens.tilt[index % GuestbookTokens.tilt.count]))
        }
        .buttonStyle(PressScaleStyle(scale: PressTokens.pill))
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(label(for: entry))
        .accessibilityHint("Opens the entry")
      }
    }
    .padding(.bottom, GuestbookTokens.gridBottom)
  }

  private var topBar: some View {
    HStack {
      CircleIconButton(icon: "chevron.left", label: "Back") { dismiss() }

      Spacer(minLength: 0)

      if preparing {
        ProgressView()
          .tint(Theme.textMuted)
          .frame(width: ButtonTokens.circleSize, height: ButtonTokens.circleSize)
      } else if canAdd {
        CircleIconButton(icon: "plus", label: "Add an entry") { choosing = true }
      }
    }
  }

  @ViewBuilder private var emptyState: some View {
    if model.guestbookLoaded {
      VStack(alignment: .leading, spacing: GuestbookTokens.wallGap) {
        // What the book becomes: sample prints on a white wall.
        if model.hasGuestbook {
          GuestbookWall(width: UIScreen.main.bounds.width - Theme.gutter * 2)
        }
        Text(model.hasGuestbook ? "Nobody has written yet. Be the first." : "Nothing was written.")
          .font(Fonts.body(14))
          .foregroundStyle(Theme.textDim)
        if canAdd {
          Button { choosing = true } label: {
            Label("Add an entry", systemImage: "plus")
          }
          .buttonStyle(PillButtonStyle())
        }
      }
      .frame(maxWidth: .infinity, alignment: .leading)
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

  /// The author changes their words: the viewer goes, the composer comes.
  private func edit(_ entry: GuestbookEntry) {
    open = nil
    error = nil
    draft = GuestbookDraft(picture: nil, editing: entry)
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
    case .camera:
      shooting = true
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

/// "Add to the guest book" (`guestbook-add-sheet.tsx`): a photo from the
/// phone or a note, as rows on the app's sheet. A kind the guest has used
/// already is dimmed and says so. The system's sheet: swipe down dismisses.
private struct GuestbookAddSheet: View {
  let canNote: Bool
  let canPolaroid: Bool
  let pick: (GuestbookAddKind) -> Void
  @State private var height: CGFloat = 380

  var body: some View {
    VStack(alignment: .leading, spacing: 0) {
      Headline(plain: "Add to the ", emphasis: "guest book.", size: SheetTokens.headline)
      VStack(spacing: GuestbookTokens.chooserGap) {
        row(
          icon: "camera", title: "Take a polaroid",
          detail: canPolaroid ? "A selfie in a square, in this moment’s look." : "Already added",
          enabled: canPolaroid
        ) { pick(.camera) }
        row(
          icon: "photo", title: "Choose a photo",
          detail: canPolaroid ? "A picture from your phone." : "Already added",
          enabled: canPolaroid
        ) { pick(.photo) }
        row(
          icon: "pencil", title: "Write a note",
          detail: canNote ? "Just a few words." : "Already added",
          enabled: canNote
        ) { pick(.note) }
      }
      .padding(.top, 20)
    }
    .padding(.horizontal, Theme.gutter)
    .padding(.top, 28)
    .padding(.bottom, 24)
    .frame(maxWidth: .infinity, alignment: .leading)
    .fixedSize(horizontal: false, vertical: true)
    // As tall as its rows, like the mission sheets.
    .onGeometryChange(for: CGFloat.self) { $0.size.height } action: { height = $0 }
    .frame(maxHeight: .infinity, alignment: .top)
    .background(Theme.card.ignoresSafeArea())
    .presentationDetents([.height(height)])
    .sheetSurface()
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
        VStack(alignment: .leading, spacing: GuestbookTokens.chooserCopyGap) {
          Text(title)
            .font(Fonts.body(14))
            .foregroundStyle(Theme.text)
            .lineLimit(1)
          Text(detail)
            .font(Fonts.body(12))
            .foregroundStyle(Theme.textMuted)
            .lineLimit(2)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        Image(systemName: enabled ? "chevron.right" : "checkmark")
          .font(.system(size: GuestbookTokens.chooserChevron, weight: .medium))
          .foregroundStyle(Theme.textMuted)
          .accessibilityHidden(true)
      }
      .padding(GuestbookTokens.chooserPadding)
      .background(
        GuestbookTokens.teaserBg,
        in: RoundedRectangle(cornerRadius: GuestbookTokens.chooserRadius, style: .continuous)
      )
      .overlay(
        RoundedRectangle(cornerRadius: GuestbookTokens.chooserRadius, style: .continuous)
          .strokeBorder(GuestbookTokens.teaserBorder, lineWidth: 1)
      )
      .contentShape(Rectangle())
    }
    .buttonStyle(PressScaleStyle(scale: PressTokens.card))
    .opacity(enabled ? 1 : GuestbookTokens.chooserUsedOpacity)
    .disabled(!enabled)
    .accessibilityElement(children: .ignore)
    .accessibilityLabel("\(title). \(detail)")
    .accessibilityAddTraits(.isButton)
  }
}

// MARK: An empty book's wall

/// An empty guest book's picture (`components/ui/guestbook-wall.tsx`): a lit
/// white wall with four sample prints taped to it, slightly askew, so the
/// screen shows what the book becomes before anyone has written. A drawing:
/// nothing on it is pressable, VoiceOver gets the text and the button under it.
struct GuestbookWall: View {
  let width: CGFloat

  /// `constants/sample-guestbook.ts`: two of the sample wedding's pictures
  /// (`Samples/guestbook-N.jpg`) and two notes.
  private static let entries: [(picture: String?, note: String, by: String)] = [
    ("guestbook-1", "Best night ever.", "Anna"),
    (nil, "So happy for you two!", "Marco"),
    ("guestbook-2", "To many more.", "Lea"),
    (nil, "What a party.", "Jonas"),
  ]

  var body: some View {
    let height = (width * GuestbookTokens.wallAspect).rounded()
    ZStack(alignment: .topLeading) {
      // Light from above, falling off towards the floor …
      LinearGradient(gradient: GuestbookTokens.wallLight, startPoint: .top, endPoint: .bottom)
      // … and a little darker towards the sides.
      LinearGradient(colors: GuestbookTokens.wallCorner, startPoint: .leading, endPoint: .trailing)

      ForEach(Array(Self.entries.enumerated()), id: \.offset) { index, entry in
        let spot = GuestbookTokens.wallSpots[index % GuestbookTokens.wallSpots.count]
        let printWidth = (width * spot.width).rounded()
        PolaroidView(
          note: entry.note, author: entry.by, hasPhoto: entry.picture != nil,
          image: entry.picture.flatMap(Self.picture), width: printWidth, noteLines: 3
        )
        .rotationEffect(.degrees(spot.tilt))
        // The tape that holds it.
        .overlay(alignment: .top) {
          RoundedRectangle(cornerRadius: 1)
            .fill(GuestbookTokens.tapeColor)
            .frame(width: printWidth * GuestbookTokens.tapeWidth,
                   height: printWidth * GuestbookTokens.tapeHeight)
            .rotationEffect(.degrees(spot.tilt + spot.tape))
            .offset(y: -printWidth * GuestbookTokens.tapeHeight * GuestbookTokens.tapeOver)
        }
        .offset(x: width * spot.x, y: height * spot.y)
      }
    }
    .frame(width: width, height: height, alignment: .topLeading)
    .clipShape(RoundedRectangle(cornerRadius: GuestbookTokens.wallRadius, style: .continuous))
    .allowsHitTesting(false)
    .accessibilityHidden(true)
  }

  /// A bundled sample picture, decoded once.
  @MainActor private static var cache: [String: UIImage] = [:]

  @MainActor private static func picture(_ name: String) -> UIImage? {
    if let hit = cache[name] { return hit }
    let url = Bundle.main.url(forResource: name, withExtension: "jpg")
      ?? Bundle.main.url(forResource: name, withExtension: "jpg", subdirectory: "Samples")
    guard let url, let image = UIImage(contentsOfFile: url.path) else { return nil }
    cache[name] = image
    return image
  }
}

// MARK: The polaroid camera

/// The guest book's camera (the app's `(capture)/polaroid.tsx`): a square
/// viewfinder in the moment's look that opens on the front camera, for a
/// polaroid of yourself. One shot — no roll, no queue, no flash, no zoom
/// stops — then `onTaken` with the square, and the owner opens the composer,
/// where it develops out of grey. Nothing here touches the roll.
///
/// Its own `CameraController`: the roll's camera is not running here (the
/// guest book is reached from the gallery and the album, never over the
/// camera).
struct PolaroidCameraScreen: View {
  let look: FilmLook
  let onTaken: (PreparedPolaroid) -> Void
  @Environment(\.dismiss) private var dismiss
  @Environment(\.scenePhase) private var scenePhase
  @Environment(\.accessibilityReduceMotion) private var reduceMotion
  @StateObject private var camera = CameraController(startPosition: .front)
  @State private var busy = false
  @State private var missed = false
  @State private var blackout = false

  var body: some View {
    let side = UIScreen.main.bounds.width - Theme.gutter * 2
    VStack(spacing: 0) {
      HStack {
        Spacer(minLength: 0)
        CircleIconButton(icon: "xmark", label: "Close") { dismiss() }
          .disabled(busy)
      }
      .padding(.top, windowTopInset() + GuestbookTokens.barTop)

      Spacer(minLength: GuestbookTokens.headerGap)

      frame(side: side)

      Text(missed ? "That one didn’t work. Try again." : "One polaroid for the guest book. It doesn’t use your roll.")
        .font(Fonts.body(13))
        .foregroundStyle(Theme.textMuted)
        .multilineTextAlignment(.center)
        .frame(maxWidth: .infinity)
        .padding(.top, GuestbookTokens.cameraNoteTop)

      Spacer(minLength: GuestbookTokens.headerGap)

      // The shutter centred on its own; the flip sits over it on the right.
      ZStack {
        Shutter(enabled: camera.ready && !busy, action: shoot)
        HStack {
          Spacer(minLength: 0)
          CircleIconButton(icon: "arrow.triangle.2.circlepath", label: "Switch camera") { camera.flip() }
            .disabled(busy)
            .frame(width: GuestbookTokens.cameraSide)
        }
      }
      .padding(.bottom, GuestbookTokens.cameraControlsBottom)
    }
    .padding(.horizontal, Theme.gutter)
    .ignoresSafeArea(.container, edges: .top)
    .background(Theme.bg.ignoresSafeArea())
    .onAppear {
      camera.viewfinder.setLook(look)
      camera.start()
    }
    .onDisappear { camera.stop() }
    .onChange(of: scenePhase) { _, phase in
      if phase == .active { camera.start() } else if phase == .background { camera.stop() }
    }
  }

  private func frame(side: CGFloat) -> some View {
    ZStack {
      GuestbookTokens.cameraFrameBg
      if camera.permission == .denied {
        VStack(spacing: 14) {
          Text("LEFT needs the camera for your polaroid.")
            .font(Fonts.body(15))
            .foregroundStyle(Theme.text)
            .multilineTextAlignment(.center)
          Button("Open Settings") {
            if let url = URL(string: UIApplication.openSettingsURLString) { UIApplication.shared.open(url) }
          }
          .buttonStyle(PillButtonStyle())
          .frame(width: 200)
        }
        .padding(24)
      } else {
        ViewfinderRepresentable(camera: camera)
      }
      Color.black
        .opacity(blackout ? (reduceMotion ? 0.55 : 1) : 0)
        .allowsHitTesting(false)
      if busy {
        ProgressView()
          .tint(Theme.text)
          .accessibilityLabel("Developing your polaroid")
      }
    }
    .frame(width: side, height: side)
    .clipShape(RoundedRectangle(cornerRadius: GuestbookTokens.cameraRadius, style: .continuous))
  }

  /// Shutter, haptic and blackout on the same frame; then the look is baked
  /// in (`Developer`, cut square) and the square goes to the composer.
  private func shoot() {
    guard camera.ready, !busy else { return }
    busy = true
    missed = false
    UIImpactFeedbackGenerator(style: .medium).impactOccurred()
    blackout = true
    withAnimation(.easeOut(duration: 0.24).delay(0.07)) { blackout = false }
    camera.capture(flash: false) { result in
      developed(result)
    }
  }

  /// On the main queue, from the capture.
  private func developed(_ result: Result<Data, Error>) {
    guard case let .success(data) = result else {
      busy = false
      missed = true
      return
    }
    let look = self.look
    let onTaken = self.onTaken
    let busyState = $busy
    let missedState = $missed
    Task { @MainActor in
      let prepared = await Self.develop(data, look: look)
      busyState.wrappedValue = false
      if let prepared {
        onTaken(prepared)
      } else {
        missedState.wrappedValue = true
      }
    }
  }

  /// The capture in the moment's look, cut to the polaroid's square.
  private static func develop(_ data: Data, look: FilmLook) async -> PreparedPolaroid? {
    guard let developed = try? await Developer.shared.develop(data, look: look, cropAspect: 1) else {
      return nil
    }
    let original = developed.original
    return await Task.detached { PolaroidPrep.prepare(original) }.value
  }
}

// MARK: The composer

/// The app's `guestbook/compose.tsx`: the print comes out of a slot on a
/// spring, lands askew, and its picture develops out of grey while the note
/// is written onto it; "Add" is a glass capsule in the header (at the bottom
/// it sat on the keyboard). Also changes the words of an entry the guest
/// wrote (`draft.editing`). Under Reduce Motion the print fades in where it
/// lies, developed.
///
/// A full-screen cover that goes back like a pushed screen: ✕, or a swipe in
/// from the left edge.
struct GuestbookComposer: View {
  let draft: GuestbookDraft
  @EnvironmentObject private var model: ClipModel
  @Environment(\.dismiss) private var dismiss
  @Environment(\.accessibilityReduceMotion) private var reduceMotion
  @State private var note: String
  @State private var busy = false
  @State private var error: String?
  /// The print is out of the slot.
  @State private var out = false
  /// 1: the picture is still grey; 0: developed.
  @State private var fog: Double
  @FocusState private var focused: Bool

  init(draft: GuestbookDraft) {
    self.draft = draft
    _note = State(initialValue: draft.editing?.note ?? "")
    // An entry being edited is developed already; it only comes out again.
    let develops = draft.editing == nil && draft.picture != nil
    _fog = State(initialValue: develops ? 1 : 0)
  }

  private var trimmed: String { note.trimmingCharacters(in: .whitespacesAndNewlines) }
  /// A polaroid: a new one with its picture, or an entry that has one.
  private var hasPhoto: Bool {
    if let entry = draft.editing { return entry.hasPhoto }
    return draft.picture != nil
  }
  /// A polaroid may go without words; a note is its words. Editing: only
  /// when something changed.
  private var canSubmit: Bool {
    if busy || note.count > GuestbookTokens.noteMax { return false }
    if let entry = draft.editing {
      let before = (entry.note ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
      if trimmed == before { return false }
    }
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
      // From the window, not the safe area: see `windowTopInset()`.
      header
        .padding(.top, windowTopInset() + GuestbookTokens.barTop)

      ScrollView {
        VStack(alignment: .leading, spacing: 0) {
          headline
          printer(width: printWidth)
            .padding(.vertical, GuestbookTokens.composeGap)
          counter
          if let error {
            Text(error)
              .font(Fonts.body(14))
              .foregroundStyle(Theme.textMuted)
              .fixedSize(horizontal: false, vertical: true)
              .padding(.top, 12)
          }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(.top, GuestbookTokens.headerGap)
        .padding(.bottom, 16)
      }
      .scrollIndicators(.hidden)
      .scrollDismissesKeyboard(.interactively)
    }
    .padding(.horizontal, Theme.gutter)
    .ignoresSafeArea(.container, edges: .top)
    .background(Theme.bg.ignoresSafeArea())
    .modifier(EdgeSwipeBack(slideOut: true, enabled: !busy) { dismiss() })
    .presentationBackground(.clear)
    .onAppear(perform: arrive)
    .onChange(of: note) { _, value in
      if value.count > GuestbookTokens.noteMax {
        note = String(value.prefix(GuestbookTokens.noteMax))
      }
    }
  }

  private var header: some View {
    HStack {
      CircleIconButton(icon: "xmark", label: "Close") { dismiss() }
        .disabled(busy)
      Spacer(minLength: 0)
      // In the header: at the bottom it sat on the keyboard, over what was being written.
      GlassButton(
        icon: "checkmark",
        title: buttonTitle,
        label: draft.editing != nil ? "Save" : "Add to the guest book",
        action: submit
      )
      .disabled(!canSubmit)
    }
  }

  @ViewBuilder private var headline: some View {
    if draft.editing != nil {
      Headline(plain: "Change your ", emphasis: "words.", size: 32)
    } else if hasPhoto {
      Headline(plain: "Your ", emphasis: "polaroid.", size: 32)
    } else {
      Headline(plain: "Your ", emphasis: "note.", size: 32)
    }
  }

  private var counter: some View {
    Text("\(note.count)/\(GuestbookTokens.noteMax)")
      .font(Fonts.body(12))
      .monospacedDigit()
      .foregroundStyle(Theme.textMuted)
      .frame(maxWidth: .infinity, alignment: .center)
      .padding(.top, GuestbookTokens.countTop)
      .accessibilityLabel("\(note.count) of \(GuestbookTokens.noteMax) characters")
  }

  /// The slot, and the window the print slides into view through. The window
  /// is padded at the sides and below so the print's shadow is not cut.
  private func printer(width: CGFloat) -> some View {
    let travel = (width * GuestbookTokens.printAspect).rounded() + GuestbookTokens.slotHeight
    let lands = out || reduceMotion
    let visible = out || !reduceMotion
    return VStack(spacing: 0) {
      Capsule()
        .fill(GuestbookTokens.slotColor)
        .overlay(Capsule().strokeBorder(GuestbookTokens.slotBorder, lineWidth: 1))
        .frame(width: width + 2 * GuestbookTokens.slotOverhang, height: GuestbookTokens.slotHeight)
        .zIndex(1)

      PolaroidView(
        note: nil,
        author: author, hasPhoto: hasPhoto,
        photo: draft.editing?.photo, image: draft.picture?.image, width: width,
        fog: fog, writing: $note, focus: $focused
      )
      .disabled(busy)
      // A tap anywhere on the print puts the cursor on its bottom edge.
      .contentShape(Rectangle())
      .onTapGesture { focused = true }
      .rotationEffect(.degrees(lands ? GuestbookTokens.composeTilt : 0))
      .offset(y: lands ? GuestbookTokens.drop : -travel)
      .opacity(visible ? 1 : 0)
      .padding(.horizontal, GuestbookTokens.windowPad)
      .padding(.top, GuestbookTokens.slotHeight / 2)
      .padding(.bottom, GuestbookTokens.windowPad + GuestbookTokens.drop)
      .frame(minHeight: width)
      .clipped()
      .padding(.top, -GuestbookTokens.slotHeight / 2)
    }
    .frame(maxWidth: .infinity)
    // Not hidden: the note is typed on the print.
  }

  /// The print comes out; a new polaroid's picture then clears.
  private func arrive() {
    // A new polaroid is watched first; a note and an edit are for writing.
    if !hasPhoto || draft.editing != nil { focused = true }
    if reduceMotion {
      fog = 0
      withAnimation(.easeOut(duration: GuestbookTokens.composeFade)) { out = true }
      return
    }
    withAnimation(GuestbookTokens.eject) { out = true }
    if fog > 0 {
      let wait = GuestbookTokens.ejectSeconds + GuestbookTokens.developDelay
      withAnimation(.easeOut(duration: GuestbookTokens.developSeconds).delay(wait)) { fog = 0 }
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

/// The app's `guestbook-viewer.tsx`: one print large over the book, which
/// shows through a dark scrim.
///
/// - Sideways pages through every entry, in the book's order (a paging
///   `TabView`, the system's own scrolling).
/// - A drag down takes the print with the finger, 1:1, shrinking a little
///   while the book fades back in; let go past a distance or with a flick
///   and it leaves downwards, otherwise it settles back on a spring. The drag
///   decides once, on its first movement past the slop, whether it is "down"
///   — a drag that starts sideways belongs to the pages for good.
/// - A swipe in from the left edge slides the viewer away (`EdgeSwipeBack`).
/// - A tap beside the print closes too.
///
/// At the top: ✕ left, "2 / 7", the bin right in red (the author or the
/// host) — as on a photo (2026-11-29, the app's order). Under the print: the
/// pencil, on one's own entry. An overlay inside `GuestbookScreen`, not a cover, so the
/// book is really behind it; it fades itself in and out.
struct GuestbookViewer: View {
  let onClose: () -> Void
  let onEdit: (GuestbookEntry) -> Void
  @EnvironmentObject private var model: ClipModel
  @Environment(\.accessibilityReduceMotion) private var reduceMotion
  @State private var current: String
  @State private var shown = false
  /// How far the print has been dragged down.
  @State private var pull: CGFloat = 0
  /// This drag has been judged: down, or not.
  @State private var decided = false
  @State private var pulling = false
  /// How much further the release would carry the print.
  @State private var flick: CGFloat = 0
  @State private var leaving = false
  /// True while a finger drags; back to false on release *and* on a cancelled
  /// gesture, which `onEnded` would miss.
  @GestureState private var touching = false
  @State private var confirmDelete = false
  @State private var busy = false
  @State private var error: String?

  init(start: String, onClose: @escaping () -> Void, onEdit: @escaping (GuestbookEntry) -> Void) {
    self.onClose = onClose
    self.onEdit = onEdit
    _current = State(initialValue: start)
  }

  private var entries: [GuestbookEntry] { model.guestbook }
  private var index: Int { entries.firstIndex { $0.id == current } ?? 0 }
  private var entry: GuestbookEntry? { entries.first { $0.id == current } }

  var body: some View {
    GeometryReader { geo in
      let height = max(1, geo.size.height)
      let fade = 1 - min(1, pull / (height * GuestbookTokens.detailFadeOver))
      let scale = 1 - (1 - GuestbookTokens.detailDragScale) * min(1, pull / height)
      ZStack {
        GuestbookTokens.detailScrim
          .opacity(fade)
          .ignoresSafeArea()

        pages(width: geo.size.width)
          .scaleEffect(scale)
          .offset(y: pull)
          .simultaneousGesture(pullGesture)

        // Fades with the scrim: a wrapper, never the glass itself.
        chrome
          .opacity(fade)
      }
      .onChange(of: touching) { _, down in
        if !down { released(height: height) }
      }
    }
    .opacity(shown ? 1 : 0)
    .modifier(EdgeSwipeBack(slideOut: true) { onClose() })
    .onAppear {
      withAnimation(Motion.fade) { shown = true }
    }
    .onChange(of: model.guestbook) { _, list in
      // The entry shown was deleted (here or by someone else): show a
      // neighbour, or leave when the book is empty.
      if list.isEmpty {
        onClose()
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
    .accessibilityAction(.escape) { close() }
  }

  // MARK: Pages

  private func pages(width: CGFloat) -> some View {
    let printWidth = max(120, width - GuestbookTokens.detailInset * 2)
    return TabView(selection: $current) {
      ForEach(entries) { item in
        ZStack {
          // A tap beside the print closes; on the print itself it does nothing.
          Color.clear
            .contentShape(Rectangle())
            .onTapGesture { close() }
            .accessibilityHidden(true)
          PolaroidView(
            note: item.note, author: item.author, hasPhoto: item.hasPhoto,
            photo: item.photo, width: printWidth
          )
          .onTapGesture {}
          .accessibilityElement(children: .ignore)
          .accessibilityLabel(label(for: item))
        }
        .tag(item.id)
      }
    }
    .tabViewStyle(.page(indexDisplayMode: .never))
  }

  // MARK: Drag down to close

  private var pullGesture: some Gesture {
    DragGesture(minimumDistance: GuestbookTokens.detailDragSlop)
      .onChanged { value in
        guard !leaving else { return }
        if !pulling {
          guard !decided else { return }
          decided = true
          let move = value.translation
          guard move.height > 0, move.height > abs(move.width) else { return }
          pulling = true
        }
        pull = max(0, value.translation.height)
        flick = value.predictedEndTranslation.height - value.translation.height
      }
      .updating($touching) { _, state, _ in
        state = true
      }
  }

  /// The finger is up (or the system took the touch away).
  private func released(height: CGFloat) {
    decided = false
    guard pulling else { return }
    pulling = false
    guard !leaving else { return }
    if pull > GuestbookTokens.detailDismissDistance || flick > GuestbookTokens.detailFlick {
      leave(height: height)
    } else {
      // Carried by the hand: the spring with a little give.
      withAnimation(reduceMotion ? Motion.fade : Motion.momentum) { pull = 0 }
    }
  }

  /// The print goes on down and out; under Reduce Motion the viewer fades.
  private func leave(height: CGFloat) {
    leaving = true
    withAnimation(.easeOut(duration: GuestbookTokens.detailLeave)) {
      if reduceMotion {
        shown = false
      } else {
        pull = height
      }
    } completion: {
      finish()
    }
  }

  /// ✕, a tap beside the print, VoiceOver's escape: a fade.
  private func close() {
    guard !leaving else { return }
    leaving = true
    withAnimation(Motion.fade) {
      shown = false
    } completion: {
      finish()
    }
  }

  private func finish() {
    var quiet = Transaction()
    quiet.disablesAnimations = true
    withTransaction(quiet) { onClose() }
  }

  // MARK: Chrome

  private var chrome: some View {
    VStack(spacing: 12) {
      HStack {
        GlassButton(icon: "xmark", label: "Close") { close() }
        Spacer(minLength: 0)
        Text("\(index + 1) / \(max(1, entries.count))")
          .font(Fonts.body(GuestbookTokens.detailCountFont))
          .monospacedDigit()
          .foregroundStyle(Theme.textMuted)
          .frame(minWidth: GuestbookTokens.detailCountWidth)
          .accessibilityLabel("Entry \(index + 1) of \(max(1, entries.count))")
        Spacer(minLength: 0)
        if let entry, entry.mine || model.isHost {
          GlassButton(icon: "trash", tint: Theme.destructive, label: "Delete this entry") {
            error = nil
            confirmDelete = true
          }
        } else {
          Color.clear.frame(width: ButtonTokens.glassSize, height: ButtonTokens.glassSize)
        }
      }
      .padding(.horizontal, GuestbookTokens.detailTopSide)
      .padding(.top, GuestbookTokens.detailTopInset)
      .disabled(busy)
      Spacer(minLength: 0)
      if let error {
        Text(error)
          .font(Fonts.body(14))
          .foregroundStyle(Theme.textMuted)
          .multilineTextAlignment(.center)
          .padding(.horizontal, Theme.gutter)
      }
      if let entry, entry.mine, model.hasGuestbook {
        GlassButton(icon: "pencil", label: "Edit this entry") {
          error = nil
          onEdit(entry)
        }
        .disabled(busy)
        .padding(.bottom, GuestbookTokens.detailActionsBottom)
      }
    }
    .frame(maxWidth: .infinity)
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
