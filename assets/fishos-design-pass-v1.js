/* FISH-090 design pass v1 — Rio the brown trout mascot in the brand slot.
   Presentation only: injects one decorative SVG; no data/handlers touched. */
(function () {
  var TROUT =
    '<svg viewBox="0 0 64 64" role="img" aria-label="Rio the brown trout">' +
    '<path d="M6 38c8-11 20-17 32-16 8 .6 14 4 20 10-6 6-12 10-20 11C26 44 14 45 6 38Z" fill="#b5762f"/>' +
    '<path d="M6 38c8-11 20-17 32-16 3 .2 6 1 9 2-4 8-12 13-22 14-7 .7-14 1-19 0Z" fill="#d99a45"/>' +
    '<path d="M8 37 2 28c5 1 9 4 11 8-2 4-6 7-11 8Z" fill="#8a5a24"/>' +
    '<path d="M26 24c2-5 7-8 12-8-1 5-4 9-8 11Z" fill="#8a5a24"/>' +
    '<path d="M30 42c1 5 5 8 10 9 0-5-2-9-6-11Z" fill="#a86e2c"/>' +
    '<circle cx="48" cy="33" r="3.2" fill="#14100a"/>' +
    '<circle cx="49.2" cy="31.8" r="1.1" fill="#f4e8c8"/>' +
    '<circle cx="24" cy="30" r="2" fill="#5c3d16"/><circle cx="33" cy="27" r="1.7" fill="#5c3d16"/>' +
    '<circle cx="38" cy="34" r="1.8" fill="#7a1f1f"/><circle cx="28" cy="36" r="1.6" fill="#7a1f1f"/>' +
    '<circle cx="18" cy="35" r="1.5" fill="#5c3d16"/><circle cx="43" cy="28" r="1.4" fill="#5c3d16"/>' +
    '<path d="M52 38c2 1 4 1 6 0" stroke="#5c3d16" stroke-width="1.6" fill="none" stroke-linecap="round"/>' +
    '</svg>';
  function mount() {
    var brand = document.querySelector('.brand');
    if (!brand || brand.querySelector('.rio-mascot')) return;
    var span = document.createElement('span');
    span.className = 'rio-mascot';
    span.innerHTML = TROUT;
    brand.prepend(span);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true });
  else mount();
  setTimeout(mount, 200);
})();
