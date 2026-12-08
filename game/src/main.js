// Golden Boot Cup: boot and the one loop. Two ways in:
//  - no query: the app starts on the title screen and runs its own loop.
//  - ?shot=title|match|goal|final: stage that scene deterministically (see
//    shots.js), paint it twice and set window.__shotReady for a screenshot.
//    A headless run waits for __shotReady before capturing, so the frame is
//    always fully painted, never a half-loaded canvas.
//
// Any error while loading is written into the #status line as well as the
// console, so a headless screenshot run can see that the page failed instead
// of silently capturing a blank canvas.

import { SoccerApp } from './ui.js';
import { stageShot } from './shots.js';

const status = document.getElementById('status');
window.addEventListener('error', (event) => {
  const message = `Error: ${event.message} (${event.filename}:${event.lineno})`;
  if (status) status.textContent = message;
  // eslint-disable-next-line no-console
  console.error(message);
});
window.addEventListener('unhandledrejection', (event) => {
  const message = `Error: unhandled rejection: ${event.reason}`;
  if (status) status.textContent = message;
  // eslint-disable-next-line no-console
  console.error(message);
});

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const canvas = document.getElementById('game');
const app = new SoccerApp(canvas);

if (shot) {
  stageShot(app, shot);
} else {
  app.start();
}
