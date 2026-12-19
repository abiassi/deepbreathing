export type BreathingBackRequest = { id: number; action: 'close-settings' | 'pause' };

interface BackState {
  consentVisible: boolean;
  canDismissConsent: boolean;
  accountOpen: boolean;
  modesExpanded: boolean;
  summaryVisible: boolean;
  settingsOpen: boolean;
  running: boolean;
}

export function androidBackAction(state: BackState) {
  // Leaving the first-launch prompt must never record a consent decision.
  if (state.consentVisible) return state.canDismissConsent ? 'close-privacy' : 'system';
  if (state.accountOpen) return 'close-account';
  if (state.modesExpanded) return 'collapse-modes';
  if (state.summaryVisible) return 'dismiss-summary';
  if (state.settingsOpen) return 'close-settings';
  if (state.running) return 'pause';
  return 'system';
}
