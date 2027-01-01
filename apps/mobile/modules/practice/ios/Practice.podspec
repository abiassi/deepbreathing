Pod::Spec.new do |s|
  s.name           = 'Practice'
  s.version        = '1.0.0'
  s.summary        = 'Local practice integrations'
  s.description    = 'Optional mindful sessions and daily reminders'
  s.author         = 'Deep Breathing'
  s.homepage       = 'https://deepbreathingexercises.com'
  s.license        = 'UNLICENSED'
  s.platforms      = { :ios => '16.4' }
  s.source         = { git: '' }
  s.static_framework = true
  s.frameworks     = 'HealthKit', 'UserNotifications'
  s.dependency 'ExpoModulesCore'
  s.source_files   = '**/*.swift'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
end
