(function () {
  var languages =
    navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language];
  var language = 'en';
  for (var index = 0; index < languages.length; index += 1) {
    var base = String(languages[index]).toLowerCase().split('-')[0];
    if (base === 'pt' || base === 'en') {
      language = base;
      break;
    }
  }
  var link = document.querySelector('link[rel="manifest"]');
  if (link) link.href = language === 'pt' ? '/site.webmanifest' : '/en/site.webmanifest';
})();
