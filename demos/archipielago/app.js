const $ = s => document.querySelector(s);
const num = n => n.toLocaleString('es-BO', { useGrouping: 'always' });

/* Altímetro: la altura baja a medida que se recorre el menú. */
const estratos = [...document.querySelectorAll('.estrato')];
const alti = $('#altimetro');
const claros = ['lago', 'vina', 'yungas', 'amazonia'];
let pendiente = false;
function medir() {
  pendiente = false;
  const linea = innerHeight - 40;
  const i = estratos.findIndex(e => { const c = e.getBoundingClientRect(); return c.top <= linea && c.bottom > linea; });
  alti.classList.toggle('visible', i >= 0);
  if (i < 0) return;
  const c = estratos[i].getBoundingClientRect();
  const aqui = Number(estratos[i].dataset.altura);
  const sigue = Number(estratos[i + 1]?.dataset.altura ?? aqui);
  // Hasta el centro del estrato, su altura exacta; después empieza la bajada.
  const centro = (innerHeight / 2 - c.top) / c.height;
  const avance = Math.max(0, Math.min(1, (centro - .55) / .45));
  alti.textContent = `${num(Math.round((aqui + (sigue - aqui) * avance) / 10) * 10)} m`;
  const claro = claros.some(k => estratos[i].classList.contains(k));
  alti.classList.toggle('claro', claro);
  alti.classList.toggle('oscuro', !claro);
}
const pedir = () => { if (!pendiente) { pendiente = true; requestAnimationFrame(medir); } };
addEventListener('scroll', pedir, { passive: true });
addEventListener('resize', pedir);
medir();

/* Reserva */
const MENU = 890;
const dias = [];
for (let d = new Date(), i = 1; dias.length < 10; i++) {
  const f = new Date(d.getFullYear(), d.getMonth(), d.getDate() + i);
  if (f.getDay() !== 0 && f.getDay() !== 1) dias.push(f);
}
const corto = new Intl.DateTimeFormat('es-BO', { weekday: 'short' });
const mes = new Intl.DateTimeFormat('es-BO', { month: 'short' });
const largo = new Intl.DateTimeFormat('es-BO', { weekday: 'long', day: 'numeric', month: 'long' });
dias.forEach((f, i) => {
  const etiqueta = document.createElement('label'), radio = document.createElement('input'), caja = document.createElement('span'), dia = document.createElement('b');
  Object.assign(radio, { type: 'radio', name: 'dia', value: i, checked: i === 0 });
  radio.setAttribute('aria-label', largo.format(f));
  dia.textContent = f.getDate();
  caja.append(corto.format(f).replace('.', ''), dia, mes.format(f).replace('.', ''));
  etiqueta.append(radio, caja);
  $('#dias').append(etiqueta);
});
const forma = $('#formulario');
let personas = 2;
function calcular() {
  const d = new FormData(forma);
  const bebida = Number(d.get('bebida'));
  $('#personas').textContent = personas;
  $('#menos').disabled = personas === 1;
  $('#mas').disabled = personas === 6;
  $('#resumen').textContent = `${largo.format(dias[d.get('dia')])}, ${d.get('hora')}, ${personas} ${personas === 1 ? 'persona' : 'personas'}`;
  $('#total').textContent = `Bs ${num(personas * (MENU + bebida))}`;
  $('#hecho').textContent = '';
}
$('#menos').addEventListener('click', () => { personas--; calcular(); });
$('#mas').addEventListener('click', () => { personas++; calcular(); });
forma.addEventListener('change', calcular);
forma.addEventListener('submit', e => {
  e.preventDefault();
  $('#hecho').textContent = `Así quedaría tu pedido para ${$('#resumen').textContent}. Como esto es una demo, no se envió nada.`;
});
calcular();
