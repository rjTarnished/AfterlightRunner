(function () {
  var loading = document.getElementById('loading');
  var message = document.getElementById('loading-message');
  var detail = document.getElementById('loading-detail');
  var retry = document.getElementById('loading-retry');
  var current = 'Starting the game engine';
  var finished = false;
  var android = location.hostname === '127.0.0.1' && location.port === '17642';
  function notifyNative(step) { if (android) console.info('Afterlight boot: ' + step); }
  var failed = false;
  var timer;

  function show(text, reason) {
    message.textContent = text;
    detail.textContent = reason;
    retry.hidden = false;
  }

  function stage(name) {
    if (finished || failed) return;
    current = name;
    notifyNative(name);
    message.textContent = 'Waking the city…';
    detail.textContent = current;
    retry.hidden = true;
    clearTimeout(timer);
    timer = setTimeout(function () {
      show('Still loading', current + ' is taking longer than expected.');
    }, 15000);
  }

  function fail(error) {
    if (finished || failed) return;
    failed = true;
    clearTimeout(timer);
    var reason = error && error.message ? error.message : String(error || 'Unknown error');
    notifyNative(current + ' - ' + reason.slice(0, 140));
    show('Afterlight could not start', current + ' — ' + reason.slice(0, 140));
  }

  window.afterlightBoot = {
    stage: stage,
    fail: fail,
    complete: function () {
      finished = true;
      notifyNative('Ready');
      clearTimeout(timer);
      loading.hidden = true;
    }
  };
  retry.addEventListener('click', function () { location.reload(); });
  window.addEventListener('error', function (event) {
    if (event.message) fail(event.error || event.message);
  });
  window.addEventListener('unhandledrejection', function (event) { fail(event.reason); });

  stage(current);
  var game = document.createElement('script');
  if (!('noModule' in game)) {
    fail('This WebView cannot run JavaScript modules. Update Android System WebView.');
    return;
  }
  game.type = 'module';
  game.src = 'src/game.js';
  game.onerror = function () { fail('The game module could not load.'); };
  document.head.appendChild(game);
}());
