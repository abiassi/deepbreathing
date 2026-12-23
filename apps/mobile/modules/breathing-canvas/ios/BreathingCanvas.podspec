Pod::Spec.new do |s|
  s.name           = 'BreathingCanvas'
  s.version        = '1.0.0'
  s.summary        = 'Display-link driven breathing canvas'
  s.description    = 'Orb, session ring and breathing particles drawn natively at the display refresh rate'
  s.author         = 'Deep Breathing'
  s.homepage       = 'https://deepbreathingexercises.com'
  s.license        = 'UNLICENSED'
  s.platforms      = { :ios => '16.4' }
  s.source         = { git: '' }
  s.static_framework = true
  s.frameworks     = 'CoreMotion', 'Metal', 'QuartzCore'
  s.dependency 'ExpoModulesCore'
  s.source_files   = '**/*.swift'
  # The particle step is far over budget at -Onone, so debug builds optimise it too.
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES', 'SWIFT_OPTIMIZATION_LEVEL' => '-O' }
end
