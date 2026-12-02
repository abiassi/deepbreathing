import { getLocaleConfig, SUPPORTED_LOCALES } from '@/i18n';

import type { ModeName } from '@resonance/audio';

export type RuntimePhraseKey =
  | 'session.ready_to_start'
  | 'session.paused'
  | 'session.tap_enable_sound'
  | 'session.complete'
  | 'instruction.inhale_slowly'
  | 'instruction.inhale_again'
  | 'instruction.exhale'
  | 'instruction.exhale_fully'
  | 'instruction.inhale'
  | 'instruction.hold_your_breath'
  | 'instruction.deep_breath_in'
  | 'instruction.hold'
  | 'phase.ready'
  | 'phase.hold'
  | 'phase.inhale_again'
  | 'phase.inhale'
  | 'phase.exhale'
  | 'protocol.power_breathe'
  | 'protocol.round_complete'
  | 'protocol.complete'
  | 'ui.power_breath'
  | 'ui.round_of'
  | 'ui.breath_of'
  | 'ui.end_hold_recovery'
  | 'ui.sound_hint_no_audio'
  | 'ui.duration_sec'
  | 'ui.duration_min'
  | 'ui.settings'
  | 'ui.tap_to_pause'
  | 'ui.safety'
  | 'ui.safety_disclaimer'
  | 'ui.close_settings'
  | 'ui.toggle_theme'
  | 'ui.session_duration_aria'
  | 'ui.speed_valuetext'
  | 'ui.language'
  | 'ui.use_device_language'
  | 'ui.quick_controls'
  | 'ui.sound'
  | 'ui.sound_preset_off'
  | 'ui.sound_preset_chimes'
  | 'ui.sound_preset_ambient'
  | 'ui.sound_preset_deep'
  | 'ui.sound_desc_off'
  | 'ui.sound_desc_chimes'
  | 'ui.sound_desc_ambient'
  | 'ui.sound_desc_deep'
  | 'ui.volume'
  | 'ui.previous_mode'
  | 'ui.next_mode'
  | 'ui.pace'
  | 'ui.pace_easier'
  | 'ui.pace_standard'
  | 'ui.pace_deeper'
  | 'ui.fine_tune'
  | 'ui.calibrate_breath'
  | 'ui.calibrate_title'
  | 'ui.calibrate_instruction'
  | 'ui.calibrate_hold_cta'
  | 'ui.calibrate_holding'
  | 'ui.calibrate_space_hint'
  | 'ui.calibrate_too_short'
  | 'ui.calibrate_result_label'
  | 'ui.calibrate_apply'
  | 'ui.calibrate_try_again'
  | 'ui.calibrate_pause_first'
  | 'ui.back'
  | 'ui.mode'
  | 'ui.system'
  | 'ui.sound_off'
  | 'ui.sound_on'
  | 'ui.sound_pill_on'
  | 'ui.sound_visual_only'
  | 'ui.session_length'
  | 'ui.open'
  | 'ui.pause_to_change'
  | 'ui.pause_session_to_switch'
  | 'ui.binaural_beats'
  | 'ui.alpha_waves'
  | 'ui.flow_state'
  | 'ui.drone_synth'
  | 'ui.audio_8d'
  | 'ui.rounds'
  | 'ui.breaths'
  | 'ui.duration'
  | 'ui.beta_waves'
  | 'ui.alertness'
  | 'ui.delta_waves'
  | 'ui.deep_sleep'
  | 'ui.pink_noise_rain'
  | 'ui.account_menu'
  | 'ui.account'
  | 'ui.your_practice'
  | 'ui.delete_account_confirm'
  | 'ui.delete_account_start_error'
  | 'ui.delete_account_check_email'
  | 'ui.delete_account'
  | 'ui.settings_description'
  | 'ui.session'
  | 'ui.on'
  | 'ui.off'
  | 'ui.binaural_help'
  | 'ui.appearance'
  | 'ui.auto_dark'
  | 'ui.auto_light'
  | 'ui.dark'
  | 'ui.light'
  | 'ui.following_device'
  | 'ui.pattern'
  | 'ui.speed'
  | 'ui.speed_multiplier'
  | 'ui.seconds_per_phase'
  | 'ui.breath_speed'
  | 'ui.ai_suggestion'
  | 'ui.pause_session'
  | 'ui.start_session'
  | 'ui.sign_up'
  | 'ui.sign_out'
  | 'ui.match_system_default'
  | 'ui.dismiss'
  | 'ui.close'
  | 'ui.link'
  | 'ui.copy'
  | 'ui.copied'
  | 'ui.embed_on_site'
  | 'ui.copy_snippet'
  | 'ui.browse_embeds'
  | 'ui.change_language'
  | 'auth.create_free_account'
  | 'auth.save_progress'
  | 'auth.save_settings'
  | 'auth.sign_in_to_save'
  | 'auth.save_progress_question'
  | 'auth.sync_subtitle'
  | 'auth.save_and_sync'
  | 'auth.nice_session'
  | 'auth.minutes_of_calm'
  | 'auth.total_minutes'
  | 'auth.of_breathing_logged'
  | 'auth.continue_google'
  | 'auth.one_tap_no_password'
  | 'auth.continue_apple'
  | 'auth.or'
  | 'auth.you'
  | 'auth.just_now'
  | 'auth.sessions_keep'
  | 'auth.streak_keep'
  | 'auth.session_count'
  | 'auth.sessions_count'
  | 'auth.local_only'
  | 'auth.email_address'
  | 'auth.send_link'
  | 'auth.save_with_email'
  | 'auth.enter_email'
  | 'auth.send_magic_link'
  | 'auth.sending_link'
  | 'auth.not_now'
  | 'auth.check_email'
  | 'auth.sent_link_to'
  | 'auth.something_went_wrong';

type LocaleTable = Record<RuntimePhraseKey, string>;

type ResolveSource = 'locale' | 'fallback_en';

export interface ResolvedPhrase {
  text: string;
  source: ResolveSource;
}

const EN: LocaleTable = {
  'session.ready_to_start': 'Ready to start?',
  'session.paused': 'Paused',
  'session.tap_enable_sound': 'Tap once to enable sound',
  'session.complete': 'Session complete',
  'instruction.inhale_slowly': 'Inhale slowly...',
  'instruction.inhale_again': 'Inhale again...',
  'instruction.exhale': 'Exhale...',
  'instruction.exhale_fully': 'Exhale fully...',
  'instruction.inhale': 'Inhale...',
  'instruction.hold_your_breath': 'Hold your breath...',
  'instruction.deep_breath_in': 'Deep breath in',
  'instruction.hold': 'Hold',
  'phase.ready': 'Ready',
  'phase.hold': 'Hold',
  'phase.inhale_again': 'Inhale Again',
  'phase.inhale': 'Inhale',
  'phase.exhale': 'Exhale',
  'protocol.power_breathe': 'Power breathe',
  'protocol.round_complete': 'Round {round} complete',
  'protocol.complete': 'Protocol complete!',
  'ui.power_breath': 'Power breath',
  'ui.round_of': 'Round {current} of {total}',
  'ui.breath_of': 'Breath {current} of {total}',
  'ui.end_hold_recovery': 'End Hold -> Recovery Breath',
  'ui.sound_hint_no_audio': 'If you do not hear any sound, make sure your phone is not on silent.',
  'ui.duration_sec': '{n}s',
  'ui.duration_min': '{n} min',
  'ui.settings': 'Settings',
  'ui.tap_to_pause': 'Tap to pause',
  'ui.safety': 'Safety',
  'ui.safety_disclaimer': 'Keep every breath comfortable. Stop if you feel dizzy or unwell. This app provides general breathing guidance, not medical advice.',
  'ui.close_settings': 'Close settings',
  'ui.toggle_theme': 'Toggle light or dark theme',
  'ui.session_duration_aria': 'Session duration {label}',
  'ui.speed_valuetext': '{n} times speed',
  'ui.language': 'Language',
  'ui.use_device_language': 'Use device language',
  'ui.quick_controls': 'Quick controls',
  'ui.sound': 'Sound',
  'ui.sound_preset_off': 'Off',
  'ui.sound_preset_chimes': 'Chimes',
  'ui.sound_preset_ambient': 'Ambient',
  'ui.sound_preset_deep': 'Deep',
  'ui.sound_desc_off': 'Visual only — silent session.',
  'ui.sound_desc_chimes': 'Gentle phase chimes only.',
  'ui.sound_desc_ambient': 'Warm ambient bed and phase cues.',
  'ui.sound_desc_deep': 'Ambient bed + binaural beats (best with headphones).',
  'ui.volume': 'Volume',
  'ui.previous_mode': 'Previous breathing mode',
  'ui.next_mode': 'Next breathing mode',
  'ui.pace': 'Pace',
  'ui.pace_easier': 'Easier',
  'ui.pace_standard': 'Standard',
  'ui.pace_deeper': 'Deeper',
  'ui.fine_tune': 'Fine-tune',
  'ui.calibrate_breath': 'Calibrate my breath',
  'ui.calibrate_title': 'Calibrate your pace',
  'ui.calibrate_instruction': 'Take a natural breath in, then press and hold while you comfortably exhale.',
  'ui.calibrate_hold_cta': 'Press & hold to exhale',
  'ui.calibrate_holding': 'Keep holding as you exhale...',
  'ui.calibrate_space_hint': 'Or hold Space',
  'ui.calibrate_too_short': 'Hold for at least 1.5s while you comfortably exhale.',
  'ui.calibrate_result_label': 'Comfortable exhale: {n}s',
  'ui.calibrate_apply': 'Apply pace',
  'ui.calibrate_try_again': 'Try again',
  'ui.calibrate_pause_first': 'Pause session to calibrate',
  'ui.back': 'Back',
  'ui.mode': 'Mode',
  'ui.system': 'System',
  'ui.sound_off': 'Sound Off',
  'ui.sound_on': 'Sound On',
  'ui.sound_pill_on': 'Sound on',
  'ui.sound_visual_only': 'Visual only · Muted',
  'ui.session_length': 'Session length',
  'ui.open': 'Open',
  'ui.pause_to_change': 'Pause to change the session length.',
  'ui.pause_session_to_switch': 'Pause the session to switch modes, adjust pacing, or change length.',
  'ui.binaural_beats': 'Binaural beats',
  'ui.alpha_waves': 'Alpha Waves (10Hz)',
  'ui.flow_state': 'Flow State',
  'ui.drone_synth': 'Drone Synth',
  'ui.audio_8d': '8D Audio',
  'ui.rounds': 'Rounds',
  'ui.breaths': 'Breaths',
  'ui.duration': 'Duration',
  'ui.beta_waves': 'Beta Waves ({n}Hz)',
  'ui.alertness': 'Alertness',
  'ui.delta_waves': 'Delta Waves ({n}Hz)',
  'ui.deep_sleep': 'Deep Sleep',
  'ui.pink_noise_rain': 'Pink Noise (Rain)',
  'ui.account_menu': 'Account menu',
  'ui.account': 'Account',
  'ui.your_practice': 'Your practice',
  'ui.delete_account_confirm': 'Permanently delete your account and all synced practice data? This cannot be undone.',
  'ui.delete_account_start_error': 'Could not start account deletion.',
  'ui.delete_account_check_email': 'Check your email to confirm permanent account deletion.',
  'ui.delete_account': 'Delete account',
  'ui.settings_description': 'Adjust modes, pacing, and personalization.',
  'ui.session': 'Session',
  'ui.on': 'On',
  'ui.off': 'Off',
  'ui.binaural_help': 'Best with headphones. Speakers mix both channels in air, which cancels the beat.',
  'ui.appearance': 'Appearance',
  'ui.auto_dark': 'Auto (Dark)',
  'ui.auto_light': 'Auto (Light)',
  'ui.dark': 'Dark',
  'ui.light': 'Light',
  'ui.following_device': 'Following your device preference.',
  'ui.pattern': 'Pattern',
  'ui.speed': 'Speed',
  'ui.speed_multiplier': '{n}×',
  'ui.seconds_per_phase': '{n}s per phase',
  'ui.breath_speed': 'Breath speed',
  'ui.ai_suggestion': 'AI Suggestion',
  'ui.pause_session': 'Pause Session',
  'ui.start_session': 'Start Session',
  'ui.sign_up': 'Sign up',
  'ui.sign_out': 'Sign out',
  'ui.match_system_default': 'Match system default',
  'ui.dismiss': 'Dismiss',
  'ui.close': 'Close',
  'ui.link': 'Link',
  'ui.copy': 'Copy',
  'ui.copied': 'Copied',
  'ui.embed_on_site': 'Embed on your site',
  'ui.copy_snippet': 'Copy snippet',
  'ui.browse_embeds': 'Browse all embeds →',
  'ui.change_language': 'Change language',
  'auth.create_free_account': 'Create a free account',
  'auth.save_progress': 'Save your progress',
  'auth.save_settings': 'Save settings across devices',
  'auth.sign_in_to_save': 'Sign in to save',
  'auth.save_progress_question': 'Save your progress?',
  'auth.sync_subtitle': 'Sync your breathing sessions and settings across devices.',
  'auth.save_and_sync': 'Save your progress and sync across devices.',
  'auth.nice_session': 'Nice session',
  'auth.minutes_of_calm': '{n} minutes of calm',
  'auth.total_minutes': '{n} min',
  'auth.of_breathing_logged': 'of breathing logged',
  'auth.continue_google': 'Continue with Google',
  'auth.one_tap_no_password': 'One tap. No password.',
  'auth.continue_apple': 'Continue with Apple',
  'auth.or': 'or',
  'auth.you': 'you',
  'auth.just_now': 'just now',
  'auth.sessions_keep': "That's {n} sessions of calm, keep it?",
  'auth.streak_keep': "That's a {n}-day streak, keep it?",
  'auth.session_count': '{n} session',
  'auth.sessions_count': '{n} sessions',
  'auth.local_only': 'Your progress is kept on this device only. A free account saves it on any screen.',
  'auth.email_address': 'Email address',
  'auth.send_link': 'Send link',
  'auth.save_with_email': 'or save with email',
  'auth.enter_email': 'Enter your email',
  'auth.send_magic_link': 'Send magic link',
  'auth.sending_link': 'Sending link...',
  'auth.not_now': 'Not now',
  'auth.check_email': 'Check your email',
  'auth.sent_link_to': 'We sent a sign-in link to',
  'auth.something_went_wrong': 'Something went wrong. Please try again.'
};

const NEUTRAL_FALLBACKS: Record<RuntimePhraseKey, string> = {
  'session.ready_to_start': '...',
  'session.paused': '...',
  'session.tap_enable_sound': '...',
  'session.complete': '...',
  'instruction.inhale_slowly': '...',
  'instruction.inhale_again': '...',
  'instruction.exhale': '...',
  'instruction.exhale_fully': '...',
  'instruction.inhale': '...',
  'instruction.hold_your_breath': '...',
  'instruction.deep_breath_in': '...',
  'instruction.hold': '...',
  'phase.ready': '...',
  'phase.hold': '...',
  'phase.inhale_again': '...',
  'phase.inhale': '...',
  'phase.exhale': '...',
  'protocol.power_breathe': '...',
  'protocol.round_complete': '...',
  'protocol.complete': '...',
  'ui.power_breath': '...',
  'ui.round_of': '...',
  'ui.breath_of': '...',
  'ui.end_hold_recovery': '...',
  'ui.sound_hint_no_audio': '...',
  'ui.duration_sec': '...',
  'ui.duration_min': '...',
  'ui.settings': '...',
  'ui.tap_to_pause': '...',
  'ui.safety': '...',
  'ui.safety_disclaimer': '...',
  'ui.close_settings': '...',
  'ui.toggle_theme': '...',
  'ui.session_duration_aria': '...',
  'ui.speed_valuetext': '...',
  'ui.language': '...',
  'ui.use_device_language': '...',
  'ui.quick_controls': '...',
  'ui.sound': '...',
  'ui.sound_preset_off': '...',
  'ui.sound_preset_chimes': '...',
  'ui.sound_preset_ambient': '...',
  'ui.sound_preset_deep': '...',
  'ui.sound_desc_off': '...',
  'ui.sound_desc_chimes': '...',
  'ui.sound_desc_ambient': '...',
  'ui.sound_desc_deep': '...',
  'ui.volume': '...',
  'ui.previous_mode': '...',
  'ui.next_mode': '...',
  'ui.pace': '...',
  'ui.pace_easier': '...',
  'ui.pace_standard': '...',
  'ui.pace_deeper': '...',
  'ui.fine_tune': '...',
  'ui.calibrate_breath': '...',
  'ui.calibrate_title': '...',
  'ui.calibrate_instruction': '...',
  'ui.calibrate_hold_cta': '...',
  'ui.calibrate_holding': '...',
  'ui.calibrate_space_hint': '...',
  'ui.calibrate_too_short': '...',
  'ui.calibrate_result_label': '...',
  'ui.calibrate_apply': '...',
  'ui.calibrate_try_again': '...',
  'ui.calibrate_pause_first': '...',
  'ui.back': '...',
  'ui.mode': '...',
  'ui.system': '...',
  'ui.sound_off': '...',
  'ui.sound_on': '...',
  'ui.sound_pill_on': '...',
  'ui.sound_visual_only': '...',
  'ui.session_length': '...',
  'ui.open': '...',
  'ui.pause_to_change': '...',
  'ui.pause_session_to_switch': '...',
  'ui.binaural_beats': '...',
  'ui.alpha_waves': '...',
  'ui.flow_state': '...',
  'ui.drone_synth': '...',
  'ui.audio_8d': '...',
  'ui.rounds': '...',
  'ui.breaths': '...',
  'ui.duration': '...',
  'ui.beta_waves': '...',
  'ui.alertness': '...',
  'ui.delta_waves': '...',
  'ui.deep_sleep': '...',
  'ui.pink_noise_rain': '...',
  'ui.account_menu': '...',
  'ui.account': '...',
  'ui.your_practice': '...',
  'ui.delete_account_confirm': '...',
  'ui.delete_account_start_error': '...',
  'ui.delete_account_check_email': '...',
  'ui.delete_account': '...',
  'ui.settings_description': '...',
  'ui.session': '...',
  'ui.on': '...',
  'ui.off': '...',
  'ui.binaural_help': '...',
  'ui.appearance': '...',
  'ui.auto_dark': '...',
  'ui.auto_light': '...',
  'ui.dark': '...',
  'ui.light': '...',
  'ui.following_device': '...',
  'ui.pattern': '...',
  'ui.speed': '...',
  'ui.speed_multiplier': '...',
  'ui.seconds_per_phase': '...',
  'ui.breath_speed': '...',
  'ui.ai_suggestion': '...',
  'ui.pause_session': '...',
  'ui.start_session': '...',
  'ui.sign_up': '...',
  'ui.sign_out': '...',
  'ui.match_system_default': '...',
  'ui.dismiss': '...',
  'ui.close': '...',
  'ui.link': '...',
  'ui.copy': '...',
  'ui.copied': '...',
  'ui.embed_on_site': '...',
  'ui.copy_snippet': '...',
  'ui.browse_embeds': '...',
  'ui.change_language': '...',
  'auth.create_free_account': '...',
  'auth.save_progress': '...',
  'auth.save_settings': '...',
  'auth.sign_in_to_save': '...',
  'auth.save_progress_question': '...',
  'auth.sync_subtitle': '...',
  'auth.save_and_sync': '...',
  'auth.nice_session': '...',
  'auth.minutes_of_calm': '...',
  'auth.total_minutes': '...',
  'auth.of_breathing_logged': '...',
  'auth.continue_google': '...',
  'auth.one_tap_no_password': '...',
  'auth.continue_apple': '...',
  'auth.or': '...',
  'auth.you': '...',
  'auth.just_now': '...',
  'auth.sessions_keep': '...',
  'auth.streak_keep': '...',
  'auth.session_count': '...',
  'auth.sessions_count': '...',
  'auth.local_only': '...',
  'auth.email_address': '...',
  'auth.send_link': '...',
  'auth.save_with_email': '...',
  'auth.enter_email': '...',
  'auth.send_magic_link': '...',
  'auth.sending_link': '...',
  'auth.not_now': '...',
  'auth.check_email': '...',
  'auth.sent_link_to': '...',
  'auth.something_went_wrong': '...'
};

const TEMPLATE_VAR_RE = /\{(\w+)\}/g;

const DEFAULT_MODE_LABELS: Record<ModeName, string> = {
  'Box Breathing': 'Box',
  '4-7-8 Relax': '4-7-8',
  'Coherent Breathing': 'Coherent',
  'Physiological Sigh': 'Sigh',
  'Wim Hof Breathing': 'Wim Hof',
  'Pursed Lip Breathing': 'Pursed',
  'Nadi Shodhana': 'Nadi',
  'Ujjayi Breathing': 'Ujjayi',
  'Belly Breathing': 'Belly',
  'Buteyko Breathing': 'Buteyko',
  'Tummo Breathing': 'Tummo',
  'Breath of Fire': 'Fire'
};

export interface RuntimePhraseBundle {
  readonly locale: string;
  readonly phrases: Readonly<LocaleTable>;
  readonly modeLabels: Readonly<Record<ModeName, string>>;
}

export const ENGLISH_RUNTIME_PHRASE_BUNDLE: RuntimePhraseBundle = {
  locale: 'en',
  phrases: EN,
  modeLabels: DEFAULT_MODE_LABELS,
};

const runtimeLocales = SUPPORTED_LOCALES.map(getLocaleConfig);
const legacyLocaleKeys = new Set([
  ...runtimeLocales.filter(({ source }) => source !== 'pipeline').map(({ language }) => language),
  'it',
]);
const pipelineLocaleKeys = new Map(
  runtimeLocales
    .filter(({ source }) => source === 'pipeline')
    .flatMap(({ id, routePrefix, code, htmlLang }) =>
      [id, routePrefix, code.toLowerCase(), htmlLang.toLowerCase()].map((key) => [key, id] as const)
    )
);

function applyTemplate(template: string, vars?: Record<string, string | number>): string {
  if (!vars) return template;
  return template.replace(TEMPLATE_VAR_RE, (_match, key: string) => String(vars[key] ?? ''));
}

export function normalizeRuntimeLocale(locale: string): string {
  const lower = locale.toLowerCase();
  const pipelineLocale = pipelineLocaleKeys.get(lower);
  if (pipelineLocale) return pipelineLocale;
  if (legacyLocaleKeys.has(lower)) return lower;

  const base = lower.split('-')[0];
  return legacyLocaleKeys.has(base) ? base : pipelineLocaleKeys.get(base) ?? 'en';
}

export function resolveRuntimeModeLabel(locale: string, mode: ModeName, bundle?: RuntimePhraseBundle): string {
  const normalized = normalizeRuntimeLocale(locale);
  return (bundle?.locale === normalized ? bundle.modeLabels : DEFAULT_MODE_LABELS)[mode];
}

export function detectRuntimeLocale(): string {
  if (typeof window !== 'undefined') {
    const mtLang = window.__MT_CONFIG__?.lang;
    if (mtLang) return normalizeRuntimeLocale(mtLang);

    const prefix = window.location.pathname.split('/')[1];
    if (pipelineLocaleKeys.has(prefix)) {
      return normalizeRuntimeLocale(prefix);
    }

    const match = window.location.pathname.match(/^\/([a-z]{2})(?:\/|$)/);
    if (match) return normalizeRuntimeLocale(match[1]);
  }
  if (typeof document !== 'undefined') {
    const htmlLang = document.documentElement.lang?.trim();
    if (htmlLang) return normalizeRuntimeLocale(htmlLang);
  }
  if (typeof navigator !== 'undefined') {
    const nav = navigator.language?.trim();
    if (nav) return normalizeRuntimeLocale(nav);
  }
  return 'en';
}

export function createRuntimePhraseResolver(locale: string, bundle?: RuntimePhraseBundle) {
  const normalized = normalizeRuntimeLocale(locale);
  const localeTable = bundle?.locale === normalized ? bundle.phrases : EN;

  const resolve = (key: RuntimePhraseKey, vars?: Record<string, string | number>): ResolvedPhrase => {
    const template = localeTable[key];
    if (template) {
      return { text: applyTemplate(template, vars), source: 'locale' };
    }
    return { text: applyTemplate(EN[key], vars), source: 'fallback_en' };
  };

  const neutral = (key: RuntimePhraseKey) => NEUTRAL_FALLBACKS[key];

  return {
    locale: normalized,
    resolve,
    neutral
  };
}
