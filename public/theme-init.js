(function () {
  try {
    var t = localStorage.getItem('odv:theme');
    if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t);
  } catch {}
})();
