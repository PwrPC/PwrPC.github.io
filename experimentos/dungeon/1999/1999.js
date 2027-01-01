// Los últimos diez segundos de 1999. Después, la computadora cree que es 1900 y se confunde.
const SEGMENTOS = ['M2 0h6l-1.5 2h-3z', 'M9 1v8l-2-1.5v-5z', 'M9 11v8l-2-1.5v-5z', 'M2 20h6l-1.5-2h-3z', 'M1 11v8l2-1.5v-5z', 'M1 1v8l2-1.5v-5z', 'M2 10l1-1h4l1 1-1 1h-4z'];
const CIFRAS = [0b0111111, 0b0000110, 0b1011011, 0b1001111, 0b1100110, 0b1101101, 0b1111101, 0b0000111, 0b1111111, 0b1101111];
const PUNTOS = '<path d="M1 5h2v2h-2zM1 13h2v2h-2z"/>';
const fecha = document.getElementById('fecha'), hora = document.getElementById('hora');

// Dos cifras, separador, dos cifras, separador, dos cifras. El separador de la fecha queda vacío.
function pintar(svg, cifras, separador) {
  svg.innerHTML = cifras.map((n, i) => {
    const x = i * 12 + Math.floor(i / 2) * 9;
    return `<g transform="translate(${x} 0)">${SEGMENTOS.map((d, s) => `<path d="${d}"${n >> s & 1 ? '' : ' class="apagado"'}/>`).join('')}</g>${separador && i % 2 && i < 5 ? `<g transform="translate(${x + 13.5} 0)">${PUNTOS}</g>` : ''}`;
  }).join('');
}
const leer = texto => [...texto].map(c => CIFRAS[c]);

let falta = 10;
function paso() {
  if (falta > 0) {
    pintar(fecha, leer('311299'));
    pintar(hora, leer(`2359${60 - falta}`), true);
  } else if (falta > -3) {
    pintar(fecha, leer('010100'));
    pintar(hora, leer('000000'), true);
  } else if (falta > -7) {
    // Un cambio por segundo: confunde sin parpadear.
    for (const svg of [fecha, hora]) pintar(svg, Array.from({ length: 6 }, () => Math.floor(Math.random() * 128)), svg === hora);
  } else {
    location.replace('../#espacio');
    return;
  }
  falta--;
  setTimeout(paso, 1000);
}
paso();
