'use strict';

/* ============================================================
   Vet-Nel · mini script.js
   ------------------------------------------------------------
   1. Menú móvil
   2. Productos desde una API REST
   3. Carrito de compras con localStorage
   4. Validación y envío del formulario con Formspree
   ============================================================ */

const API_URL = 'https://mypetproducts.store/api/products.json';
const API_FALLBACK = 'productos.json';
const DOLAR_URL = 'https://dolarapi.com/v1/dolares/oficial';
const DOLAR_FALLBACK = 1645;
const API_TIMEOUT = 12000;
const CART_KEY = 'vetnel-carrito-v2';
const MAX_PRODUCTOS = 12;
const IMAGEN_FALLBACK = 'assets/placeholder.svg';

// Traducciones al español de los productos que trae la API.
const TRADUCCIONES = {
  'cat-tree-stand-house': {
    titulo: 'Árbol rascador con casita',
    descripcion: 'Torre de actividades con casita de descanso, plataformas, postes para rascar y base reforzada. Fabricada en aglomerado con cobertura de felpa suave. Color gris; ideal para que tu gato se estire, juegue y observe desde lo alto.',
  },
  'cat-bed-gray': {
    titulo: 'Cama para gatos gris',
    descripcion: 'Cama elevada de tela sobre una estructura de soporte. Medidas armadas: 16,9 × 16,9 × 9,5 pulgadas. Colocala sobre una superficie nivelada y revisá la estructura y la tela antes de usarla. No es una cama térmica ni se monta en ventanas.',
  },
  'dog-bed-with-canopy': {
    titulo: 'Cama para perros con capota',
    descripcion: 'Cama elevada para perros con capota marrón y estructura metálica. Etiqueta de tamaño 42 pulgadas (mediano). Consultanos por las medidas armadas completas si tenés poco espacio. Ubicala en una superficie nivelada y seguí las instrucciones de armado.',
  },
  'automatic-dog-ball-launcher': {
    titulo: 'Lanzapelotas automático',
    descripcion: 'Máquina lanzapelotas que alcanza hasta 9 metros y permite ajustar la distancia con un botón. Pensada para perros pequeños y medianos: se enchufa, se elige la distancia y se coloca una pelota pequeña. Estimula el juego y el vínculo con tu perro.',
  },
  'puppy-dog-chew-toys': {
    titulo: 'Set de juguetes mordedores para cachorros',
    descripcion: 'Juguetes mordedores para la dentición del cachorro. Ayudan a proteger muebles, zapatos y ropa mientras tu perro juega y se ejercita. Aptos para usar en interiores y exteriores.',
  },
  'pet-grooming-brush-black': {
    titulo: 'Cepillo de aseo negro',
    descripcion: 'Cepillo desenredante y dematificador para perros y gatos. Las púas de acero inoxidable con puntas redondeadas retiran pelo suelto, nudos y enredos del subpelo sin irritar la piel. Ideal para el cepillado diario.',
  },
  'slip-resistant-pet-bowls-black': {
    titulo: 'Set de comederos con alfombrilla',
    descripcion: 'Dos tazones de acero inoxidable con alfombrilla de silicona antideslizante. Colocalos sobre una superficie nivelada y lavalos antes del primer uso. Consultanos si necesitás una capacidad específica; la comida de la imagen no está incluida.',
  },
  'bird-life-wooden-playpen': {
    titulo: 'Parque de madera para aves',
    descripcion: 'Parque de madera con perchas, columpio y accesorios para que tu ave juegue, se ejercite y socialice fuera de la jaula. Apto para cockatiels, conuros y otras aves pequeñas. Medidas: 11 × 2 × 16 pulgadas.',
  },
  'bird-carrier': {
    titulo: 'Transportadora para aves',
    descripcion: 'Transportadora con paneles de malla, ventana de visualización y percha. Medidas externas: 9,8 × 16,9 × 18,8 pulgadas; el espacio interno utilizable es menor. No la dejes al sol directo ni dentro de un vehículo estacionado.',
  },
  'aquarium-gravel-cleaner': {
    titulo: 'Limpiador de grava para acuario',
    descripcion: 'Kit de sifón manual para limpiar la grava del acuario. Incluye cuerpo de control, dos tubos de entrada, conector, boquilla de succión, manguera de salida de 79 pulgadas, abrazaderas, sticker de temperatura, red y manual. Vigilá el flujo y mantené la entrada lejos de los animales.',
  },
  'reptile-heat-lamp-terrarium-tank-sun-lamp': {
    titulo: 'Lámpara térmica para terrario',
    descripcion: 'Lámpara de calor resistente a altas temperaturas para terrarios y tortugueras. Incluye dos soportes metálicos ajustables que giran 360°. Compatible con portalámparas E26/E27, lámparas cerámicas y emisores UVA/UVB. Usar bombillas de hasta 200 W.',
  },
  'horse-grooming-kit': {
    titulo: 'Kit de aseo para caballos',
    descripcion: 'Set de cepillos y accesorios de aseo para caballos con bolso de transporte, como se muestra en la imagen. Usá cada herramienta solo en la zona indicada y seguí sus instrucciones. El bolso es para guardar los accesorios, no para transportar agua.',
  },
};

const formatoMoneda = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

let cotizacionDolar = DOLAR_FALLBACK;
let catalogoLocal = [];
let productos = [];
let carrito = [];

/* ============================================================
   Funciones auxiliares
   ============================================================ */

function formatearPrecio(valor) {
  return formatoMoneda.format(Number(valor) || 0);
}

function convertirAPesos(valorUSD) {
  const dolares = Number(valorUSD) || 0;
  return Math.round(dolares * cotizacionDolar);
}

function actualizarNotaCotizacion() {
  const nota = document.getElementById('cotizacionProductos');
  if (!nota) return;
  nota.textContent = `Precios en pesos argentinos (ARS) · Cotización oficial: ${formatearPrecio(cotizacionDolar)} por USD`;
}

function escaparHTML(valor) {
  return String(valor ?? '').replace(/[&<>"']/g, (caracter) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[caracter]));
}

function escaparSelector(valor) {
  if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') {
    return CSS.escape(valor);
  }
  return String(valor).replace(/["\\]/g, '\\$&');
}

function traducirCategoria(categoria) {
  const categorias = {
    'dog-supplies': 'Perros',
    'cat-supplies': 'Gatos',
    'pet-bird-supplies': 'Aves',
    'fish-aquatic-pets': 'Peces',
    'reptiles-amphibian-supplies': 'Reptiles',
    'horse-supplies': 'Caballos',
  };
  return categorias[categoria] || 'Mascotas';
}

function notificar(mensaje, tipo = 'ok') {
  const contenedor = document.getElementById('notificaciones');
  if (!contenedor) return;

  const aviso = document.createElement('div');
  aviso.className = `toast toast--${tipo}`;
  aviso.setAttribute('role', tipo === 'error' ? 'alert' : 'status');
  aviso.textContent = mensaje;
  contenedor.appendChild(aviso);

  window.setTimeout(() => {
    aviso.classList.add('toast--saliendo');
    window.setTimeout(() => aviso.remove(), 320);
  }, 3200);
}

/* ============================================================
   Carga de productos (API REST)
   ============================================================ */

async function pedirJSON(url, timeout = API_TIMEOUT) {
  const controlador = new AbortController();
  const temporizador = window.setTimeout(() => controlador.abort(), timeout);

  try {
    const respuesta = await fetch(url, {
      signal: controlador.signal,
      headers: { Accept: 'application/json' },
    });
    if (!respuesta.ok) {
      throw new Error(`HTTP ${respuesta.status}`);
    }
    return await respuesta.json();
  } finally {
    window.clearTimeout(temporizador);
  }
}

async function cargarCotizacion() {
  try {
    const datos = await pedirJSON(DOLAR_URL, 8000);
    const venta = Number(datos && (datos.venta ?? datos.compra));
    if (Number.isFinite(venta) && venta > 0) {
      return venta;
    }
  } catch {
    // Si la API del dólar no responde, usamos la cotización nuestra.
  }
  return DOLAR_FALLBACK;
}

async function cargarCatalogoLocal() {
  const datos = await pedirJSON(API_FALLBACK, 8000);
  const lista = Array.isArray(datos)
    ? datos
    : Array.isArray(datos.productos)
      ? datos.productos
      : Array.isArray(datos.products)
        ? datos.products
        : [];

  return lista.map((producto) => ({
    id: String(producto.id),
    titulo: String(producto.titulo || producto.title || 'Producto'),
    descripcion: String(producto.descripcion || producto.description_short || ''),
    precio: convertirAPesos(Number(producto.precio ?? producto.price) || 0),
    imagen: String(producto.imagen || producto.image || IMAGEN_FALLBACK),
    categoria: String(producto.categoria || 'Mascotas'),
  }));
}

function elegirImagen(producto) {
  const imagenes = (Array.isArray(producto.images) ? producto.images : [])
    .filter((url) => typeof url === 'string' && url.trim());

  if (!imagenes.length) return '';

  const id = String(producto.id || producto.sku || '').toLowerCase();

  const puntuar = (url) => {
    const limpia = url.toLowerCase();
    let puntaje = 0;

    if (limpia.includes('/dropship-images/')) puntaje += 40;
    if (id && limpia.includes(`/${id}.`)) puntaje += 100;
    else if (id && limpia.includes(id)) puntaje += 60;
    if (limpia.includes('/assets/pinterest/')) puntaje -= 50;
    if (/\/main-/.test(limpia)) puntaje += 10;

    return puntaje;
  };

  return imagenes
    .map((url, indice) => ({ url, indice, puntaje: puntuar(url) }))
    .sort((a, b) => b.puntaje - a.puntaje || a.indice - b.indice)[0].url;
}

function mezclarCatalogo(remotos, locales) {
  const metadatos = new Map(locales.map((producto) => [producto.id, producto]));
  const idsLocales = locales.length ? locales.map((producto) => producto.id) : Object.keys(TRADUCCIONES);

  let seleccionados = idsLocales
    .map((id) => remotos.find((producto) => producto.id === id))
    .filter(Boolean);

  if (!seleccionados.length) {
    seleccionados = remotos.slice(0, MAX_PRODUCTOS);
  }

  return seleccionados.map((producto) => {
    const local = metadatos.get(producto.id) || {};
    const traduccion = TRADUCCIONES[producto.id] || {};
    return {
      id: String(producto.id),
      titulo: local.titulo || traduccion.titulo || producto.title || 'Producto',
      descripcion: local.descripcion || traduccion.descripcion
        || producto.description_short || producto.description || '',
      precio: Number(producto.price) > 0
        ? convertirAPesos(producto.price)
        : Number(local.precio) || 0,
      imagen: elegirImagen(producto) || local.imagen || IMAGEN_FALLBACK,
      categoria: local.categoria || traducirCategoria(producto.category),
      disponible: producto.availability !== 'out_of_stock',
    };
  });
}

function mostrarCargando() {
  const contenedor = document.getElementById('listaProductos');
  const estado = document.getElementById('estadoProductos');

  estado.hidden = false;
  estado.className = 'productos__estado';
  estado.textContent = 'Cargando productos…';
  contenedor.setAttribute('aria-busy', 'true');

  contenedor.innerHTML = Array.from({ length: 6 }, () => `
    <article class="producto producto--cargando" aria-hidden="true">
      <div class="producto__img"></div>
      <div class="producto__cuerpo">
        <span class="esqueleto esqueleto--titulo"></span>
        <span class="esqueleto esqueleto--texto"></span>
        <span class="esqueleto esqueleto--texto-corto"></span>
      </div>
    </article>
  `).join('');
}

function mostrarErrorProductos() {
  const contenedor = document.getElementById('listaProductos');
  const estado = document.getElementById('estadoProductos');

  estado.hidden = false;
  estado.className = 'productos__estado productos__estado--error';
  estado.textContent = 'No pudimos cargar los productos. Revisá tu conexión e intentá de nuevo.';
  contenedor.setAttribute('aria-busy', 'false');
  contenedor.innerHTML = `
    <button type="button" class="btn productos__reintentar" id="reintentarProductos">
      Reintentar
    </button>
  `;

  document.getElementById('reintentarProductos').addEventListener('click', cargarProductos);
}

function renderProductos(lista) {
  const contenedor = document.getElementById('listaProductos');
  const estado = document.getElementById('estadoProductos');

  if (!lista.length) {
    mostrarErrorProductos();
    return;
  }

  estado.hidden = true;
  contenedor.setAttribute('aria-busy', 'false');

  contenedor.innerHTML = lista.map((producto) => {
    const titulo = escaparHTML(producto.titulo);
    const etiqueta = producto.disponible
      ? `Agregar ${producto.titulo} al carrito`
      : `${producto.titulo} agotado`;

    return `
      <article class="producto">
        <img
          class="producto__img"
          src="${escaparHTML(producto.imagen)}"
          alt="${titulo}"
          loading="lazy"
          width="600"
          height="400"
          data-img
        />
        <div class="producto__cuerpo">
          <span class="producto__etiqueta">${escaparHTML(producto.categoria)}</span>
          <h3>${titulo}</h3>
          <p>${escaparHTML(producto.descripcion)}</p>
          <div class="producto__pie">
            <span class="producto__precio">${formatearPrecio(producto.precio)}</span>
            <button
              class="btn producto__btn"
              type="button"
              data-agregar="${escaparHTML(producto.id)}"
              aria-label="${escaparHTML(etiqueta)}"
              ${producto.disponible ? '' : 'disabled'}
            >
              ${producto.disponible ? 'Agregar al carrito' : 'Agotado'}
            </button>
          </div>
        </div>
      </article>
    `;
  }).join('');

  contenedor.querySelectorAll('img[data-img]').forEach((imagen) => {
    imagen.addEventListener('error', () => {
      imagen.src = IMAGEN_FALLBACK;
    }, { once: true });
  });

  sincronizarBotonesProductos();
}

async function cargarProductos() {
  mostrarCargando();

  cotizacionDolar = await cargarCotizacion();
  actualizarNotaCotizacion();

  try {
    catalogoLocal = await cargarCatalogoLocal();
  } catch {
    catalogoLocal = [];
  }

  try {
    const datos = await pedirJSON(API_URL);
    const remotos = Array.isArray(datos.products)
      ? datos.products
      : Array.isArray(datos)
        ? datos
        : [];

    if (!remotos.length) {
      throw new Error('La API no devolvió productos');
    }

    productos = mezclarCatalogo(remotos, catalogoLocal);
    renderProductos(productos);
  } catch {
    if (catalogoLocal.length) {
      productos = catalogoLocal.map((producto) => ({ ...producto, disponible: true }));
      renderProductos(productos);
      notificar('La tienda online no respondió: mostramos el catálogo local.', 'error');
    } else {
      mostrarErrorProductos();
    }
  }
}

/* ============================================================
   Carrito
   ============================================================ */

function cargarCarrito() {
  try {
    const guardado = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
    if (!Array.isArray(guardado)) return [];

    return guardado
      .filter((item) => item && item.id && Number(item.cantidad) > 0)
      .map((item) => ({
        id: String(item.id),
        titulo: String(item.titulo || 'Producto'),
        precio: Number(item.precio) || 0,
        imagen: String(item.imagen || IMAGEN_FALLBACK),
        cantidad: Math.max(1, Math.floor(Number(item.cantidad))),
      }));
  } catch {
    return [];
  }
}

function guardarCarrito() {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(carrito));
  } catch {
    notificar('No pudimos guardar el carrito en este navegador.', 'error');
  }
}

function totalUnidades() {
  return carrito.reduce((total, item) => total + item.cantidad, 0);
}

function calcularTotal() {
  return carrito.reduce((total, item) => total + item.precio * item.cantidad, 0);
}

function actualizarContador() {
  const unidades = totalUnidades();
  const contador = document.getElementById('contadorCarrito');
  const boton = document.getElementById('abrirCarrito');

  contador.textContent = String(unidades);
  contador.hidden = unidades === 0;
  boton.setAttribute(
    'aria-label',
    `Abrir carrito de compras, ${unidades} ${unidades === 1 ? 'producto' : 'productos'}`
  );
}

function renderCarrito() {
  const lista = document.getElementById('listaCarrito');
  const vacio = document.getElementById('carritoVacio');
  const pie = document.getElementById('pieCarrito');
  const hayProductos = carrito.length > 0;

  vacio.hidden = hayProductos;
  lista.hidden = !hayProductos;
  pie.hidden = !hayProductos;

  if (!hayProductos) {
    lista.innerHTML = '';
    return;
  }

  const activo = document.activeElement;
  const foco = activo && activo.dataset && activo.dataset.accion
    ? { accion: activo.dataset.accion, id: activo.dataset.id }
    : null;

  lista.innerHTML = carrito.map((item) => {
    const titulo = escaparHTML(item.titulo);
    const subtotal = item.precio * item.cantidad;

    return `
      <li class="carrito__item" data-id="${escaparHTML(item.id)}">
        <img
          class="carrito__item-img"
          src="${escaparHTML(item.imagen)}"
          alt="${titulo}"
          width="64"
          height="64"
          data-img
        />
        <div>
          <h3 class="carrito__item-titulo">${titulo}</h3>
          <span class="carrito__item-precio">${formatearPrecio(item.precio)} c/u</span>
          <div class="carrito__cantidad">
            <button
              type="button"
              data-accion="restar"
              data-id="${escaparHTML(item.id)}"
              aria-label="Quitar una unidad de ${titulo}"
            >−</button>
            <span aria-live="polite" aria-label="Cantidad">${item.cantidad}</span>
            <button
              type="button"
              data-accion="sumar"
              data-id="${escaparHTML(item.id)}"
              aria-label="Agregar una unidad de ${titulo}"
            >+</button>
          </div>
        </div>
        <div class="carrito__item-derecha">
          <strong class="carrito__item-subtotal">${formatearPrecio(subtotal)}</strong>
          <button
            type="button"
            class="carrito__eliminar"
            data-accion="eliminar"
            data-id="${escaparHTML(item.id)}"
            aria-label="Eliminar ${titulo} del carrito"
          >🗑</button>
        </div>
      </li>
    `;
  }).join('');

  lista.querySelectorAll('img[data-img]').forEach((imagen) => {
    imagen.addEventListener('error', () => {
      imagen.src = IMAGEN_FALLBACK;
    }, { once: true });
  });

  document.getElementById('totalCarrito').textContent = formatearPrecio(calcularTotal());

  if (foco) {
    const selector = `[data-accion="${foco.accion}"][data-id="${escaparSelector(foco.id)}"]`;
    const nuevoFoco = lista.querySelector(selector);
    if (nuevoFoco) nuevoFoco.focus();
  }
}

function actualizarCarritoUI() {
  actualizarContador();
  renderCarrito();
  sincronizarBotonesProductos();
}

// Refleja en las tarjetas qué productos ya están en el carrito.
function sincronizarBotonesProductos() {
  document.querySelectorAll('#listaProductos [data-agregar]').forEach((boton) => {
    if (boton.disabled) return;

    const id = boton.dataset.agregar;
    const enCarrito = carrito.some((item) => item.id === id);
    const producto = productos.find((item) => item.id === id)
      || catalogoLocal.find((item) => item.id === id);
    const nombre = producto ? producto.titulo : 'este producto';

    boton.classList.toggle('producto__btn--agregado', enCarrito);
    boton.textContent = enCarrito ? '✓ En el carrito' : 'Agregar al carrito';
    boton.setAttribute(
      'aria-label',
      enCarrito
        ? `${nombre} ya está en el carrito. Abrí tu carrito para cambiar la cantidad`
        : `Agregar ${nombre} al carrito`
    );
  });
}

function agregarAlCarrito(id) {
  const producto = productos.find((item) => item.id === id)
    || catalogoLocal.find((item) => item.id === id);

  if (!producto) {
    notificar('No pudimos encontrar ese producto.', 'error');
    return;
  }

  const existente = carrito.find((item) => item.id === id);
  if (existente) {
    notificar(
      `"${producto.titulo}" ya está en el carrito. Para agregar más unidades, abrí tu carrito y aumentá la cantidad.`
    );
    return;
  }

  carrito.push({
    id: producto.id,
    titulo: producto.titulo,
    precio: Number(producto.precio) || 0,
    imagen: producto.imagen || IMAGEN_FALLBACK,
    cantidad: 1,
  });

  guardarCarrito();
  actualizarCarritoUI();
  notificar(`Agregaste "${producto.titulo}" al carrito.`);
}

function cambiarCantidad(id, diferencia) {
  const item = carrito.find((producto) => producto.id === id);
  if (!item) return;

  const nuevaCantidad = item.cantidad + diferencia;

  if (nuevaCantidad <= 0) {
    carrito = carrito.filter((producto) => producto.id !== id);
    notificar('Producto eliminado del carrito.');
  } else {
    item.cantidad = Math.min(nuevaCantidad, 99);
  }

  guardarCarrito();
  actualizarCarritoUI();
}

function eliminarDelCarrito(id) {
  const item = carrito.find((producto) => producto.id === id);
  carrito = carrito.filter((producto) => producto.id !== id);
  guardarCarrito();
  actualizarCarritoUI();
  if (item) notificar(`Eliminaste "${item.titulo}" del carrito.`);
}

const dialogoConfirmacion = document.getElementById('dialogoConfirmacion');
const tituloConfirmacion = document.getElementById('tituloConfirmacion');
const textoConfirmacion = document.getElementById('textoConfirmacion');
const aceptarConfirmacion = document.getElementById('aceptarConfirmacion');
const cancelarConfirmacion = document.getElementById('cancelarConfirmacion');

let accionConfirmada = null;

function abrirDialogo(dialogo) {
  if (typeof dialogo.showModal === 'function' && !dialogo.open) {
    dialogo.showModal();
  } else {
    dialogo.setAttribute('open', '');
  }
}

function cerrarDialogo(dialogo) {
  if (dialogo.open && typeof dialogo.close === 'function') {
    dialogo.close();
  } else {
    dialogo.removeAttribute('open');
  }
}

function pedirConfirmacion({ titulo, mensaje, textoAceptar = 'Aceptar', peligro = false }, accion) {
  tituloConfirmacion.textContent = titulo;
  textoConfirmacion.textContent = mensaje;
  aceptarConfirmacion.textContent = textoAceptar;
  aceptarConfirmacion.classList.toggle('btn--peligro', Boolean(peligro));

  accionConfirmada = typeof accion === 'function' ? accion : null;

  abrirDialogo(dialogoConfirmacion);

  window.setTimeout(() => {
    (peligro ? cancelarConfirmacion : aceptarConfirmacion).focus();
  }, 30);
}

function cerrarConfirmacion() {
  accionConfirmada = null;
  cerrarDialogo(dialogoConfirmacion);
}

function iniciarConfirmacion() {
  aceptarConfirmacion.addEventListener('click', () => {
    const accion = accionConfirmada;
    accionConfirmada = null;
    cerrarDialogo(dialogoConfirmacion);
    if (accion) accion();
  });

  cancelarConfirmacion.addEventListener('click', cerrarConfirmacion);

  dialogoConfirmacion.addEventListener('close', () => {
    accionConfirmada = null;
  });

  dialogoConfirmacion.addEventListener('click', (evento) => {
    if (evento.target !== dialogoConfirmacion) return;

    const rect = dialogoConfirmacion.getBoundingClientRect();
    const dentro = evento.clientX >= rect.left
      && evento.clientX <= rect.right
      && evento.clientY >= rect.top
      && evento.clientY <= rect.bottom;

    if (!dentro) cerrarConfirmacion();
  });
}

function vaciarCarrito() {
  if (!carrito.length) return;

  pedirConfirmacion({
    titulo: 'Vaciar carrito',
    mensaje: 'Se van a quitar todos los productos del carrito. ¿Querés continuar?',
    textoAceptar: 'Sí, vaciar',
    peligro: true,
  }, () => {
    carrito = [];
    guardarCarrito();
    actualizarCarritoUI();
    notificar('Carrito vaciado.');
    window.setTimeout(() => document.getElementById('irATienda').focus(), 0);
  });
}

function simularCompra() {
  if (!carrito.length) {
    notificar('Tu carrito está vacío. Agregá algún producto primero.', 'error');
    return;
  }

  const total = calcularTotal();
  const unidades = totalUnidades();

  pedirConfirmacion({
    titulo: 'Confirmar compra',
    mensaje: `Vas a simular la compra de ${unidades} ${unidades === 1 ? 'producto' : 'productos'} por ${formatearPrecio(total)}.`,
    textoAceptar: 'Confirmar compra',
  }, () => {
    carrito = [];
    guardarCarrito();
    actualizarCarritoUI();
    cerrarCarrito();
    notificar(`¡Compra simulada! Total: ${formatearPrecio(total)}. Gracias por tu pedido.`);
  });
}

const panelCarrito = document.getElementById('panelCarrito');

function abrirCarrito() {
  renderCarrito();
  abrirDialogo(panelCarrito);
  document.body.classList.add('carrito-abierto');
  window.setTimeout(() => document.getElementById('cerrarCarrito').focus(), 30);
}

function cerrarCarrito() {
  cerrarDialogo(panelCarrito);
  document.body.classList.remove('carrito-abierto');
  document.getElementById('abrirCarrito').focus();
}

function iniciarCarrito() {
  document.getElementById('abrirCarrito').addEventListener('click', abrirCarrito);
  document.getElementById('cerrarCarrito').addEventListener('click', cerrarCarrito);
  document.getElementById('vaciarCarrito').addEventListener('click', vaciarCarrito);
  document.getElementById('comprarCarrito').addEventListener('click', simularCompra);

  document.getElementById('irATienda').addEventListener('click', () => {
    cerrarCarrito();
    document.getElementById('productos').scrollIntoView({ behavior: 'smooth' });
  });

  document.getElementById('listaCarrito').addEventListener('click', (evento) => {
    const boton = evento.target.closest('[data-accion]');
    if (!boton) return;

    const { accion, id } = boton.dataset;
    if (accion === 'sumar') cambiarCantidad(id, 1);
    if (accion === 'restar') cambiarCantidad(id, -1);
    if (accion === 'eliminar') eliminarDelCarrito(id);
  });

  document.getElementById('listaProductos').addEventListener('click', (evento) => {
    const boton = evento.target.closest('[data-agregar]');
    if (!boton || boton.disabled) return;
    agregarAlCarrito(boton.dataset.agregar);
  });

  panelCarrito.addEventListener('close', () => {
    document.body.classList.remove('carrito-abierto');
  });

  panelCarrito.addEventListener('click', (evento) => {
    if (evento.target !== panelCarrito) return;

    const rect = panelCarrito.getBoundingClientRect();
    const dentro = evento.clientX >= rect.left
      && evento.clientX <= rect.right
      && evento.clientY >= rect.top
      && evento.clientY <= rect.bottom;

    if (!dentro) cerrarCarrito();
  });
}

/* ============================================================
   Menú móvil
   ============================================================ */

function iniciarMenu() {
  const boton = document.getElementById('menuBoton');
  const menu = document.getElementById('menu');

  function cerrar() {
    menu.classList.remove('abierto');
    boton.textContent = '☰';
    boton.setAttribute('aria-expanded', 'false');
    boton.setAttribute('aria-label', 'Abrir menú');
  }

  boton.addEventListener('click', () => {
    const abierto = menu.classList.toggle('abierto');
    boton.textContent = abierto ? '✕' : '☰';
    boton.setAttribute('aria-expanded', String(abierto));
    boton.setAttribute('aria-label', abierto ? 'Cerrar menú' : 'Abrir menú');
  });

  menu.querySelectorAll('a').forEach((enlace) => {
    enlace.addEventListener('click', cerrar);
  });

  document.addEventListener('keydown', (evento) => {
    if (evento.key === 'Escape' && menu.classList.contains('abierto')) {
      cerrar();
      boton.focus();
    }
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 900 && menu.classList.contains('abierto')) {
      cerrar();
    }
  });
}

/* ============================================================
   Formulario de contacto (Formspree)
   ============================================================ */

function iniciarFormulario() {
  const formulario = document.getElementById('formContacto');
  const estado = document.getElementById('estadoFormulario');

  const campos = {
    nombre: {
      input: document.getElementById('nombre'),
      error: document.getElementById('errorNombre'),
      validar: (valor) => valor.trim().length >= 2,
      mensaje: 'Ingresá tu nombre (mínimo 2 caracteres).',
    },
    email: {
      input: document.getElementById('email'),
      error: document.getElementById('errorEmail'),
      validar: (valor) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(valor.trim()),
      mensaje: 'Ingresá un correo electrónico válido.',
    },
    mensaje: {
      input: document.getElementById('mensaje'),
      error: document.getElementById('errorMensaje'),
      validar: (valor) => valor.trim().length >= 10,
      mensaje: 'Contanos un poco más (mínimo 10 caracteres).',
    },
  };

  function validarCampo(nombre) {
    const campo = campos[nombre];
    const valido = campo.validar(campo.input.value);

    campo.input.setAttribute('aria-invalid', String(!valido));
    campo.error.textContent = valido ? '' : campo.mensaje;

    return valido;
  }

  function validarFormulario() {
    let valido = true;
    Object.keys(campos).forEach((nombre) => {
      if (!validarCampo(nombre)) valido = false;
    });
    return valido;
  }

  function limpiarErrores() {
    Object.values(campos).forEach((campo) => {
      campo.input.removeAttribute('aria-invalid');
      campo.error.textContent = '';
    });
  }

  Object.entries(campos).forEach(([nombre, campo]) => {
    campo.input.addEventListener('blur', () => validarCampo(nombre));
    campo.input.addEventListener('input', () => {
      if (campo.input.getAttribute('aria-invalid') === 'true') {
        validarCampo(nombre);
      }
    });
  });

  formulario.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    estado.textContent = '';
    estado.className = 'form__estado';

    if (!validarFormulario()) {
      const primerError = formulario.querySelector('[aria-invalid="true"]');
      if (primerError) primerError.focus();
      return;
    }

    const boton = formulario.querySelector('button[type="submit"]');
    const textoOriginal = boton.textContent;

    boton.disabled = true;
    boton.textContent = 'Enviando…';

    try {
      const respuesta = await fetch(formulario.action, {
        method: 'POST',
        body: new FormData(formulario),
        headers: { Accept: 'application/json' },
      });

      if (!respuesta.ok) {
        throw new Error('No se pudo enviar el formulario');
      }

      formulario.reset();
      limpiarErrores();
      estado.textContent = '¡Mensaje enviado! Te vamos a contactar a la brevedad.';
      estado.classList.add('form__estado--ok');
      notificar('¡Gracias! Recibimos tu consulta.');
    } catch {
      estado.textContent = 'No pudimos enviar el mensaje. Revisá tu conexión e intentá de nuevo, o escribinos por WhatsApp.';
      estado.classList.add('form__estado--error');
    } finally {
      boton.disabled = false;
      boton.textContent = textoOriginal;
    }
  });
}

/* ============================================================
   Inicio
   ============================================================ */

function iniciar() {
  carrito = cargarCarrito();
  actualizarCarritoUI();
  cargarProductos();
  iniciarMenu();
  iniciarCarrito();
  iniciarConfirmacion();
  iniciarFormulario();
}

iniciar();
