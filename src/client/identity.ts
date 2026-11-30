import { context } from '@devvit/web/client';

const KEY = 'scam-or-legit:device-id';

const deviceId = (): string => {
  try {
    const existing = window.localStorage.getItem(KEY);
    if (existing) {
      return existing;
    }
    const fresh = `dev${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(KEY, fresh);
    return fresh;
  } catch {
    return `dev${Math.random().toString(36).slice(2, 10)}`;
  }
};

// The Reddit page always knows the viewer. The app server only sees the session
// when cookies reach the webview, so the handle travels along as a fallback.
export const playerId = (): string => context.username ?? deviceId();
