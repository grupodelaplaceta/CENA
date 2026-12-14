/* Datos y cálculos compartidos por la landing y /compatibilidad. */
window.CENA = (function () {
  var DAYS = [
    { k: 'sab', dow: 'Sábado', short: 'Sáb', num: 19 },
    { k: 'dom', dow: 'Domingo', short: 'Dom', num: 20 },
    { k: 'lun', dow: 'Lunes', short: 'Lun', num: 21 },
    { k: 'mar', dow: 'Martes', short: 'Mar', num: 22 }
  ];

  /* Compra estimada (precios de Makro con IVA) y raciones de pica pica por persona. */
  function lines(n) {
    var up = function (x) { return Math.ceil(x - 1e-9); };
    return [
      { t: 'Croquetas de jamón, bolsa de 2 kg', q: up(n / 10), p: 4.94 },
      { t: 'Patatas fritas, bolsa de 400 g', q: up(n * 80 / 400), p: 3.29 },
      { t: 'Pizzas rectangulares de 1 kg', q: up(n * 300 / 1000), p: 6.88 },
      { t: 'Cóctel de frutas, lata de 2,65 kg', q: up(n * 140 / 1485), p: 8.09 }
    ];
  }
  function cost(n) { return lines(n).reduce(function (s, l) { return s + l.q * l.p; }, 0); }
  function pp(n) { return n > 0 ? cost(n) / n : 0; }
  function eur(x) { return x.toFixed(2).replace('.', ',') + ' €'; }

  /* Llamada a una función de Supabase (ver supabase.sql). */
  function rpc(fn, args) {
    var cfg = window.CENA_CONFIG || {};
    return fetch(cfg.url + '/rest/v1/rpc/' + fn, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: cfg.key },
      body: JSON.stringify(args || {})
    }).then(function (r) {
      if (r.ok) return r.status === 204 ? null : r.json();
      return r.json().catch(function () { return {}; }).then(function (e) {
        if (String(e.message || '').indexOf('no_autorizado') >= 0 && window.CENA_LOCK) window.CENA_LOCK();
        var err = new Error(e.message || 'error'); err.status = r.status; throw err;
      });
    });
  }

  function load() {
    return rpc('cena_list', { p_pass: window.CENA_PASS || '' }).then(function (rows) {
      return (rows || []).map(function (r) {
        return { name: r.name, kind: r.kind, by: r.invited_by || '', days: r.days || [], guests: r.guests };
      });
    });
  }

  /* Personas que vendrían un día: las que lo marcan más los invitados anunciados que aún no se han apuntado. */
  function forDay(people, k) {
    var yes = people.filter(function (p) { return (p.days || []).indexOf(k) >= 0; });
    var declared = 0, registeredGuests = 0;
    yes.forEach(function (p) {
      var g = parseInt(p.guests, 10); if (g > 0) declared += g;
      if (p.kind === 'invitado') registeredGuests++;
    });
    var pending = Math.max(0, declared - registeredGuests);
    var n = yes.length + pending;
    return { k: k, yes: yes, no: people.filter(function (p) { return yes.indexOf(p) < 0; }), count: yes.length, pending: pending, n: n, total: cost(n), pp: pp(n) };
  }

  function stats(people) {
    var days = DAYS.map(function (d) { var s = forDay(people, d.k); s.day = d; return s; });
    var max = Math.max.apply(null, days.map(function (d) { return d.count; }));
    var best = max > 0 ? days.filter(function (d) { return d.count === max; }) : [];
    return { days: days, max: max, best: best };
  }

  return { rpc: rpc, DAYS: DAYS, lines: lines, cost: cost, pp: pp, eur: eur, load: load, forDay: forDay, stats: stats };
})();
