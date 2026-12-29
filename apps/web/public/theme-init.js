// Apply the saved theme before first paint (no flash of the wrong theme).
// Loaded as an external same-origin script so the console can run under a strict script-src 'self' CSP.
(function () {
  try {
    var saved = localStorage.getItem('erpkae-theme');
    var mode = saved === 'light' || saved === 'dark' || saved === 'system' ? saved : 'system';
    var dark =
      mode === 'dark' ||
      (mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  } catch {
    document.documentElement.dataset.theme = 'light';
  }
})();
