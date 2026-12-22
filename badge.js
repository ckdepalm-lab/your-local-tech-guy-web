/* "YLTG Web Baseline" badge, by Your Local Tech Guy.
   On a client's site: <script src="https://yourlocaltechguyaua.com/badge.js" data-site="ID" async></script>
   It shows green only while the last check passed and is recent, and only on that client's own domain. */
(function () {
  var MAX_AGE_DAYS = 35;
  var script = document.currentScript;
  if (!script) return;
  var base = new URL('.', script.src);
  var id = script.getAttribute('data-site');

  function current(site) {
    var age = (Date.now() - new Date(site.checkedAt).getTime()) / 86400000;
    return site.ok === true && age >= 0 && age <= MAX_AGE_DAYS && new Date(site.certExpires) > new Date();
  }

  // OWASP level: all ten recorded as passed (or not applicable) within the last 180 days.
  function owaspTested(site) {
    var o = site.owasp;
    if (!o || !Array.isArray(o.passed)) return false;
    var age = (Date.now() - new Date(o.testedOn).getTime()) / 86400000;
    for (var i = 1; i <= 10; i++) if (o.passed.indexOf('A' + (i < 10 ? '0' : '') + i) < 0) return false;
    return age >= 0 && age <= 180;
  }

  function draw(site, holder) {
    var good = current(site);
    var owasp = good && owaspTested(site);
    var colour = good ? '#7ed444' : '#9aa39c';
    var link = document.createElement('a');
    link.href = new URL('monitored.html?site=' + encodeURIComponent(id), base).href;
    link.target = '_blank';
    link.rel = 'noopener';
    link.setAttribute('style', 'display:inline-flex;align-items:center;gap:10px;padding:9px 15px 9px 11px;background:#0b130d;border:1px solid ' + colour +
      ';border-radius:12px;text-decoration:none;font-family:system-ui,Segoe UI,sans-serif;line-height:1.25;text-align:left');
    link.innerHTML = '<svg width="30" height="34" viewBox="0 0 30 34" aria-hidden="true"><path d="M15 1 2 6v10c0 8 5.500 14 13 17 7.500-3 13-9 13-17V6z" fill="' + colour + '"/>' +
      (good ? '<path d="m8.500 17 4.500 4.500 9-9.500" fill="none" stroke="#0b130d" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/>'
            : '<path d="M9 17h12" stroke="#0b130d" stroke-width="3.500" stroke-linecap="round"/>') + '</svg><span></span>';
    var text = link.lastChild;
    [[owasp ? 'Tested against' : good ? 'Compliant with' : 'Not currently verified', 'font-size:11px;color:#b9c4bb'],
     [owasp ? 'OWASP Top 10:2025' : 'YLTG Web Baseline', 'font-size:14px;font-weight:700;color:#fff'],
     ['Monitored by Your Local Tech Guy', 'font-size:10px;color:#b9c4bb']].forEach(function (line) {
      var row = document.createElement('span');
      row.textContent = line[0];
      row.setAttribute('style', 'display:block;' + line[1]);
      text.appendChild(row);
    });
    // data-style="quiet": no box, small, takes the page's own text colour until you hover.
    if (script.getAttribute('data-style') === 'quiet') {
      link.style.cssText += ';background:none;border:0;padding:0;gap:7px;color:inherit;opacity:.55';
      var shield = link.firstChild;
      shield.setAttribute('width', '18');
      shield.setAttribute('height', '20');
      shield.firstChild.setAttribute('fill', 'currentColor');
      if (shield.lastChild !== shield.firstChild) shield.lastChild.style.stroke = '#7ed444';
      Array.prototype.forEach.call(text.children, function (row, i) {
        row.style.color = 'inherit';
        row.style.fontSize = i === 1 ? '11px' : '9px';
        if (i === 2) row.style.display = 'none';         // the check page says who monitors it
      });
      link.title = 'Monitored by Your Local Tech Guy';
      link.onmouseenter = function () { link.style.opacity = '1'; };
      link.onmouseleave = function () { link.style.opacity = '.55'; };
    }
    holder.appendChild(link);
  }

  fetch(new URL('badge-sites.json', base), { cache: 'no-cache' })
    .then(function (r) { return r.json(); })
    .then(function (sites) {
      var site = sites[id];
      if (!site) return;
      var host = location.hostname;
      var allowed = host === site.domain || host === 'www.' + site.domain || host === base.hostname;
      if (!allowed) return;                              // copied onto someone else's site
      var holder = document.createElement('span');
      script.parentNode.insertBefore(holder, script);
      draw(site, holder);
    })
    .catch(function () {});                              // never break the client's page
})();
