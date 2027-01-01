const $ = (s, e = document) => e.querySelector(s);
const $$ = (s, e = document) => [...e.querySelectorAll(s)];

/* Barra de menús: se abre con clic y, una vez abierta, se recorre pasando el puntero. */
const menus = $$('.menu').map(m => ({ caja: m, boton: $('button', m), enlaces: $$('a', m) }));
const abierto = () => menus.find(m => m.boton.getAttribute('aria-expanded') === 'true');
const mostrar = menu => menus.forEach(m => m.boton.setAttribute('aria-expanded', String(m === menu)));

menus.forEach((m, i) => {
  const vecino = paso => menus[(i + paso + menus.length) % menus.length];
  m.boton.addEventListener('click', () => mostrar(abierto() === m ? null : m));
  m.caja.addEventListener('pointerenter', e => {
    if (e.pointerType === 'mouse' && abierto() && abierto() !== m) mostrar(m);
  });
  m.caja.addEventListener('keydown', e => {
    const k = m.enlaces.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      mostrar(m);
      const n = m.enlaces.length;
      m.enlaces[e.key === 'ArrowDown' ? (k + 1) % n : (k <= 0 ? n : k) - 1].focus();
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const v = vecino(e.key === 'ArrowRight' ? 1 : -1);
      if (abierto()) mostrar(v);
      v.boton.focus();
    }
  });
  m.enlaces.forEach(a => a.addEventListener('click', () => mostrar(null)));
});
document.addEventListener('keydown', e => {
  const m = abierto();
  if (e.key === 'Escape' && m) { mostrar(null); m.boton.focus(); }
});
document.addEventListener('pointerdown', e => { if (!e.target.closest('.menu')) mostrar(null); });
$('.menus').addEventListener('focusout', e => { if (e.relatedTarget && !e.relatedTarget.closest('.menus')) mostrar(null); });

/* Reloj */
const reloj = $('#reloj');
const formato = new Intl.DateTimeFormat('es-BO', { weekday: 'short', hour: 'numeric', minute: '2-digit' });
function hora() {
  const ahora = new Date();
  reloj.textContent = formato.format(ahora);
  reloj.dateTime = ahora.toISOString();
  setTimeout(hora, 60000 - (ahora.getTime() % 60000));
}
hora();

/* Acerca de Heichi */
const acerca = $('#acerca');
$$('a[href="#acerca"]').forEach(a => a.addEventListener('click', e => {
  e.preventDefault();
  $('#dato-ventana').textContent = `${innerWidth} × ${innerHeight}`;
  $('#dato-pantalla').textContent = `${screen.width} × ${screen.height}, ${screen.colorDepth} bits`;
  acerca.showModal();
}));
acerca.addEventListener('click', e => { if (e.target === acerca) acerca.close(); });

/* Ventanas que se pliegan sobre su barra de título */
$$('[data-plegar]').forEach(b => {
  const ventana = b.closest('.ventana');
  const contenido = $('.plegable', ventana);
  const alternar = () => {
    const abrir = b.getAttribute('aria-expanded') === 'false';
    b.setAttribute('aria-expanded', String(abrir));
    ventana.classList.toggle('plegada', !abrir);
    contenido.inert = !abrir;
  };
  b.addEventListener('click', alternar);
  $('.titulo-ventana', ventana).addEventListener('dblclick', e => { if (!e.target.closest('button')) alternar(); });
});
// Si un enlace lleva a una ventana plegada, se despliega.
function desplegarDestino() {
  const destino = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
  if (destino && destino.classList.contains('plegada')) $('[data-plegar]', destino).click();
}
addEventListener('hashchange', desplegarDestino);

/* Controles segmentados */
function segmentos(atributo, alElegir) {
  const botones = $$(`[data-${atributo}]`).filter(b => b.tagName === 'BUTTON');
  botones.forEach(b => b.addEventListener('click', () => {
    botones.forEach(o => o.setAttribute('aria-pressed', String(o === b)));
    alElegir(b.dataset[atributo]);
  }));
}
segmentos('moneda', m => $$('[data-ver]').forEach(p => { p.hidden = p.dataset.ver !== m; }));
segmentos('vista', v => $('#carpeta').classList.toggle('como-lista', v === 'lista'));

/* Copiar */
async function copiar(texto) {
  try { await navigator.clipboard.writeText(texto); return true; } catch { return false; }
}
$$('[data-copiar]').forEach(b => b.addEventListener('click', async () => {
  $('#copiado').textContent = await copiar(b.dataset.copiar)
    ? `Copiado: ${b.dataset.copiar}`
    : 'Tu navegador no dejó copiar. Selecciona el texto y cópialo a mano.';
}));

/* Pedido */
const pedido = $('#pedido');
if (pedido) {
  const negocio = $('#negocio');
  const error = $('#error-negocio');
  pedido.noValidate = true;
  $$('[data-paquete]').forEach(a => a.addEventListener('click', () => { $('#paquete').value = a.dataset.paquete; }));
  negocio.addEventListener('input', () => { error.textContent = ''; negocio.removeAttribute('aria-invalid'); });
  pedido.addEventListener('submit', async e => {
    e.preventDefault();
    if (!negocio.value.trim()) {
      error.textContent = 'Escribe tu nombre o el de tu negocio.';
      negocio.setAttribute('aria-invalid', 'true');
      negocio.focus();
      return;
    }
    const paquete = $('#paquete').value;
    const idea = $('#idea').value.trim();
    const texto = [
      `Hola, quiero un sitio web para ${negocio.value.trim()}.`,
      paquete === 'No sé todavía' ? 'Todavía no sé qué paquete me conviene.' : `Me interesa el paquete ${paquete}.`,
      idea,
    ].filter(Boolean).join('\n');
    if (e.submitter?.value === 'correo') {
      location.href = `mailto:${pedido.dataset.correo}?subject=${encodeURIComponent(`Sitio web para ${negocio.value.trim()}`)}&body=${encodeURIComponent(texto)}`;
      $('#resultado').textContent = 'Si tu correo no se abrió, usa Copiar mensaje.';
      return;
    }
    $('#resultado').textContent = await copiar(texto)
      ? 'Mensaje copiado.'
      : `Tu navegador no dejó copiar. Este es el mensaje: ${texto}`;
  });
}
