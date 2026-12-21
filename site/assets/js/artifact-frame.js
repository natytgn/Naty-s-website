// Runs inside artifact-frame.html. Waits for the page that embeds it to send the
// artifact's code, puts it in place, and reports the height so the frame fits.
(function () {
  var done = false;
  var paint = function (c) {
    if (!c) return;
    for (var k in c) if (/^[a-z]+$/.test(k) && /^[#(),.%\w\s-]*$/.test(String(c[k]))) document.documentElement.style.setProperty('--' + k, String(c[k]));
  };
  addEventListener('message', function (e) {
    if (e.source !== parent || !e.data) return;
    if (e.data.type === 'artifact-colours') return paint(e.data.colours);
    if (done || e.data.type !== 'artifact') return;
    done = true;
    paint(e.data.colours);
    var style = document.createElement('style');
    style.textContent = String(e.data.css || '');
    document.head.appendChild(style);
    document.body.innerHTML = String(e.data.html || '');
    if (e.data.js) {
      var s = document.createElement('script');
      s.textContent = String(e.data.js);
      document.body.appendChild(s);
    }
    var report = function () {
      parent.postMessage({ type: 'artifact-height', height: document.documentElement.scrollHeight }, '*');
    };
    report();
    if (window.ResizeObserver) new ResizeObserver(report).observe(document.body);
  });
})();
