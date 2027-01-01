const $ = s => document.querySelector(s);
const crear = (tag, texto, clase) => { const e = document.createElement(tag); if (texto) e.textContent = texto; if (clase) e.className = clase; return e; };
const usd = n => `USD ${Math.round(n).toLocaleString('es-BO', { useGrouping: 'always' })}`;

/* Cotizador. Todas las tarifas son de ejemplo. */
const TARIFA = {
  mar: { porM3: 105, minimo: 320, dias: 'Entre 50 y 65 días' },
  aire: { porM3: 1150, minimo: 450, dias: 'Entre 8 y 14 días' },
};
const CAPACIDAD = 76, IVA = 14.94;
const forma = $('#cotizador');
function cotizar() {
  const d = new FormData(forma);
  const volumen = Number(d.get('volumen')), via = TARIFA[d.get('via')];
  const valor = Number(d.get('valor'));
  $('#m3').textContent = `${volumen} m³`;
  $('#ocupa').textContent = `Ocupa ${Math.round(volumen / CAPACIDAD * 100)} % de un contenedor de 40 pies.`;
  const cajas = $('#cajas');
  while (cajas.children.length > volumen) cajas.lastChild.remove();
  while (cajas.children.length < volumen) cajas.append(crear('i'));
  if (!forma.valor.checkValidity()) {
    $('#cuenta').replaceChildren();
    $('#total').textContent = '';
    $('#tiempo').textContent = 'Escribe un valor de compra entre 100 y 500.000 dólares.';
    return;
  }
  const flete = Math.max(via.minimo, volumen * via.porM3);
  const seguro = (valor + flete) * .006;
  const cif = valor + flete + seguro;
  const arancel = cif * Number(d.get('tipo')) / 100;
  const iva = (cif + arancel) * IVA / 100;
  const despacho = 180 + cif * .012;
  const filas = [['Tu mercancía', valor], ['Flete y seguro', flete + seguro], [`Arancel, ${d.get('tipo')} %`, arancel], ['IVA de importación, 14,94 %', iva], ['Despacho y trámites', despacho]];
  $('#cuenta').replaceChildren(...filas.map(([n, v]) => { const f = crear('div'); f.append(crear('dt', n), crear('dd', usd(v))); return f; }));
  $('#total').textContent = usd(filas.reduce((s, [, v]) => s + v, 0));
  $('#tiempo').textContent = `${via.dias}. Cálculo de muestra: el arancel real depende de la partida de cada producto.`;
}
forma.addEventListener('input', cotizar);
forma.addEventListener('submit', e => e.preventDefault());
cotizar();

/* Rastreo con tres envíos de muestra */
const PARADAS = ['Sale de Shanghái', 'Cruza el Pacífico', 'Descarga en Arica', 'Pasa por Tambo Quemado', 'Llega a La Paz'];
const ENVIOS = {
  'CP-1840': { ahora: 1, texto: 'Tu carga está en el mar. Llega a Arica en 12 días.' },
  'CP-2207': { ahora: 3, texto: 'Tu carga está en la frontera, en revisión de aduana.' },
  'CP-3015': { ahora: 4, texto: 'Tu carga ya está en La Paz. Puedes recogerla.' },
};
function rastrear(codigo) {
  const limpio = codigo.trim().toUpperCase();
  const envio = ENVIOS[limpio];
  $('#codigo').value = limpio;
  $('#estado').textContent = envio ? envio.texto : `No encontramos ${limpio || 'un código vacío'}. Revisa que tenga la forma CP-1840.`;
  $('#paradas').replaceChildren(...(envio ? PARADAS.map((p, i) => {
    const li = crear('li', '', i < envio.ahora ? 'hecha' : i === envio.ahora ? 'ahora' : '');
    li.append(crear('span', p), crear('span', i < envio.ahora ? 'Listo' : i === envio.ahora ? 'Aquí está' : ''));
    return li;
  }) : []));
}
$('#rastreo').addEventListener('submit', e => { e.preventDefault(); rastrear($('#codigo').value); });
document.querySelectorAll('[data-codigo]').forEach(b => b.addEventListener('click', () => rastrear(b.dataset.codigo)));
rastrear('CP-1840');
