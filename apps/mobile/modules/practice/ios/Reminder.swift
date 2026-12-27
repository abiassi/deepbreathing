import ExpoModulesCore
import UserNotifications

private let identifier = "practice.daily"

public final class ReminderSubscriber: ExpoAppDelegateSubscriber, UNUserNotificationCenterDelegate {
  public func application(_ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
  ) -> Bool {
    UNUserNotificationCenter.current().delegate = self
    return true
  }

  public func userNotificationCenter(_ center: UNUserNotificationCenter,
    didReceive response: UNNotificationResponse, withCompletionHandler completionHandler: @escaping () -> Void
  ) {
    let request = response.notification.request
    if response.actionIdentifier == UNNotificationDefaultActionIdentifier,
       request.identifier == identifier, let setup = request.content.userInfo["setup"] as? String {
      DispatchQueue.main.async {
        Reminder.pending = setup
        Reminder.notify?()
        completionHandler()
      }
    } else {
      completionHandler()
    }
  }
}

enum Reminder {
  // Retain a cold-launch tap until the breathing screen has mounted.
  static var pending: String?
  static var notify: (() -> Void)?

  static func current() async -> [String: Any]? {
    let center = UNUserNotificationCenter.current()
    guard let request = await center.pendingNotificationRequests().first(where: { $0.identifier == identifier }),
          let trigger = request.trigger as? UNCalendarNotificationTrigger,
          let hour = trigger.dateComponents.hour, let minute = trigger.dateComponents.minute,
          let setup = request.content.userInfo["setup"] as? String else { return nil }
    let status = await center.notificationSettings().authorizationStatus
    return ["minutes": hour * 60 + minute, "setup": setup, "denied": status == .denied]
  }

  static func schedule(_ minutes: Int, setup: String, body: String) async throws -> Bool {
    let center = UNUserNotificationCenter.current()
    guard (0..<1440).contains(minutes),
          try await center.requestAuthorization(options: [.alert, .sound]) else { return false }
    let content = UNMutableNotificationContent()
    content.title = "Deep Breathing"
    content.body = body
    content.sound = .default
    content.userInfo = ["setup": setup]
    let time = DateComponents(hour: minutes / 60, minute: minutes % 60)
    let trigger = UNCalendarNotificationTrigger(dateMatching: time, repeats: true)
    try await center.add(UNNotificationRequest(identifier: identifier, content: content, trigger: trigger))
    center.removeDeliveredNotifications(withIdentifiers: [identifier])
    return true
  }

  static func cancel() {
    let center = UNUserNotificationCenter.current()
    center.removePendingNotificationRequests(withIdentifiers: [identifier])
    center.removeDeliveredNotifications(withIdentifiers: [identifier])
  }
}

final class ReminderTimeView: ExpoView {
  let picker = UIDatePicker()
  let onTime = EventDispatcher()

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    picker.datePickerMode = .time
    picker.preferredDatePickerStyle = .wheels
    picker.addTarget(self, action: #selector(changed), for: .valueChanged)
    addSubview(picker)
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    picker.frame = bounds
  }

  @objc private func changed() {
    let time = Calendar.current.dateComponents([.hour, .minute], from: picker.date)
    onTime(["minutes": (time.hour ?? 0) * 60 + (time.minute ?? 0)])
  }
}
