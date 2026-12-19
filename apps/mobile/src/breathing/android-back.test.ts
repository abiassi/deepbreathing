import { describe, expect, it } from 'vitest';
import { androidBackAction } from './android-back';

const idle = {
  consentVisible: false,
  canDismissConsent: false,
  accountOpen: false,
  modesExpanded: false,
  summaryVisible: false,
  settingsOpen: false,
  running: false,
};

describe('Android Back', () => {
  it('lets Android leave idle and first-launch screens without recording consent', () => {
    expect(androidBackAction(idle)).toBe('system');
    const prompt = { ...idle, consentVisible: true, accountOpen: true };
    expect(androidBackAction(prompt)).toBe('system');
    expect(androidBackAction({ ...prompt, canDismissConsent: true })).toBe('close-privacy');
  });

  it('dismisses the topmost native surface first', () => {
    const summary = { ...idle, summaryVisible: true };
    const modes = { ...summary, modesExpanded: true };
    expect(androidBackAction({ ...modes, accountOpen: true })).toBe('close-account');
    expect(androidBackAction(modes)).toBe('collapse-modes');
    expect(androidBackAction(summary)).toBe('dismiss-summary');
  });

  it('closes settings before pausing and never resumes a paused session', () => {
    const active = { ...idle, running: true };
    expect(androidBackAction({ ...active, settingsOpen: true })).toBe('close-settings');
    expect(androidBackAction(active)).toBe('pause');
    expect(androidBackAction({ ...active, running: false })).toBe('system');
  });
});
