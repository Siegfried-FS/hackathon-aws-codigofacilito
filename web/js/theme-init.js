// Runs before first paint to avoid a flash of the wrong palette.
(function () {
  var t = 'naranja';
  try { t = localStorage.getItem('arcade-theme') || t; } catch (e) { /* private mode */ }
  if (t !== 'naranja' && t !== 'claro') t = 'naranja'; // the old dark palette was removed
  document.documentElement.setAttribute('data-theme', t);
})();
