// Muestra cada tecla y la olvida: no se guarda ni se envía nada.
const teclas = document.getElementById('teclas'), campo = document.querySelector('textarea');
const NOMBRES = { ' ': 'Espacio', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Dead: '´' };

function mostrar(texto) {
  const k = document.createElement('kbd');
  k.textContent = NOMBRES[texto] ?? texto;
  k.addEventListener('animationend', () => k.remove());
  teclas.append(k);
}

// Los teclados de Android no dicen qué tecla es: ahí se usa el texto que llega al campo.
let sinNombre = false;
addEventListener('keydown', e => {
  sinNombre = e.key === 'Unidentified' || e.key === 'Process';
  if (!sinNombre && !e.repeat) mostrar(e.key);
});
campo.addEventListener('input', e => {
  if (sinNombre && e.data) mostrar(e.data.slice(-1));
  campo.value = '';
});
