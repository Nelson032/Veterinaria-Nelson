# Vet-Nel · Veterinaria y tienda para mascotas

Sitio web de una sola página para una veterinaria, con tienda online dinámica, carrito de compras persistente y formulario de contacto funcional.

🔗 **Sitio publicado:** [https://veterinaria-nelson.netlify.app/](https://veterinaria-nelson.netlify.app/)

---

## 🎯 Propósito

El proyecto representa una veterinaria, sus servicios y reseñas, y suma una tienda que consume productos desde una API REST. El usuario puede recorrer el catálogo, agregar productos al carrito, editar cantidades, eliminar artículos, ver el total actualizado y simular una compra.

---

## ✅ Funcionalidades

### Estructura y diseño
- HTML semántico con `header`, `nav`, `main`, `section` y `footer`.
- Hoja de estilos externa (`styles.css`) con Google Fonts (Nunito).
- Fondos con degradados y tarjetas con sombras y transiciones.
- Diseño responsivo con **Bootstrap 5** (grilla de servicios: `row`, `g-4`, `col-12 col-sm-6 col-lg-4`), **Flexbox** (tarjetas de productos), **CSS Grid** (reseñas) y **Media Queries** (contacto, navegación y carrito).
- Menú de navegación con enlaces internos y versión móvil desplegable.

### Productos desde una API REST
- Los productos se obtienen con `fetch` desde una API pública de artículos para mascotas:
  `https://mypetproducts.store/api/products.json`.
- Los precios de la API vienen en **USD** y se muestran convertidos a **pesos argentinos (ARS)**.
- La cotización se toma de la API oficial del dólar (`https://dolarapi.com/v1/dolares/oficial`) y, si no responde, se usa una cotización de respaldo de **$1.645 por USD**.
- Se renderizan dinámicamente como tarjetas con imagen, categoría, título, descripción y precio.
- Títulos y descripciones de los 12 productos se muestran **en español**, aunque la API los entregue en inglés. Las traducciones están en `productos.json` y también dentro de `script.js`, para que se apliquen aun si el catálogo local no carga.
- Cada producto usa la imagen que coincide con su propio `id` dentro de `/dropship-images/`, evitando fotos de otra variante.
- Si la API no responde, se muestra automáticamente el catálogo local de respaldo (`productos.json`).
- Estado de carga con tarjetas esqueleto y botón para reintentar si hay errores.

### Carrito de compras
- Agregar productos desde cada tarjeta.
- Contador dinámico en el encabezado.
- Panel lateral con el detalle de cada producto: cantidad, precio unitario y subtotal.
- Botones para sumar, restar o eliminar productos.
- Total de la compra actualizado.
- Persistencia con `localStorage` (clave `vetnel-carrito-v2`): el carrito se mantiene al recargar el navegador.
- Todos los precios, subtotales y el total se muestran en **pesos argentinos (ARS)**.
- Las acciones de **vaciar carrito** y **simular compra** piden confirmación en un diálogo propio del sitio.
- El diálogo de confirmación es accesible: se abre como modal, atrapa el foco, se puede cancelar con `Escape` o con el botón **Cancelar**, y muestra un botón destacado para la acción destructiva.
- Acción **Simular compra** con confirmación y vaciado del carrito.

### Formulario de contacto
- Campos de nombre, correo electrónico, tipo de mascota y mensaje.
- Validación con JavaScript: campos requeridos, longitud mínima y formato de correo.
- Mensajes de error accesibles y estado de envío.
- Envío real mediante **Formspree** (`https://formspree.io/f/mppqyogn`), sin recargar la página.

### Accesibilidad y SEO
- `alt` descriptivo en todas las imágenes.
- Navegación por teclado, enlace «Saltar al contenido» y estilos `:focus-visible`.
- `aria-label`, `aria-live`, `aria-invalid` y `aria-busy` en los componentes interactivos.
- Diálogo de carrito con manejo de foco y cierre con `Escape`.
- Metaetiquetas de descripción, Open Graph, Twitter Card, canonical y `theme-color`.
- Respeto por `prefers-reduced-motion`.

---

## 📁 Estructura del proyecto

| Archivo | Qué contiene |
|---------|--------------|
| `index.html` | Estructura semántica de la página y markup del carrito. |
| `styles.css` | Todos los estilos, componentes y media queries. |
| `script.js` | Menú móvil, fetch de productos, conversión USD→ARS, carrito con localStorage, validación y envío del formulario. |
| `productos.json` | Catálogo local de respaldo y textos en español de los productos. |
| `assets/placeholder.svg` | Imagen de respaldo para productos sin imagen disponible. |
| `README.md` | Este archivo, con la descripción y las instrucciones del proyecto. |
---

## 🛒 Cómo funciona el carrito

1. Al hacer clic en **Agregar al carrito**, el producto se guarda en un arreglo en memoria y en `localStorage`.
2. El contador del encabezado muestra la cantidad total de unidades.
3. El panel del carrito permite modificar cantidades o eliminar productos.
4. Cada cambio vuelve a calcular subtotales y total, y persiste el estado.
5. **Simular compra** pide confirmación, vacía el carrito y muestra el total de la operación.

> El carrito guarda una copia de los datos del producto (título, precio en ARS e imagen), por lo que sigue funcionando aunque la API cambie temporalmente.

---

## 💵 Conversión de precios (USD → ARS)

La API de productos entrega los precios en dólares. Al cargar la tienda, el sitio consulta la cotización oficial:

```js
const DOLAR_URL = 'https://dolarapi.com/v1/dolares/oficial';
const DOLAR_FALLBACK = 1645;
```

1. Se toma el valor de **venta** de la respuesta de `dolarapi.com`.
2. Cada precio en USD se multiplica por la cotización y se redondea al peso.
3. Si la API del dólar falla, se usa `1645` como respaldo para que la tienda siga funcionando.
4. La cotización utilizada se muestra al usuario sobre la grilla de productos.

---

## ✉️ Formulario de contacto (Formspree)

El formulario incluye **Nombre**, **Correo electrónico**, **Tipo de mascota** y **Mensaje**, y envía los datos mediante **Formspree**.

El endpoint ya está configurado en el atributo `action` del `<form>` en `index.html`:

```html
<form id="formContacto" action="https://formspree.io/f/mppqyogn" method="POST" novalidate>
```

El envío se hace con `fetch` y `FormData` para mostrar la respuesta sin salir de la página.

---

## 🚀 Cómo ver el proyecto en local

No hace falta instalar dependencias. Al ser un sitio estático, se recomienda levantarlo con un servidor local para que `fetch` pueda leer `productos.json`:

```bash
python3 -m http.server 8080
```

Luego abrir [http://localhost:8080](http://localhost:8080).

> También se puede abrir `index.html` con doble clic, pero algunos navegadores bloquean la lectura del JSON local por políticas de CORS.

---

## ☁️ Publicación

El sitio está publicado en **Netlify** desde el repositorio de GitHub:

- Repositorio: [github.com/Nelson032/Veterinaria-Nelson](https://github.com/Nelson032/Veterinaria-Nelson)
- URL pública: [https://veterinaria-nelson.netlify.app/](https://veterinaria-nelson.netlify.app/)
