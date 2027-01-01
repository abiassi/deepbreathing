import ExpoModulesCore

public final class PracticeModule: Module {
  public func definition() -> ModuleDefinition {
    Name("Practice")
    Events("onReminder")
    OnStartObserving { [weak self] in
      DispatchQueue.main.async {
        Reminder.notify = { self?.sendEvent("onReminder") }
        if Reminder.pending != nil { Reminder.notify?() }
      }
    }
    OnStopObserving {
      DispatchQueue.main.async { Reminder.notify = nil }
    }
    AsyncFunction("consumeTap") { () -> String? in
      defer { Reminder.pending = nil }
      return Reminder.pending
    }.runOnQueue(.main)
    AsyncFunction("reminder") { () async -> [String: Any]? in
      await Reminder.current()
    }
    AsyncFunction("schedule") { (minutes: Int, setup: String, body: String) async throws -> Bool in
      try await Reminder.schedule(minutes, setup: setup, body: body)
    }
    AsyncFunction("cancel") { Reminder.cancel() }
    View(ReminderTimeView.self) {
      Events("onTime")
      Prop("minutes") { (view, minutes: Int) in
        if let date = Calendar.current.date(from: DateComponents(hour: minutes / 60, minute: minutes % 60)) {
          view.picker.date = date
        }
      }
      Prop("dark") { (view, dark: Bool) in view.overrideUserInterfaceStyle = dark ? .dark : .light }
    }

    Function("healthStatus") { MindfulMinutes.status() }
    AsyncFunction("enableHealth") { (enabled: Bool) async throws -> String in
      try await MindfulMinutes.enable(enabled)
    }
    AsyncFunction("savePractice") { (id: String, intervals: [[Double]]) async throws in
      try await MindfulMinutes.save(id, intervals: intervals)
    }
  }
}
