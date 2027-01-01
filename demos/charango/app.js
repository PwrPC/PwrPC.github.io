const $ = s => document.querySelector(s);
const NS = 'http://www.w3.org/2000/svg';

/* Afinación del charango, de la quinta orden a la primera: sol, do, mi, la, mi. Cada orden tiene dos cuerdas. */
const ORDENES = [[67, 67], [72, 72], [76, 64], [69, 69], [76, 76]];
const ACORDES = { Lam: [2, 0, 0, 0, 0], Do: [0, 0, 0, 3, 0], Fa: [2, 0, 1, 0, 1], Sol: [0, 2, 3, 2, 3], Mi7: [1, 2, 0, 2, 0] };
const X0 = 262, X1 = 1043, LARGO = 640 * 1.02;
const Y = i => 172 + i * 14;
const traste = n => n === 0 ? X0 : X0 + LARGO * (1 - 2 ** (-n / 12));
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
let acorde = 'Lam';

const crear = (tipo, padre, attrs = {}) => { const e = document.createElementNS(NS, tipo); for (const k in attrs) e.setAttribute(k, attrs[k]); padre.append(e); return e; };
const cuerdas = ORDENES.map((_, i) => ({ fuerza: 0, inicio: 0, sombra: crear('path', $('#cuerdas'), { class: 'sombra' }), trazos: [crear('path', $('#cuerdas')), crear('path', $('#cuerdas'))], dedo: crear('circle', $('#dedos'), { cy: Y(i), r: 8 }) }));
function dibujar(i, desvio = 0) {
  const c = cuerdas[i], y = Y(i), x = traste(ACORDES[acorde][i]);
  const linea = (y, d) => `M150 ${200 + (y - 200) * .9}L${x} ${y}Q${(x + X1) / 2} ${y + d} ${X1} ${y}`;
  c.sombra.setAttribute('d', linea(y + 5, desvio));
  c.trazos[0].setAttribute('d', linea(y - 1.8, desvio));
  c.trazos[1].setAttribute('d', linea(y + 1.8, -desvio * .8));
}
let animando = false;
function vibrar(ahora) {
  let sigue = false;
  cuerdas.forEach((c, i) => {
    if (!c.fuerza) return;
    const t = (ahora - c.inicio) / 1000, a = c.fuerza * Math.exp(-t * 3.2);
    if (a < .3) { c.fuerza = 0; dibujar(i); } else { sigue = true; dibujar(i, Math.sin(t * (95 + i * 11)) * a); }
  });
  animando = sigue;
  if (sigue) requestAnimationFrame(vibrar);
}

/* Sonido: cuerda pulsada con el método de Karplus y Strong. No usa grabaciones. */
let audio, salida;
const notas = new Map();
function encender() {
  if (!audio) {
    audio = new AudioContext();
    salida = audio.createDynamicsCompressor();
    const caja = audio.createBiquadFilter();
    Object.assign(caja, { type: 'peaking' });
    caja.frequency.value = 520; caja.gain.value = 5; caja.Q.value = .9;
    caja.connect(salida).connect(audio.destination);
    audio.entrada = caja;
  }
  if (audio.state === 'suspended') audio.resume();
}
function nota(midi) {
  if (!notas.has(midi)) {
    const hz = 440 * 2 ** ((midi - 69) / 12), sr = audio.sampleRate, n = Math.floor(sr * 1.8);
    const buffer = audio.createBuffer(1, n, sr), datos = buffer.getChannelData(0);
    // La espera incluye una fracción de muestra para que la nota no salga desafinada.
    const periodo = sr / hz - .5, N = Math.floor(periodo), f = periodo - N, anillo = new Float32Array(N + 1);
    let antes = 0;
    for (let i = 0; i <= N; i++) { antes = antes * .35 + (Math.random() * 2 - 1) * .65; anillo[i] = antes; }
    let p = 0, previa = 0;
    for (let i = 0; i < n; i++) {
      const a = anillo[p], b = anillo[(p + 1) % (N + 1)];
      const v = a * f + b * (1 - f);
      datos[i] = v * Math.min(1, (n - i) / 2000);
      anillo[p] = (v + previa) * .5 * .9965;
      previa = v;
      p = (p + 1) % (N + 1);
    }
    notas.set(midi, buffer);
  }
  return notas.get(midi);
}
function pulsar(i, cuando = 0, volumen = .5) {
  encender();
  ORDENES[i].forEach((base, k) => {
    const fuente = audio.createBufferSource(), g = audio.createGain();
    fuente.buffer = nota(base + ACORDES[acorde][i]);
    fuente.detune.value = k ? 5 : -3;
    g.gain.value = volumen * (k ? .75 : 1);
    fuente.connect(g).connect(audio.entrada);
    fuente.start(audio.currentTime + cuando + k * .006);
  });
  if (quieto) return;
  setTimeout(() => {
    cuerdas[i].fuerza = 11 * volumen + 3;
    cuerdas[i].inicio = performance.now();
    if (!animando) { animando = true; requestAnimationFrame(vibrar); }
  }, cuando * 1000);
}
function rasguear(abajo = true, volumen = .5) {
  ORDENES.forEach((_, k) => pulsar(abajo ? k : 4 - k, k * .017, volumen));
}
function elegir(nombre) {
  acorde = nombre;
  document.querySelectorAll('[data-acorde]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.acorde === nombre)));
  cuerdas.forEach((c, i) => {
    const n = ACORDES[nombre][i];
    c.dedo.setAttribute('cx', n ? (traste(n - 1) + traste(n)) / 2 : X0);
    c.dedo.setAttribute('opacity', n ? 1 : 0);
    dibujar(i);
  });
}
elegir('Lam');

/* Puntero: suena cada cuerda que se cruza. */
const lienzo = $('#instrumento svg');
let ultimaY = null;
const alSVG = e => new DOMPoint(e.clientX, e.clientY).matrixTransform(lienzo.getScreenCTM().inverse());
lienzo.addEventListener('pointerdown', e => {
  encender();
  const { x, y } = alSVG(e);
  ultimaY = y;
  const i = Math.round((y - Y(0)) / 14);
  if (i >= 0 && i < 5 && x > X0) pulsar(i);
  else if (x > 654) rasguear();
});
lienzo.addEventListener('pointermove', e => {
  const { x, y } = alSVG(e);
  if (audio && ultimaY !== null && x > X0 && x < X1) ORDENES.forEach((_, i) => { if ((ultimaY - Y(i)) * (y - Y(i)) < 0) pulsar(i, 0, .4); });
  ultimaY = y;
});
lienzo.addEventListener('pointerleave', () => { ultimaY = null; });
document.querySelectorAll('[data-acorde]').forEach(b => b.addEventListener('click', () => { parar(); elegir(b.dataset.acorde); rasguear(); }));
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input')) return;
  const nombre = Object.keys(ACORDES)[Number(e.key) - 1];
  if (nombre) { parar(); elegir(nombre); rasguear(); }
  else if (e.key === ' ' && !e.target.closest('button, a') && lienzo.getBoundingClientRect().bottom > 0) { e.preventDefault(); rasguear(); }
});

/* Huayño: una corchea y dos semicorcheas por tiempo. */
const VUELTA = ['Lam', 'Lam', 'Fa', 'Do', 'Do', 'Sol', 'Mi7', 'Lam'];
let reloj = null;
function parar() {
  clearInterval(reloj);
  reloj = null;
  $('#tocar').textContent = 'Tocar un huayño';
}
$('#tocar').addEventListener('click', () => {
  if (reloj) { parar(); return; }
  encender();
  let paso = 0;
  const tiempo = () => {
    const compas = Math.floor(paso / 8);
    if (compas === VUELTA.length * 2) { elegir('Lam'); rasguear(true, .6); parar(); return; }
    if (paso % 8 === 0) elegir(VUELTA[compas % VUELTA.length]);
    const k = paso % 4;
    if (k === 0) rasguear(true, .55); else if (k === 2) rasguear(true, .32); else if (k === 3) rasguear(false, .38);
    paso++;
  };
  tiempo();
  reloj = setInterval(tiempo, 145);
  $('#tocar').textContent = 'Parar';
});
document.addEventListener('visibilitychange', () => { if (document.hidden) parar(); });

/* Fechas de muestra: siempre caen en los próximos fines de semana. */
const LUGARES = [['Peña La Clavija', 'Cochabamba', 'Entrada Bs 40'], ['Patio de los Naranjos', 'Sucre', 'Entrada libre'], ['Teatro del Cerro', 'Potosí', 'Entrada Bs 60'], ['Encuentro de charanguistas', 'Aiquile', 'Entrada libre']];
const formato = new Intl.DateTimeFormat('es-BO', { weekday: 'short', day: 'numeric', month: 'long' });
const hoy = new Date();
$('#fechas').append(...LUGARES.map(([lugar, ciudad, entrada], i) => {
  const f = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + ((6 - hoy.getDay() + 7) % 7 || 7) + i * 14);
  const li = document.createElement('li'), t = document.createElement('time'), n = document.createElement('strong'), p = document.createElement('span');
  t.dateTime = `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}`;
  t.textContent = formato.format(f);
  n.textContent = `${lugar}, ${ciudad}`;
  p.textContent = entrada;
  li.append(t, n, p);
  return li;
}));

/* Clases */
const clase = $('#clase');
function redactar() {
  const d = new FormData(clase);
  $('#mensaje').textContent = `Hola, Wara. Quiero clases ${d.get('modo')} (Bs ${clase.querySelector('[name=modo]:checked').dataset.precio} la hora). Te cuento que ${d.get('nivel')}.`;
  $('#copiado').textContent = '';
}
clase.addEventListener('change', redactar);
clase.addEventListener('submit', async e => {
  e.preventDefault();
  try { await navigator.clipboard.writeText($('#mensaje').textContent); $('#copiado').textContent = 'Mensaje copiado.'; } catch { $('#copiado').textContent = 'Tu navegador no dejó copiar. Selecciona el texto y cópialo a mano.'; }
});
redactar();
