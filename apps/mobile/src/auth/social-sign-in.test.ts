import { afterEach, describe, expect, it, vi } from 'vitest';
import { canSignInWithApple, signInWithGoogle } from './social-sign-in';

const mocks = vi.hoisted(() => ({
  isAvailableAsync: vi.fn(),
  social: vi.fn(),
  getSession: vi.fn(),
}));

vi.mock('expo-apple-authentication', () => ({ isAvailableAsync: mocks.isAvailableAsync }));
vi.mock('./auth-client', () => ({
  authClient: { signIn: { social: mocks.social }, getSession: mocks.getSession },
}));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetAllMocks();
});

describe('native sign-in', () => {
  it('hides Apple on Android without probing an iOS API', async () => {
    vi.stubEnv('EXPO_OS', 'android');
    expect(await canSignInWithApple()).toBe(false);
    expect(mocks.isAvailableAsync).not.toHaveBeenCalled();
  });

  it('shows Apple only on supported iOS devices', async () => {
    vi.stubEnv('EXPO_OS', 'ios');
    mocks.isAvailableAsync.mockResolvedValueOnce(true).mockRejectedValueOnce(new Error());
    expect(await canSignInWithApple()).toBe(true);
    expect(await canSignInWithApple()).toBe(false);
  });

  it('uses the root callback and confirms Google sign-in with a session', async () => {
    mocks.social.mockResolvedValue({ data: { redirect: true }, error: null });
    mocks.getSession.mockResolvedValue({ data: { user: { id: 'user-id' } }, error: null });
    expect(await signInWithGoogle()).toBe('authenticated');
    expect(mocks.social).toHaveBeenCalledWith({ provider: 'google', callbackURL: '/' });
  });

  it('keeps the sheet open when the browser returned without a session', async () => {
    mocks.social.mockResolvedValue({ data: { redirect: true }, error: null });
    mocks.getSession.mockResolvedValue({ data: null, error: null });
    expect(await signInWithGoogle()).toBe('dismissed');
  });

  it('reports a rejected login without looking up a session', async () => {
    mocks.social.mockResolvedValue({ error: { status: 400 } });
    expect(await signInWithGoogle()).toBe('failed');
    expect(mocks.getSession).not.toHaveBeenCalled();
  });
});
