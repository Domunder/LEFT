import Foundation

/*
  The clip's side of the server — the same doors the app and the web camera
  use (`mobile/src/lib/{auth,events,photos,storage}.ts`,
  `web/src/shoot/api.ts`). Keep the three in step when a door changes.

  Plain HTTPS, no Supabase SDK: the clip has to stay small, and it needs six
  calls. A clip guest is an anonymous Supabase user exactly like an app or a
  browser guest; the roll, the group cap and the reveal are enforced by the
  database, so the clip cannot do anything the app could not. Missions
  (2026-11-18) add four RPCs and the guest's own photos for Your shots.
*/

struct Session: Codable, Equatable {
  var accessToken: String
  var refreshToken: String
  /// Unix seconds.
  var expiresAt: Double
  var userId: String

  enum CodingKeys: String, CodingKey {
    case accessToken = "access_token"
    case refreshToken = "refresh_token"
    case expiresAt = "expires_at"
    case userId = "user_id"
  }
}

/// The session lives in the App Group, which is also the hand-off: the full
/// app adopts it on its first launch (`lib/clip-handoff.ts`) and deletes it.
enum SessionStore {
  static func load() -> Session? {
    guard let json = ClipConfig.shared.string(forKey: ClipConfig.handoffKey),
          let data = json.data(using: .utf8)
    else { return nil }
    return try? JSONDecoder().decode(Session.self, from: data)
  }

  static func save(_ session: Session?) {
    guard let session, let data = try? JSONEncoder().encode(session),
          let json = String(data: data, encoding: .utf8)
    else {
      ClipConfig.shared.removeObject(forKey: ClipConfig.handoffKey)
      return
    }
    // A string, because that is what ExtensionStorage.get() reads.
    ClipConfig.shared.set(json, forKey: ClipConfig.handoffKey)
  }
}

enum EventStatus: String, Decodable {
  case setup, live, developed
}

struct EventInfo: Decodable, Equatable {
  let id: String
  let name: String
  let look: FilmLook
  let status: EventStatus
  let endsAt: Date
  /// nil is the unlimited roll.
  let rollSize: Int?
  /// Missions per guest; nil is off (the intro's missions page).
  let missionsPerGuest: Int?
  /// The event image (`20261121162520_event_cover.sql`): nil, `sample-N` or
  /// `upload` (the file at `photos/{id}/cover.jpg`). See `EventCover.swift`.
  let cover: String?
  /// The host's user id: who may develop early (`end_event()`). Optional so a
  /// row without the column still decodes.
  let hostId: String?
  /// The event's own invite code. A demo is entered through the reserved code
  /// and continues under this one.
  let inviteCode: String?
  /// `events.demo` (`20261123010000_demo.sql`): "visitor" on a demo. Only the
  /// rows `start_demo()` and `end_event()` return carry it — `getEvent()` does
  /// not ask for the column, so the clip keeps working on a server without it.
  let demo: String?
  /// 1.3.0 (`20261128010000_reveal_modes.sql`): when everyone's photos show —
  /// "end" (the original rule), "delayed" (`revealDelayHours` after the end)
  /// or "live". "end" on a server without the column.
  let revealMode: String
  /// Hours after `endsAt`, for a delayed reveal; 0 once the host developed by hand.
  let revealDelayHours: Int?
  /// When the event starts on its own (`20261128050000_event_start.sql`);
  /// nil: the host starts it by hand, or the server keeps no start.
  let startsAt: Date?
  /// The guest book is on (`20261128030000_guestbook.sql`). False on a server
  /// without it, which is what hides every trace of it in the clip.
  let guestbook: Bool

  enum CodingKeys: String, CodingKey {
    case id, name, look, status, cover, demo, guestbook
    case endsAt = "ends_at"
    case rollSize = "roll_size"
    case missionsPerGuest = "missions_per_guest"
    case hostId = "host_id"
    case inviteCode = "invite_code"
    case revealMode = "reveal_mode"
    case revealDelayHours = "reveal_delay_hours"
    case startsAt = "starts_at"
  }

  init(from decoder: Decoder) throws {
    let c = try decoder.container(keyedBy: CodingKeys.self)
    id = try c.decode(String.self, forKey: .id)
    name = try c.decode(String.self, forKey: .name)
    look = FilmLook(rawValue: try c.decode(String.self, forKey: .look)) ?? .fallback
    status = try c.decode(EventStatus.self, forKey: .status)
    let raw = try c.decode(String.self, forKey: .endsAt)
    guard let date = parseTimestamp(raw) else {
      throw DecodingError.dataCorruptedError(forKey: .endsAt, in: c, debugDescription: "Bad timestamp \(raw)")
    }
    endsAt = date
    rollSize = try c.decodeIfPresent(Int.self, forKey: .rollSize)
    missionsPerGuest = try c.decodeIfPresent(Int.self, forKey: .missionsPerGuest)
    cover = try c.decodeIfPresent(String.self, forKey: .cover)
    hostId = try c.decodeIfPresent(String.self, forKey: .hostId)
    inviteCode = try c.decodeIfPresent(String.self, forKey: .inviteCode)
    demo = try c.decodeIfPresent(String.self, forKey: .demo)
    // 1.3.0, all optional: a server without the migrations sends none of them.
    let mode = try c.decodeIfPresent(String.self, forKey: .revealMode)
    revealMode = mode ?? "end"
    revealDelayHours = try c.decodeIfPresent(Int.self, forKey: .revealDelayHours)
    let start = try c.decodeIfPresent(String.self, forKey: .startsAt)
    startsAt = start.flatMap { parseTimestamp($0) }
    let book = try c.decodeIfPresent(Bool.self, forKey: .guestbook)
    guestbook = book ?? false
  }

  /// "The event is over" — as `is_event_developed()` decides it: by status or
  /// by the clock. Missions lock on it; the cameras close on it.
  func isDeveloped(now: Date = Date()) -> Bool {
    status == .developed || endsAt <= now
  }

  /// When a delayed reveal comes: the end plus the host's delay. nil in the
  /// other two modes, which have nothing of their own to wait for.
  var delayedRevealAt: Date? {
    guard revealMode == "delayed" else { return nil }
    return endsAt.addingTimeInterval(Double(revealDelayHours ?? 0) * 3600)
  }

  /// "Members may read everyone's photos" — as `is_event_revealed()` decides
  /// it, which is what RLS asks. For the default mode it turns true together
  /// with `isDeveloped()`. Mirrors `isRevealed()` in `mobile/src/lib/events.ts`.
  func isRevealed(now: Date = Date()) -> Bool {
    if revealMode == "live" { return status != .setup }
    guard isDeveloped(now: now) else { return false }
    if let at = delayedRevealAt { return at <= now }
    return true
  }

  /// What a countdown runs to: the end while the event runs, then a delayed
  /// reveal (`waitsFor` in `mobile/src/lib/album.ts`).
  func waitsFor(now: Date = Date()) -> Date {
    if !isDeveloped(now: now) { return endsAt }
    return delayedRevealAt ?? endsAt
  }
}

/// What an invitation says (`invite_preview()`), read before the guest is a
/// member. Everything past the id is optional: 11 draws what it is given.
struct InvitePreview: Decodable, Equatable {
  let eventId: String
  let name: String
  let hostName: String?
  let look: FilmLook
  let cover: String?
  let endsAt: Date?
  /// nil is the unlimited roll.
  let rollSize: Int?
  let status: String?
  let revealMode: String
  let revealDelayHours: Int?
  let startsAt: Date?

  enum CodingKeys: String, CodingKey {
    case name, look, cover, status
    case eventId = "event_id"
    case hostName = "host_name"
    case endsAt = "ends_at"
    case rollSize = "roll_size"
    case revealMode = "reveal_mode"
    case revealDelayHours = "reveal_delay_hours"
    case startsAt = "starts_at"
  }

  init(from decoder: Decoder) throws {
    let c = try decoder.container(keyedBy: CodingKeys.self)
    eventId = try c.decode(String.self, forKey: .eventId)
    name = try c.decode(String.self, forKey: .name)
    hostName = try c.decodeIfPresent(String.self, forKey: .hostName)
    let rawLook = try c.decodeIfPresent(String.self, forKey: .look)
    look = rawLook.flatMap { FilmLook(rawValue: $0) } ?? .fallback
    cover = try c.decodeIfPresent(String.self, forKey: .cover)
    let end = try c.decodeIfPresent(String.self, forKey: .endsAt)
    endsAt = end.flatMap { parseTimestamp($0) }
    rollSize = try c.decodeIfPresent(Int.self, forKey: .rollSize)
    status = try c.decodeIfPresent(String.self, forKey: .status)
    let mode = try c.decodeIfPresent(String.self, forKey: .revealMode)
    revealMode = mode ?? "end"
    revealDelayHours = try c.decodeIfPresent(Int.self, forKey: .revealDelayHours)
    let start = try c.decodeIfPresent(String.self, forKey: .startsAt)
    startsAt = start.flatMap { parseTimestamp($0) }
  }
}

/// One row of `guestbook_entries` (RLS: a member reads what is `ready`, and
/// their own while its picture is on its way).
struct GuestbookRow: Decodable {
  let id: String
  let userId: String
  let note: String?
  let hasPhoto: Bool
  let status: String
  let createdAt: String

  enum CodingKeys: String, CodingKey {
    case id, note, status
    case userId = "user_id"
    case hasPhoto = "has_photo"
    case createdAt = "created_at"
  }
}

struct MemberInfo: Decodable {
  let displayName: String
  let shotsTaken: Int

  enum CodingKeys: String, CodingKey {
    case displayName = "display_name"
    case shotsTaken = "shots_taken"
  }
}

/// What a guest was dealt (`my_missions()`). `photoId`: the photo that fulfils it.
struct Mission: Decodable, Identifiable, Equatable {
  let id: String
  let body: String
  let personal: Bool
  var photoId: String?

  enum CodingKeys: String, CodingKey {
    case id = "mission_id"
    case body, personal
    case photoId = "photo_id"
  }
}

/// A name the host listed for personal missions that nobody else holds.
/// `mine`: the guest holds it already (back on 11 from the waiting screen);
/// absent on a server from before 20261119000000.
struct MissionName: Decodable, Identifiable, Equatable {
  let id: String
  let name: String
  let mine: Bool?

  var isMine: Bool { mine == true }

  enum CodingKeys: String, CodingKey {
    case id = "person_id"
    case name, mine
  }
}

/// One of the guest's own uploaded photos (RLS: only their own before the reveal).
struct OwnPhoto: Decodable {
  let id: String
  let storagePath: String?
  let thumbPath: String?
  let takenAt: String

  enum CodingKeys: String, CodingKey {
    case id
    case storagePath = "storage_path"
    case thumbPath = "thumb_path"
    case takenAt = "taken_at"
  }
}

/// One photo of a developed event: after the reveal RLS lets a member read
/// every row. The paths are signed as the row gives them — a demo's sample
/// photos live in the template's folder, not the event's own.
struct AlbumPhoto: Decodable {
  let id: String
  let userId: String?
  let storagePath: String?
  let thumbPath: String?
  let width: Int?
  let height: Int?
  let takenAt: String
  /// The thumbnail's smudge, sent at upload: the tile's first picture.
  let blurhash: String?

  enum CodingKeys: String, CodingKey {
    case id, width, height, blurhash
    case userId = "user_id"
    case storagePath = "storage_path"
    case thumbPath = "thumb_path"
    case takenAt = "taken_at"
  }
}

/// One row of `event_gallery()`. `width`/`height`/`blurhash` are null while
/// the upload is on its way (`status` "pending").
struct GalleryPhoto: Decodable, Equatable {
  let id: String
  let userId: String
  let width: Int?
  let height: Int?
  let blurhash: String?
  let status: String
  let takenAt: String

  enum CodingKeys: String, CodingKey {
    case id, width, height, blurhash, status
    case userId = "user_id"
    case takenAt = "taken_at"
  }
}

enum ClipError: LocalizedError, Equatable {
  case notConfigured
  case rollEmpty
  case eventClosed
  case missionNameTaken
  case server(status: Int, code: String?, hint: String?, message: String)

  var hint: String? {
    if case let .server(_, _, hint, _) = self { return hint }
    return nil
  }

  var code: String? {
    if case let .server(_, code, _, _) = self { return code }
    return nil
  }

  /// The server refuses this tag for good: developed, not the guest's, no such
  /// photo. Mirrors `tagRefusedForGood()` in `web/src/shoot/api.ts`.
  var tagRefusedForGood: Bool {
    hint == "event_closed" || hint == "not_yours" || code == "P0002"
  }

  var errorDescription: String? { messageFor(self) }
}

/// A sentence for any failure. Mirrors `messageFor()` in `web/src/shoot/api.ts`.
func messageFor(_ error: Error) -> String {
  if let clip = error as? ClipError {
    switch clip {
    case .notConfigured: return "The camera isn’t set up yet."
    case .rollEmpty: return "Your roll is used up."
    case .eventClosed: return "The cameras aren’t open."
    case .missionNameTaken: return "That name is taken. Pick another."
    case let .server(_, code, hint, message):
      if hint == "full" { return "This group is full. Ask the host to make room." }
      if hint == "demo_limit" { return "You’ve tried the demo a few times today. Come back tomorrow." }
      if hint == "demo_unavailable" { return "The demo isn’t available right now. Try again later." }
      if hint == "guestbook_full" { return "You have left your polaroid and your note." }
      if hint == "guestbook_off" { return "The host has switched the guest book off." }
      if hint == "note_too_long" { return "That note is too long. Keep it to 150 characters." }
      if hint == "empty" { return "Write a few words first." }
      if code == "P0002" { return "This invite link doesn’t work any more. Ask the host for a new one." }
      if message.localizedCaseInsensitiveContains("anonymous") { return "Joining isn’t available right now." }
      return message.isEmpty ? "Something went wrong. Try again." : message
    }
  }
  if error is URLError { return "No connection. Check your signal and try again." }
  return "Something went wrong. Try again."
}

/// Postgres timestamps: `2026-11-16T21:00:00.123456+00:00`. Foundation's ISO
/// parser does not take six fractional digits, so the fraction is added by hand.
func parseTimestamp(_ raw: String) -> Date? {
  var text = raw.replacingOccurrences(of: " ", with: "T")
  var fraction = 0.0
  if let dot = text.firstIndex(of: ".") {
    let digitsEnd = text[dot...].dropFirst().firstIndex(where: { !$0.isNumber }) ?? text.endIndex
    fraction = Double("0" + text[dot..<digitsEnd]) ?? 0
    text.removeSubrange(dot..<digitsEnd)
  }
  let formatter = ISO8601DateFormatter()
  formatter.formatOptions = [.withInternetDateTime]
  return formatter.date(from: text).map { $0.addingTimeInterval(fraction) }
}

func timestampString(_ date: Date) -> String {
  let formatter = ISO8601DateFormatter()
  formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
  return formatter.string(from: date)
}

actor Server {
  static let shared = Server()

  private var session: Session? = SessionStore.load()
  private var refreshing: Task<Session, Error>?
  private let http: URLSession = {
    let config = URLSessionConfiguration.default
    config.timeoutIntervalForRequest = 30
    config.waitsForConnectivity = false
    return URLSession(configuration: config)
  }()

  var userId: String? { session?.userId }

  // MARK: Auth

  /// The signed-in user's id, signing in anonymously first if there is nobody.
  /// Idempotent: a second identity would orphan the guest's roll.
  func ensureGuest() async throws -> String {
    if let session { return session.userId }
    let data = try await send("auth/v1/signup", method: "POST", json: ["data": [String: String]()], auth: false)
    let fresh = try Self.parseSession(data)
    adopt(fresh)
    return fresh.userId
  }

  /// `setDisplayName()`: the name on the account, as the app's 11 writes it.
  func setDisplayName(_ name: String) async throws {
    _ = try await send("auth/v1/user", method: "PUT", json: ["data": ["name": name]])
  }

  private func adopt(_ fresh: Session?) {
    session = fresh
    SessionStore.save(fresh)
  }

  private func accessToken() async throws -> String {
    guard let current = session else { throw ClipError.server(status: 401, code: nil, hint: nil, message: "Not signed in") }
    if current.expiresAt - 60 > Date().timeIntervalSince1970 { return current.accessToken }
    return try await refresh().accessToken
  }

  private func refresh() async throws -> Session {
    if let refreshing { return try await refreshing.value }
    // The full app may have adopted (and rotated) the session since this
    // clip last ran: always refresh with the latest copy in the App Group.
    guard let current = SessionStore.load() ?? session else {
      throw ClipError.server(status: 401, code: nil, hint: nil, message: "Not signed in")
    }
    let task = Task { () throws -> Session in
      let data = try await self.send(
        "auth/v1/token?grant_type=refresh_token",
        method: "POST",
        json: ["refresh_token": current.refreshToken],
        auth: false
      )
      return try Self.parseSession(data)
    }
    refreshing = task
    defer { refreshing = nil }
    do {
      let fresh = try await task.value
      adopt(fresh)
      return fresh
    } catch let ClipError.server(status, _, _, _) where (400..<500).contains(status) {
      // The refresh token is gone (revoked, or used by the full app). This
      // identity cannot come back; the next join starts a new one.
      adopt(nil)
      throw ClipError.server(status: 401, code: nil, hint: nil, message: "Your session ended. Open the invite again.")
    }
  }

  private static func parseSession(_ data: Data) throws -> Session {
    struct Raw: Decodable {
      struct User: Decodable { let id: String }
      let access_token: String
      let refresh_token: String
      let expires_in: Double?
      let expires_at: Double?
      let user: User
    }
    let raw = try JSONDecoder().decode(Raw.self, from: data)
    return Session(
      accessToken: raw.access_token,
      refreshToken: raw.refresh_token,
      expiresAt: raw.expires_at ?? Date().timeIntervalSince1970 + (raw.expires_in ?? 3600),
      userId: raw.user.id
    )
  }

  // MARK: Events

  func joinEvent(code: String, name: String) async throws -> String {
    let data = try await send("rest/v1/rpc/join_event", method: "POST", json: [
      "p_invite_code": code,
      "p_display_name": name,
    ])
    return try JSONDecoder().decode(String.self, from: data)
  }

  func getEvent(_ id: String) async throws -> EventInfo {
    let data = try await eventRows(id)
    guard let event = try JSONDecoder().decode([EventInfo].self, from: data).first else {
      throw ClipError.server(status: 404, code: "P0002", hint: nil, message: "No such event")
    }
    return event
  }

  /// The server answered "no such column" to the 1.3.0 columns once: it is
  /// from before those migrations, and is not asked for them again this run.
  private var legacyEventColumns = false

  /// The event's row, with the 1.3.0 columns when the server has them. A
  /// column it lacks makes PostgREST answer 400 (code 42703) — then the row is
  /// asked for again with the columns every server has, and the new fields
  /// are simply absent (reveal at the end, no start, no guest book).
  private func eventRows(_ id: String) async throws -> Data {
    let base = "rest/v1/events?id=eq.\(id)" +
      "&select=id,name,look,status,ends_at,roll_size,missions_per_guest,cover,host_id,invite_code"
    if legacyEventColumns { return try await send(base) }
    do {
      return try await send(base + ",reveal_mode,reveal_delay_hours,starts_at,guestbook")
    } catch let ClipError.server(status, code, _, _) where (400..<500).contains(status) && status != 401 && status != 403 {
      let data = try await send(base)
      if code == "42703" { legacyEventColumns = true }
      return data
    }
  }

  /// The invitation behind an invite code (`invite_preview()`), for 11. nil
  /// when there is none to show: a server from before 1.3.0, a code that is
  /// not an event's, no signal. Never an error — 11 is then the plain screen.
  func invitePreview(code: String) async -> InvitePreview? {
    guard let data = try? await send("rest/v1/rpc/invite_preview", method: "POST", json: ["p_invite_code": code])
    else { return nil }
    let decoder = JSONDecoder()
    if let rows = try? decoder.decode([InvitePreview].self, from: data) { return rows.first }
    return try? decoder.decode(InvitePreview.self, from: data)
  }

  /// The demo (`start_demo()`, reached through `ClipConfig.demoCode`): a live
  /// moment of the caller's own, with the sample guests' photos already in it.
  /// Called again it returns the caller's running demo, or the one they just
  /// developed. Refuses with `hint` "demo_limit" / "demo_unavailable".
  func startDemo() async throws -> EventInfo {
    let data = try await send("rest/v1/rpc/start_demo", method: "POST", json: ["p_display_name": NSNull()])
    return try Self.parseEventRow(data)
  }

  /// The host's "Develop now" (`end_event()`): returns the developed event.
  func endEvent(_ id: String) async throws -> EventInfo {
    let data = try await send("rest/v1/rpc/end_event", method: "POST", json: ["p_event_id": id])
    return try Self.parseEventRow(data)
  }

  /// A function returning `public.events` answers with one object; an array
  /// (should it ever become `setof`) is read too.
  private static func parseEventRow(_ data: Data) throws -> EventInfo {
    let decoder = JSONDecoder()
    if let one = try? decoder.decode(EventInfo.self, from: data) { return one }
    guard let first = try decoder.decode([EventInfo].self, from: data).first else {
      throw ClipError.server(status: 500, code: nil, hint: nil, message: "")
    }
    return first
  }

  /// The caller's roster row, or nil when they are not a member.
  func getMyMember(eventId: String) async throws -> MemberInfo? {
    guard let userId = session?.userId else { return nil }
    let data = try await send(
      "rest/v1/event_members?event_id=eq.\(eventId)&user_id=eq.\(userId)&select=display_name,shots_taken"
    )
    return try JSONDecoder().decode([MemberInfo].self, from: data).first
  }

  /// The host's name on the roster, for 12's "Waiting for {host}". Members
  /// may read their event's roster (as `listMembers()` in the app does).
  func hostName(eventId: String) async throws -> String? {
    struct Row: Decodable { let display_name: String }
    let data = try await send(
      "rest/v1/event_members?event_id=eq.\(eventId)&role=eq.host&select=display_name&limit=1"
    )
    return try JSONDecoder().decode([Row].self, from: data).first?.display_name
  }

  // MARK: Photos

  /// Spend one frame. Idempotent per `photoId`; anything but the two refusals
  /// is retryable. Returns `shots_left` (nil is the unlimited roll).
  func claimShot(eventId: String, photoId: String, takenAt: String) async throws -> Int? {
    let data: Data
    do {
      data = try await send("rest/v1/rpc/claim_shot", method: "POST", json: [
        "p_event_id": eventId,
        "p_photo_id": photoId,
        "p_taken_at": takenAt,
      ])
    } catch let error as ClipError {
      if error.hint == "roll_empty" { throw ClipError.rollEmpty }
      if error.hint == "event_closed" { throw ClipError.eventClosed }
      throw error
    }
    struct Row: Decodable { let shots_left: Int? }
    guard let row = try JSONDecoder().decode([Row].self, from: data).first else {
      throw ClipError.server(status: 500, code: nil, hint: nil, message: "The shot was not recorded")
    }
    return row.shots_left
  }

  /// `{event}/{user}/{photo}.jpg` and `…_thumb.jpg` — the only names the
  /// bucket's insert policy accepts.
  static func photoPath(eventId: String, userId: String, photoId: String, thumb: Bool) -> String {
    "\(eventId)/\(userId)/\(photoId)\(thumb ? "_thumb" : "").jpg"
  }

  func upload(path: String, jpeg: Data) async throws {
    _ = try await send(
      "storage/v1/object/\(ClipConfig.bucket)/\(path)",
      method: "POST",
      body: jpeg,
      contentType: "image/jpeg",
      headers: ["x-upsert": "true"]
    )
  }

  /// `blurhash`: the thumbnail's smudge (`20261123000000_gallery_before_develop.sql`),
  /// left out when there is none — the server's default is null.
  func markPhotoUploaded(photoId: String, width: Int, height: Int, blurhash: String? = nil) async throws {
    var body: [String: Any] = [
      "p_photo_id": photoId,
      "p_width": width,
      "p_height": height,
    ]
    if let blurhash { body["p_blurhash"] = blurhash }
    _ = try await send("rest/v1/rpc/mark_photo_uploaded", method: "POST", json: body)
  }

  /// Every photo of the event, newest first, without paths (`event_gallery()`):
  /// before the reveal, all a member learns about someone else's photo.
  func eventGallery(eventId: String) async throws -> [GalleryPhoto] {
    let data = try await send("rest/v1/rpc/event_gallery", method: "POST", json: ["p_event_id": eventId])
    return try JSONDecoder().decode([GalleryPhoto].self, from: data)
  }

  /// `user_id → display_name` for the event's roster, which members may read.
  func roster(eventId: String) async throws -> [String: String] {
    struct Row: Decodable { let user_id: String; let display_name: String }
    let data = try await send("rest/v1/event_members?event_id=eq.\(eventId)&select=user_id,display_name")
    var names: [String: String] = [:]
    for row in try JSONDecoder().decode([Row].self, from: data) { names[row.user_id] = row.display_name }
    return names
  }

  /// The guest's uploaded photos in this event, oldest first.
  func myPhotos(eventId: String) async throws -> [OwnPhoto] {
    guard let userId = session?.userId else { return [] }
    let data = try await send(
      "rest/v1/photos?event_id=eq.\(eventId)&user_id=eq.\(userId)&status=eq.uploaded" +
        "&select=id,storage_path,thumb_path,taken_at&order=taken_at"
    )
    return try JSONDecoder().decode([OwnPhoto].self, from: data)
  }

  /// Every uploaded photo of the event, oldest first. Before the reveal RLS
  /// returns only the caller's own; after it, the whole album.
  func albumPhotos(eventId: String) async throws -> [AlbumPhoto] {
    let data = try await send(
      "rest/v1/photos?event_id=eq.\(eventId)&status=eq.uploaded" +
        "&select=id,user_id,storage_path,thumb_path,width,height,taken_at,blurhash&order=taken_at"
    )
    return try JSONDecoder().decode([AlbumPhoto].self, from: data)
  }

  /// `path -> URL`, valid for an hour. The bucket's select policy decides
  /// what may be signed (before the reveal: the guest's own files).
  func signedURLs(_ paths: [String]) async throws -> [String: URL] {
    guard !paths.isEmpty, let base = ClipConfig.supabaseURL else { return [:] }
    let data = try await send("storage/v1/object/sign/\(ClipConfig.bucket)", method: "POST", json: [
      "expiresIn": 3600,
      "paths": paths,
    ])
    struct Row: Decodable { let path: String?; let signedURL: String? }
    var urls: [String: URL] = [:]
    for row in try JSONDecoder().decode([Row].self, from: data) {
      // `signedURL` is relative to the storage API: "/object/sign/…?token=…".
      if let path = row.path, let relative = row.signedURL,
         let url = URL(string: base.absoluteString + "/storage/v1" + relative) {
        urls[path] = url
      }
    }
    return urls
  }

  // MARK: Missions — mirrors the guest half of `mobile/src/lib/missions.ts`

  /// The guest's missions. The first call while the event is live deals them; empty when off.
  func myMissions(eventId: String) async throws -> [Mission] {
    let data = try await send("rest/v1/rpc/my_missions", method: "POST", json: ["p_event_id": eventId])
    return try JSONDecoder().decode([Mission].self, from: data)
  }

  /// "This photo was for that mission"; nil: for none. Needs the photo's row (after the claim).
  func setPhotoMission(photoId: String, missionId: String?) async throws {
    var body: [String: Any] = ["p_photo_id": photoId]
    if let missionId { body["p_mission_id"] = missionId }
    _ = try await send("rest/v1/rpc/set_photo_mission", method: "POST", json: body)
  }

  /// The names the host listed for personal missions that nobody else holds, the guest's own included.
  func missionNames(code: String) async throws -> [MissionName] {
    let data = try await send("rest/v1/rpc/mission_people_for_invite", method: "POST", json: ["p_invite_code": code])
    return try JSONDecoder().decode([MissionName].self, from: data)
  }

  /// "That's me." nil gives back a name held. Refused with `taken`;
  /// `already_dealt` is ignored, as in the app.
  func claimMissionName(eventId: String, personId: String?) async throws {
    do {
      _ = try await send("rest/v1/rpc/claim_mission_person", method: "POST", json: [
        "p_event_id": eventId,
        "p_person_id": personId.map { $0 as Any } ?? NSNull(),
      ])
    } catch let error as ClipError {
      if error.hint == "taken" { throw ClipError.missionNameTaken }
      if error.hint == "already_dealt" { return }
      throw error
    }
  }

  // MARK: The guest book — mirrors `mobile/src/lib/guestbook.ts`

  /// `{event}/guestbook/{entry}.jpg` — `guestbook_path()` on the server, the
  /// only name the bucket accepts for a pending entry's picture.
  static func guestbookPath(eventId: String, entryId: String) -> String {
    "\(eventId)/guestbook/\(entryId).jpg"
  }

  /// Every entry the caller may read, newest first.
  func guestbookEntries(eventId: String) async throws -> [GuestbookRow] {
    let data = try await send(
      "rest/v1/guestbook_entries?event_id=eq.\(eventId)" +
        "&select=id,user_id,note,has_photo,status,created_at&order=created_at.desc"
    )
    return try JSONDecoder().decode([GuestbookRow].self, from: data)
  }

  /// Write the entry's row. Idempotent per `entryId`; with a picture the row
  /// is pending until `markGuestbookUploaded()`. Refuses with `hint`
  /// "guestbook_full", "guestbook_off", "note_too_long" or "empty".
  func addGuestbookEntry(eventId: String, entryId: String, note: String?, hasPhoto: Bool) async throws {
    var body: [String: Any] = [
      "p_event_id": eventId,
      "p_entry_id": entryId,
      "p_has_photo": hasPhoto,
    ]
    if let note { body["p_note"] = note }
    _ = try await send("rest/v1/rpc/add_guestbook_entry", method: "POST", json: body)
  }

  func markGuestbookUploaded(entryId: String, width: Int, height: Int) async throws {
    _ = try await send("rest/v1/rpc/mark_guestbook_uploaded", method: "POST", json: [
      "p_entry_id": entryId,
      "p_width": width,
      "p_height": height,
    ])
  }

  /// The author changes the words; nil takes them off a polaroid.
  func editGuestbookEntry(entryId: String, note: String?) async throws {
    var body: [String: Any] = ["p_entry_id": entryId]
    if let note {
      body["p_note"] = note
    } else {
      body["p_note"] = NSNull()
    }
    _ = try await send("rest/v1/rpc/edit_guestbook_entry", method: "POST", json: body)
  }

  /// The author or the host removes an entry.
  func deleteGuestbookEntry(entryId: String) async throws {
    _ = try await send("rest/v1/rpc/delete_guestbook_entry", method: "POST", json: ["p_entry_id": entryId])
  }

  /// Remove one file from the bucket (its delete policy decides). Used for a
  /// guest book picture before its entry goes; one left behind goes with the event.
  func removeFile(path: String) async throws {
    _ = try await send("storage/v1/object/\(ClipConfig.bucket)/\(path)", method: "DELETE")
  }

  // MARK: Transport

  private func send(
    _ path: String,
    method: String = "GET",
    json: Any? = nil,
    body: Data? = nil,
    contentType: String? = nil,
    headers: [String: String] = [:],
    auth: Bool = true,
    retried: Bool = false
  ) async throws -> Data {
    guard let base = ClipConfig.supabaseURL, let key = ClipConfig.supabaseKey,
          let url = URL(string: base.absoluteString + "/" + path)
    else { throw ClipError.notConfigured }

    var request = URLRequest(url: url)
    request.httpMethod = method
    request.setValue(key, forHTTPHeaderField: "apikey")
    var bearer = key
    if auth { bearer = try await accessToken() }
    request.setValue("Bearer \(bearer)", forHTTPHeaderField: "Authorization")
    if let json {
      request.httpBody = try JSONSerialization.data(withJSONObject: json)
      request.setValue("application/json", forHTTPHeaderField: "Content-Type")
    } else if let body {
      request.httpBody = body
      request.setValue(contentType ?? "application/octet-stream", forHTTPHeaderField: "Content-Type")
    }
    for (name, value) in headers { request.setValue(value, forHTTPHeaderField: name) }

    let (data, response) = try await http.data(for: request)
    let status = (response as? HTTPURLResponse)?.statusCode ?? 0
    if (200..<300).contains(status) { return data }

    // An expired token the clock did not predict: refresh once and repeat.
    if status == 401, auth, !retried, session != nil {
      _ = try await refresh()
      return try await send(path, method: method, json: json, body: body, contentType: contentType,
                            headers: headers, auth: auth, retried: true)
    }
    throw Self.failure(status: status, data: data)
  }

  /// PostgREST says `{code, hint, message}`, GoTrue `{error_code, msg}`,
  /// storage `{error, message}`. Supabase errors are never `Error` objects on
  /// the wire either — read them all into one shape.
  private static func failure(status: Int, data: Data) -> ClipError {
    let object = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any] ?? [:]
    let message = (object["message"] ?? object["msg"] ?? object["error_description"] ?? object["error"]) as? String
    return .server(
      status: status,
      code: (object["code"] ?? object["error_code"]).map { "\($0)" },
      hint: object["hint"] as? String,
      message: message ?? HTTPURLResponse.localizedString(forStatusCode: status)
    )
  }
}
