/* FISH-090 design pass v1 — Rio the brown trout mascot in the brand slot.
   Owner Dec 18, 2026: "Yeah real copy forsure!" — real Rio rendering
   replaces the SVG. Primary source icons/icon-192.png (manual PNG upload
   still pending); onerror falls back to an embedded 128px WebP data URI
   (1528 bytes) so the real Rio shows either way. After the PNG
   upload lands, the file path serves it and the data URI is only a
   fallback. Presentation only; no data/handlers touched. */
(function () {
  var FALLBACK = 'data:image/webp;base64,UklGRvAFAABXRUJQVlA4IOQFAADQHACdASqAAIAAPmEskkckIiGhJxSZcIAMCWUDvZ31bikdGtaGf/7RXo/22O5J3o70VemDn2vSJERcrHo+prVTkxMnI0jyMahJCvYa+uN7ZREbc0HY24FVDQ9RSYHTk5mgXHaqFfIMjeb+CffJmGlih9gax+8/AHRiZodOMXY4QaH5EDKg2Eemf/lpo6Qm1fjlRJixQ4yOdpKMTyrcs8mlxzaJv6oTT6NFst8DqoZwxKrSoonmhHLThbnjBQIW+9GD1oJkfUfMpJAVgPYxONfrRcqJkuc82DP0F4XD9PyDxh9bGrpX73CqzG/6G5j7gAD+/QSMvSvwanWQW2A1uPBKU7amTPaV6yq9uP1nnrnqeV3TuAlE6o3nXuYz5MXzOWjnR3qg9Prjn4ED/gqV1ZAnp4zSVbU4BHf+rL/srlErcH0cRFiGQWNE77OevlJ5IjBNiXDqBHol8mlt8y95QqK/TJwZaI/2RVBo2vD+UpWvcKvvU4dpM1Q2z5LdYkpO55RQOKjF/H48Kn9RuS0u3yAYEQ83wuxjbDDDne4jsEcvC5pJdxK00AD9NoqUB2DqVQQFq14Bzn44h/SzJMzEcW+5gudkJCnJvq7ySv+eaOS53n9/JDvKYf/4xf69qKe5b/Q5lJdQ5EnCCbH/dJdDKUFVW1GvGZ+ucQW9tEiYPLcca90srokUW4pom8H14cKQsCphiK9siPMr4ZGGsG2ZoKJ1j8fag+EVK7WY7mo4BGAzCwL72GbEyKOHV7bv/tNlDplvVYz5fssDm9fxPJfq96RxWuVZ9G4IqL27m6T8vovpTU8CLEKVFRsMdzjpblPMaDvfpHaijIeFjzSCoNgDL91NdkT/isU0S4RnkdbR7KjMvhTggCMIiDQDL5m79DKHjPHQmcnHjemtq7fa42xK/zUYULaQ6lh1789+/JTHxeDNmi9xkJUHq/+Obi80XZC7kQWwajiqm1lT1CF1o+4UdGkB5RC4b8EzmbzqSUo493oowsHAhLtog98z92A6wsV12104LrFYnNZUfeTNrh8gqcKefoWBW9t6eZL+UGgpQe/amSNqfped8IZjzbDxfaMXoHHfhv4ZS5ChuD9dxmL+WDxVMvUnWPf1/ZeQO2xvEbjVMlGUZVQWB/vETJGqZa+EYUzjbnF78+R+ekJ7WNPz0c3YWapmagbjAEi/+kyPBpIetGZZEDmp1F+YuUD1i4nVsmwrXG40IBMwLhUbwy8Y+u+a2FfIn5ciaxj6So4hkQ0lGvwkCy99Cl83icGYPEQMb38zmiTACWmI0Op3bbWVmGyJdzZ+JlA/hYPDeEHi8F6nQsctQr5e3+oL1MYCmy/psfGxqzJsCR0PA1KBei50OkwUFNPu954KuLgCZ/NUKhnLjSWeFbxwr80iXE5uNGijM2jGYO4Zt+oLYOLIWjFw7PVR5T9L77Nl7jL/lPZXzxEtAZLUdhPwsziywbMwhf7awBSEKIgQzStHBp498DRHHEES9jxeUj3Tmr+/O/jSoAbjfgPAv/CyxZCiR0roZWKfnC4fbIOAIOUos/8+5qWbFJMrLQdso4pLqqMYb/+/8+gc54Ll2o3jGyQsQT5hu5VwZperQMFZIAnXK/UeEHDAKwvazgKDdTKV4yf5YkHHeqdjgwXaii02e4mss2KY/IYIH6GuD0RTZyXlYc9UbXt6hZGiFdcOp50jgD2xk+l1bgvBF1HHPFBvz7CrqGAxuMxw8qE8HvvZAF1wTyjPSWq4XcdTCwBXorZtR6gh3nq03tnhxxZirgmAU/mKA7hqWvnV7sTiszsr4WXIlfxqh89LTIctOR7GlFNcjvnHmJr0wmnHCnhdx2g/0TV+WtNHfNqjqtjFPngyU/YHdqRD3PVPX94NG8Fr8JhT9iGG+uJCJsgPTFIxpCgbReCKildKPuLJRtZr+tV8PC6AfiM46cROZUfXVvZE7VNRgO2ZErkKE8yt8C1D0ng9VgszMO6UfGca/dIllMDJhCLyw7ZjY9ALoZeKop3AAA==';
  function mount() {
    var brand = document.querySelector('.brand');
    if (!brand || brand.querySelector('.rio-mascot')) return;
    var span = document.createElement('span');
    span.className = 'rio-mascot';
    var img = document.createElement('img');
    img.alt = 'Rio the brown trout';
    img.width = 80; img.height = 40;
    img.onerror = function () { img.onerror = null; img.src = FALLBACK; };
    img.src = 'icons/icon-192.png';
    span.appendChild(img);
    brand.prepend(span);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true });
  else mount();
  setTimeout(mount, 200);
})();
