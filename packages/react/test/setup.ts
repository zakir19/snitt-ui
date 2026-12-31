import { afterAll, afterEach } from 'vitest';
import { cleanup } from 'vitest-browser-react';
import './test.css';

afterEach(() => {
  document.documentElement.className = '';
  document.documentElement.removeAttribute('dir');
  document.documentElement.removeAttribute('style');
});

// The page of a finished file stays open until the next one needs it. Whatever
// was last on it would keep its timers and animations going all that time.
afterAll(async () => {
  await cleanup();
  document.body.replaceChildren();
});
