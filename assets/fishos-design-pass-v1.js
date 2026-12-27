/* The brand and species library share the first left-facing trout. */
(function () {
  var RIO_A = 'icons/brown-trout.png';
  function mount() {
    var brand = document.querySelector('.brand');
    if (!brand || brand.querySelector('.rio-mascot')) return;
    var span = document.createElement('span');
    span.className = 'rio-mascot';
    var img = document.createElement('img');
    img.alt = 'Rio the brown trout';
    img.width = 80; img.height = 40;
    img.src = RIO_A;
    span.appendChild(img);
    brand.prepend(span);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true });
  else mount();
  setTimeout(mount, 200);
})();
