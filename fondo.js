/* Vídeo de fondo en bucle (desde el segundo 20) y contraseña de entrada. */
(function () {
  /* Los vídeos se reproducen uno tras otro y la secuencia vuelve a empezar. */
  var SEQ = [
    { id: '-UFxsloxapc', start: 20 },
    { id: 'iUmWdUgtVes', start: 15, end: 75 }
  ];
  var KEY = 'cena_pass';
  var root = document.documentElement;
  var $ = function (s) { return document.querySelector(s); };

  /* Promesa que se resuelve al desbloquear. Las páginas cargan datos cuando se cumple. */
  var resolveReady;
  window.CENA_READY = new Promise(function (r) { resolveReady = r; });
  window.CENA_PASS = '';
  window.CENA_UNLOCKED = false;

  /* ---------- vídeo ---------- */
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var bg = document.createElement('div'); bg.className = 'bg'; bg.setAttribute('aria-hidden', 'true');
  var box = document.createElement('div'); box.id = 'yt'; box.className = 'yt'; bg.appendChild(box);
  document.body.insertBefore(bg, document.body.firstChild);
  var snd = document.createElement('button'); snd.type = 'button'; snd.className = 'snd'; snd.hidden = true; snd.textContent = 'Activar sonido';
  document.body.appendChild(snd);

  var player = null, muted = true, idx = 0, fails = 0;
  function play(p) {
    var v = SEQ[idx], o = { videoId: v.id, startSeconds: v.start };
    if (v.end) o.endSeconds = v.end;
    p.loadVideoById(o);
  }
  function next(p) { idx = (idx + 1) % SEQ.length; play(p); }
  if (!reduce) {
    window.onYouTubeIframeAPIReady = function () {
      try {
        player = new YT.Player('yt', {
          videoId: SEQ[0].id,
          playerVars: { autoplay: 1, mute: 1, controls: 0, disablekb: 1, fs: 0, modestbranding: 1, rel: 0, playsinline: 1, iv_load_policy: 3, start: SEQ[0].start, origin: location.origin },
          events: {
            onReady: function (e) {
              e.target.mute(); play(e.target); snd.hidden = false;
              var fr = bg.querySelector('iframe'); if (fr) { fr.setAttribute('tabindex', '-1'); fr.setAttribute('aria-hidden', 'true'); }
            },
            onStateChange: function (e) {
              if (e.data === YT.PlayerState.PLAYING) fails = 0;
              if (e.data === YT.PlayerState.ENDED) next(e.target);
              if (e.data === YT.PlayerState.PAUSED) e.target.playVideo(); /* no se puede pausar */
            },
            onError: function (e) {
              fails++;
              if (fails >= SEQ.length) { bg.innerHTML = ''; snd.hidden = true; } else next(e.target);
            }
          }
        });
      } catch (err) {}
    };
    var tag = document.createElement('script'); tag.src = 'https://www.youtube.com/iframe_api'; document.head.appendChild(tag);
  }
  snd.addEventListener('click', function () {
    if (!player || !player.mute) return;
    muted = !muted;
    if (muted) player.mute(); else { player.unMute(); player.setVolume(60); player.playVideo(); }
    snd.textContent = muted ? 'Activar sonido' : 'Silenciar';
  });

  /* ---------- contraseña ---------- */
  function setMsg(t, cls) { var m = $('#gm'); m.textContent = t; m.className = 'msg' + (cls ? ' ' + cls : ''); }
  function check(pass) {
    return window.CENA.rpc('cena_acceso', { p_pass: pass }).then(function (ok) { return ok === true; });
  }
  function unlock(pass) {
    window.CENA_PASS = pass; window.CENA_UNLOCKED = true;
    try { localStorage.setItem(KEY, pass); } catch (e) {}
    root.classList.remove('locked');
    resolveReady();
  }
  window.CENA_LOCK = function () {
    window.CENA_UNLOCKED = false;
    try { localStorage.removeItem(KEY); } catch (e) {}
    root.classList.add('locked');
  };

  $('#gf').addEventListener('submit', function (e) {
    e.preventDefault();
    var pass = $('#gp').value.trim();
    if (!pass) { setMsg('Escribe la contraseña.', 'err'); return; }
    $('#gb').disabled = true; setMsg('Comprobando…', 'info');
    check(pass).then(function (ok) {
      if (ok) unlock(pass); else setMsg('Contraseña incorrecta.', 'err');
    }).catch(function () { setMsg('No se pudo comprobar. Inténtalo de nuevo.', 'err'); })
      .then(function () { $('#gb').disabled = false; });
  });

  var saved = ''; try { saved = localStorage.getItem(KEY) || ''; } catch (e) {}
  /* cena.js se carga después de este archivo: se comprueba la contraseña guardada cuando ya está listo. */
  function autoUnlock() {
    if (saved) check(saved).then(function (ok) { if (ok) unlock(saved); else window.CENA_LOCK(); }).catch(function () {});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', autoUnlock); else autoUnlock();
})();
