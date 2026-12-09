/* =========================================================
   Calendario del curso (página Horarios y tarifas)

   Las FECHAS no están aquí: viven en clases.html, dentro de
   <script type="application/json" id="calendario-datos">, para
   poder cambiarlas sin tocar este archivo.
   Este script solo dibuja el mes y la lista de debajo.
   ========================================================= */
(function () {
  var raiz = document.getElementById('calendario');
  var fuente = document.getElementById('calendario-datos');
  if (!raiz || !fuente) return;

  var datos;
  try { datos = JSON.parse(fuente.textContent); } catch (e) { return; }

  var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio',
    'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  var MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  var DIAS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

  function fecha(txt) { var p = txt.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function clave(d) { return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }
  function corta(d) { return d.getDate() + ' ' + MESES_CORTOS[d.getMonth()]; }

  // Cada entrada: { tipo, desde, hasta, nombre, enlace }
  var eventos = (datos.festivos || []).map(function (f) {
    return { tipo: 'festivo', desde: fecha(f.desde), hasta: fecha(f.hasta || f.desde), nombre: f.nombre };
  }).concat((datos.clase || []).map(function (c) {
    return { tipo: 'clase', desde: fecha(c.desde), hasta: fecha(c.hasta || c.desde), nombre: c.nombre };
  })).concat((datos.talleres || []).map(function (t) {
    return { tipo: 'taller', desde: fecha(t.fecha), hasta: fecha(t.fecha), nombre: t.nombre, enlace: t.enlace, horario: t.horario };
  }));

  // Qué hay cada día (para pintar la cuadrícula)
  var porDia = {};
  eventos.forEach(function (ev) {
    for (var d = new Date(ev.desde); d <= ev.hasta; d.setDate(d.getDate() + 1)) {
      (porDia[clave(d)] = porDia[clave(d)] || []).push(ev);
    }
  });

  var inicio = fecha(datos.desde);
  var fin = fecha(datos.hasta);
  var hoy = new Date();
  var actual = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
  if (actual < inicio) actual = new Date(inicio.getFullYear(), inicio.getMonth(), 1);
  if (actual > fin) actual = new Date(fin.getFullYear(), fin.getMonth(), 1);

  var titulo = raiz.querySelector('.calendario__mes');
  var rejilla = raiz.querySelector('.calendario__rejilla');
  var lista = raiz.querySelector('.calendario__lista');
  var antes = raiz.querySelector('[data-cal="antes"]');
  var despues = raiz.querySelector('[data-cal="despues"]');

  function pintar() {
    var y = actual.getFullYear(), m = actual.getMonth();
    titulo.textContent = MESES[m] + ' ' + y;
    antes.disabled = new Date(y, m, 1) <= new Date(inicio.getFullYear(), inicio.getMonth(), 1);
    despues.disabled = new Date(y, m, 1) >= new Date(fin.getFullYear(), fin.getMonth(), 1);

    // --- Cuadrícula -------------------------------------------------
    var html = DIAS.map(function (d) { return '<span class="calendario__dia-semana">' + d + '</span>'; }).join('');
    var hueco = (new Date(y, m, 1).getDay() + 6) % 7; // lunes primero
    for (var i = 0; i < hueco; i++) html += '<span class="calendario__celda calendario__celda--vacia"></span>';
    var ultimo = new Date(y, m + 1, 0).getDate();
    var hoyClave = clave(hoy);
    for (var dia = 1; dia <= ultimo; dia++) {
      var d = new Date(y, m, dia);
      var evs = porDia[clave(d)] || [];
      var clases = ['calendario__celda'];
      var finde = d.getDay() === 0 || d.getDay() === 6;
      if (finde) clases.push('calendario__celda--finde');
      // Los fines de semana se dejan normales aunque caigan en vacaciones
      if (!finde && evs.some(function (e) { return e.tipo === 'festivo'; })) clases.push('calendario__celda--festivo');
      if (evs.some(function (e) { return e.tipo === 'clase'; })) clases.push('calendario__celda--clase');
      var taller = evs.filter(function (e) { return e.tipo === 'taller'; })[0];
      if (taller) clases.push('calendario__celda--taller');
      if (clave(d) === hoyClave) clases.push('calendario__celda--hoy');
      var titulos = evs.map(function (e) { return e.nombre; }).join(' · ');
      var dentro = '<span class="calendario__num">' + dia + '</span>';
      if (taller && taller.enlace) {
        html += '<a class="' + clases.join(' ') + '" href="' + taller.enlace + '" title="' + titulos + '">' + dentro + '</a>';
      } else {
        html += '<span class="' + clases.join(' ') + '"' + (titulos ? ' title="' + titulos + '"' : '') + '>' + dentro + '</span>';
      }
    }
    rejilla.innerHTML = html;

    // --- Lista del mes (lo que lee también un lector de pantalla) ----
    var primero = new Date(y, m, 1), ultimoDia = new Date(y, m, ultimo);
    var delMes = eventos.filter(function (e) { return e.desde <= ultimoDia && e.hasta >= primero; })
      .sort(function (a, b) { return a.desde - b.desde; });
    if (!delMes.length) {
      lista.innerHTML = '<li class="calendario__nada">Este mes hay clase todos los d&#237;as de su horario.</li>';
      return;
    }
    lista.innerHTML = delMes.map(function (e) {
      var cuando = clave(e.desde) === clave(e.hasta) ? corta(e.desde) : corta(e.desde) + ' &#8211; ' + corta(e.hasta);
      var que = e.tipo === 'festivo' ? 'Sin clase'
        : e.tipo === 'clase' ? 'Clase en su horario habitual, aunque no haya cole'
        : 'Taller especial' + (e.horario ? ' &#183; ' + e.horario : '');
      var nombre = e.enlace ? '<a href="' + e.enlace + '">' + e.nombre + '</a>' : e.nombre;
      return '<li class="calendario__item calendario__item--' + e.tipo + '">' +
        '<span class="calendario__cuando">' + cuando + '</span>' +
        '<span class="calendario__nombre">' + nombre + '</span>' +
        '<span class="calendario__que">' + que + '</span></li>';
    }).join('');
  }

  antes.addEventListener('click', function () { actual = new Date(actual.getFullYear(), actual.getMonth() - 1, 1); pintar(); });
  despues.addEventListener('click', function () { actual = new Date(actual.getFullYear(), actual.getMonth() + 1, 1); pintar(); });
  pintar();
})();
