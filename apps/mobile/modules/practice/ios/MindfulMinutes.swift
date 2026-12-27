import HealthKit

enum MindfulMinutes {
  private static let store = HKHealthStore()
  private static let mindful = HKCategoryType(.mindfulSession)
  private static let preference = "practice.writeMindfulMinutes"
  private static let defaults = UserDefaults.standard

  static func status() -> String {
    guard HKHealthStore.isHealthDataAvailable() else { return "unavailable" }
    switch store.authorizationStatus(for: mindful) {
    case .sharingAuthorized: return defaults.bool(forKey: preference) ? "on" : "off"
    case .sharingDenied:
      defaults.removeObject(forKey: preference)
      return "denied"
    default: return "off"
    }
  }

  static func enable(_ enabled: Bool) async throws -> String {
    if !enabled {
      defaults.removeObject(forKey: preference)
      return status()
    }
    guard HKHealthStore.isHealthDataAvailable() else { return "unavailable" }
    try await store.requestAuthorization(toShare: [mindful], read: [])
    defaults.set(store.authorizationStatus(for: mindful) == .sharingAuthorized, forKey: preference)
    return status()
  }

  static func save(_ id: String, intervals: [[Double]]) async throws {
    guard status() == "on", UUID(uuidString: id) != nil else { return }
    // A stable sync identifier per uninterrupted stretch makes repeated callbacks idempotent.
    let samples = intervals.enumerated().compactMap { index, pair -> HKCategorySample? in
      guard pair.count == 2, pair[1] > pair[0] else { return nil }
      return HKCategorySample(type: mindful, value: HKCategoryValue.notApplicable.rawValue,
        start: Date(timeIntervalSince1970: pair[0] / 1000),
        end: Date(timeIntervalSince1970: pair[1] / 1000),
        metadata: [HKMetadataKeySyncIdentifier: "practice.\(id).\(index)", HKMetadataKeySyncVersion: 1])
    }
    if !samples.isEmpty { try await store.save(samples) }
  }
}
