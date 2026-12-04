(function () {
  var trustedEmbedders = ['https://plovatto.dev'];
  var ancestors = window.location.ancestorOrigins;
  var embeddedByTrusted =
    !!ancestors &&
    ancestors.length > 0 &&
    Array.prototype.every.call(ancestors, function (origin) {
      return trustedEmbedders.indexOf(origin) !== -1;
    });
  if (window.top !== window.self && !embeddedByTrusted) {
    document.documentElement.style.display = 'none';
    try {
      window.top.location = window.location.href;
    } catch {}
  }
  var preference;
  try {
    preference = localStorage.getItem('saudemais:v1:theme');
  } catch {
    preference = null;
  }
  var dark =
    preference === 'dark' || (preference === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
})();
