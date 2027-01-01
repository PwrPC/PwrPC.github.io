const AN = 640, AL = 480;
const pantalla = document.getElementById('pantalla'), velo = document.getElementById('velo'), c = velo.getContext('2d');
const quieto = matchMedia('(prefers-reduced-motion: reduce)');

// Agranda en múltiplos exactos cuando casi llena la pantalla: así los píxeles salen parejos.
function ajustar() {
  const d = devicePixelRatio, cabe = Math.min(innerWidth / AN, innerHeight / AL) * d, entero = Math.floor(cabe);
  pantalla.style.setProperty('--ancho', `${(entero / cabe > .88 ? entero : cabe) * AN / d}px`);
}
addEventListener('resize', ajustar);
ajustar();

const esperar = ms => new Promise(r => setTimeout(r, ms));
// Orden de Bayer: en qué turno desaparece cada cuadrito.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], LADO = 8;

let pasando = false, pedida = false;
async function pasar(enlace) {
  pasando = true;
  let destino = enlace.getAttribute('href');
  if ('azar' in enlace.dataset) {
    const otros = [...document.querySelectorAll('.espacio')].filter(s => s !== enlace.closest('.espacio'));
    destino = `#${otros[Math.floor(Math.random() * otros.length)].id}`;
  }
  const img = enlace.closest('.espacio').querySelector('img'), b = enlace.querySelector('path').getBBox();
  const x = b.x + b.width / 2, y = b.y + b.height / 2;
  c.imageSmoothingEnabled = false;
  c.drawImage(img, 0, 0);
  velo.hidden = false;
  if (!quieto.matches) {
    for (let i = 1; i <= 9; i++) {
      const z = 1.22 ** i, w = AN / z, h = AL / z, k = 1 - 1 / z;
      c.drawImage(img, x * k, y * k, w, h, 0, 0, AN, AL);
      await esperar(60);
    }
  }
  if (destino[0] !== '#') { location.href = destino; return; }
  location.hash = destino;
  const nueva = document.querySelector(destino).querySelector('img');
  nueva.loading = 'eager';
  await nueva.decode().catch(() => {});
  if (!quieto.matches) {
    for (let turno = 0; turno < 16; turno++) {
      for (let f = 0; f < AL / LADO; f++) for (let k = 0; k < AN / LADO; k++) {
        if (BAYER[f % 4 * 4 + k % 4] === turno) c.clearRect(k * LADO, f * LADO, LADO, LADO);
      }
      await esperar(35);
    }
  }
  velo.hidden = true;
  c.clearRect(0, 0, AN, AL);
  pasando = false;
}

// Al volver con el botón Atrás, el navegador puede restaurar la página a medio acercamiento.
addEventListener('pageshow', () => { velo.hidden = true; pasando = false; });

document.addEventListener('click', e => {
  const enlace = e.target.closest('a');
  if (!enlace || e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  if (pasando) return;
  // El navegador solo permite la pantalla completa tras un clic. Se pide una vez: si sales con Esc, no insiste.
  if (!pedida) { pedida = true; document.documentElement.requestFullscreen?.().catch(() => {}); }
  pasar(enlace);
});

// Esc quita la pantalla completa; fuera de ella, despierta y vuelve a Heichi.
addEventListener('keydown', e => { if (e.key === 'Escape' && !document.fullscreenElement) location.href = '../../experimentos.html'; });
