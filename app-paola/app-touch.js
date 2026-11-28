/* App gestures: keep scrolling and controls; never magnify the page. */
(function () {
  'use strict';
  const interactive = 'input,textarea,select,button,a,[role="button"],[contenteditable="true"],.house-drag-handle';
  const stop = e => { if (e.cancelable) e.preventDefault(); };
  document.addEventListener('gesturestart', stop, { passive: false });
  document.addEventListener('gesturechange', stop, { passive: false });
  document.addEventListener('touchmove', e => {
    if (e.touches && e.touches.length > 1) stop(e);
  }, { passive: false });
  let start = null, last = null;
  document.addEventListener('touchstart', e => {
    const t = e.touches && e.touches[0];
    start = e.touches && e.touches.length === 1 ? { x: t.clientX, y: t.clientY, at: e.timeStamp } : null;
  }, { passive: true });
  document.addEventListener('touchend', e => {
    const t = e.changedTouches && e.changedTouches[0];
    const moved = !start || !t || Math.hypot(t.clientX - start.x, t.clientY - start.y) > 12;
    const control = e.target.closest && e.target.closest(interactive);
    if (moved || control || e.timeStamp - start.at > 350 || (e.touches && e.touches.length)) { last = null; start = null; return; }
    if (last && e.timeStamp - last.at < 320 && Math.hypot(t.clientX - last.x, t.clientY - last.y) < 24) stop(e);
    last = { x: t.clientX, y: t.clientY, at: e.timeStamp };
    start = null;
  }, { passive: false });
  document.addEventListener('touchcancel', () => { start = null; last = null; }, { passive: true });
})();
