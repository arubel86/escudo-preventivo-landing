# 📋 Reglas de Desarrollo & Email Marketing (Aizprua S.E.)

## ✉️ Regla Estricta de Correo Electrónico (MailerLite)
* **MANDATO OBLIGATORIO:** En TODO diseño, plantilla o código HTML de correo electrónico, es **estrictamente obligatorio** incluir el enlace de desuscripción de MailerLite utilizando la variable exacta:
  `{$unsubscribe}`
  
  Ejemplo canónico en el footer:
  ```html
  <p style="font-size: 11px; color: #64748B; margin-top: 8px;">
      Si ya no deseas recibir nuestros correos, puedes 
      <a href="{$unsubscribe}" style="color: #94A3B8; text-decoration: underline;">cancelar tu suscripción aquí</a>.
  </p>
  ```
* **PROHIBICIÓN:** Bajo ninguna circunstancia se debe generar o entregar un correo HTML sin la etiqueta `{$unsubscribe}`. Esto garantiza cumplimiento legal antispam y evita bloqueos al guardar en MailerLite.

## 🎨 Regla de Consistencia de Marca & Sistema de Diseño
* **MANDATO OBLIGATORIO:** Cualquier página web nueva, modificación de interfaz, encabezado (header) o pie de página (footer) dentro del proyecto **Escudo Preventivo** debe seguir de forma estricta las medidas, clases de Tailwind, colores y estructura definidos en el archivo maestro:
  `DESIGN_SYSTEM.md`
* **PALETA DE COLOR OFICIAL ESTRICTA:**
  - Azul Corporativo: `brand-blue: #3849C8`, `brand-blue-dark: #2D3A9F`, `brand-blue-light: #4F5ED4`
  - Naranja de Conversión / Acento: `brand-orange: #FF8A1E`, `brand-orange-dark: #E67A15`, `brand-orange-light: #FFA04A`
* **PROHIBICIÓN ESTRICTA:** Queda terminantemente prohibido usar gradientes o luces ambientales con tintes violetas, púrpuras, amarillos chillones o verdes que desentonen de la identidad corporativa. La barra de navegación debe tener altura estandarizada de **`h-20` (80px)** y el logotipo **`h-28`** centrado para evitar barras sobredimensionadas. En el pie de página (footer), la identidad de marca se expresa de forma canónica en texto institucional: `<a href="/" class="text-xl font-bold text-white tracking-tight mb-3 hover:text-brand-orange transition inline-block">Aizprua S.E.</a>`.
* **BARRA DE PROGRESO DE LECTURA CANÓNICA:** Toda página del sitio debe incluir obligatoriamente la barra de lectura interactiva `#progress-bar` configurada estrictamente con el naranja corporativo:  
  `class="fixed top-0 left-0 h-1 bg-brand-orange z-[60] transition-all duration-75" style="width:0%"`  
  Queda prohibido usar degradados cruzados de azul a naranja (`from-brand-blue to-brand-orange`) en la barra para evitar zonas intermedias violetas o púrpuras.
* **ARQUITECTURA DE ENCABEZADO ANTI-RECORTE EN MÓVIL (SCROLL INFALIBLE):**  
  Para evitar que el logotipo o los botones de la barra de navegación queden mutilados o solapados por la barra superior de anuncios al hacer scroll en dispositivos móviles:
  1. **Barra de Anuncios (`#announcement-bar`):** Debe configurarse obligatoriamente con `relative` (o sin `sticky`). Se desplaza de forma natural con la página sin invadir la pantalla.
  2. **Barra de Navegación Principal (`<header>`):** Debe configurarse estrictamente con `sticky top-0 z-40` (o `z-50`).
  3. **PROHIBICIÓN ESTRICTA:** Queda terminantemente prohibido usar desfases fijos arbitrarios en el header (ej. `sticky top-9` o `top-8`) combinados con barras de anuncio sticky en móvil, ya que el quiebre de texto en pantallas pequeñas altera la altura real de la barra superior y hace que la cabecera quede cortada o desfasada.
  4. **CERO ZOOM EN EL LOGOTIPO DEL HEADER (DESKTOP Y MÓVIL):** Queda terminantemente prohibido aplicar efectos de zoom o escala (`hover:scale-105`, `group-hover:scale-105`, `sm:group-hover:scale-105`, `active:scale-95`, `transform`) al logotipo o a su enlace contenedor en la cabecera (`<header>`), tanto en computadora como en móvil. El logotipo debe mantenerse completamente estático al pasar el cursor o tocarlo.

## ✨ Regla Estricta de Cero Emojis & Uso Obligatorio de Iconos Vectoriales SVG
* **MANDATO OBLIGATORIO:** En toda interfaz web, documento ejecutivo, factura proforma, cotización comercial, botón, badge, selector o componente UI dentro del ecosistema de **Aizprua S.E.**, queda **estrictamente prohibido el uso de emojis gráficos** (como ⚡, ⏳, ✅, 🔹, 💵, 🏦, 📲).
* **ESTÁNDAR VECTORIAL OFICIAL:** Todo icono, símbolo, viñeta o indicador visual debe implementarse obligatoriamente mediante:
  1. **Iconos Vectoriales SVG:** Utilizando **Lucide Icons** (`<i data-lucide="..."></i>`) o SVG inline corporativo.
  2. **Viñetas Tipográficas en Textos:** En mensajes de WhatsApp o textos planos utilizar únicamente la viñeta formal `•` (bullet) o texto institucional limpio.
* **OBJETIVO DE MARCA:** Mantener un perfil visual 100% formal, sobrio y corporativo de nivel consultoría/legal, evitando que los documentos o interfaces luzcan informales o sufran discrepancias de color según la versión del sistema operativo del cliente.

## 📚 Regla de Estructura Editorial & SEO para Artículos de Blog
* **MANDATO OBLIGATORIO:** Todo artículo nuevo o editado en el blog de Aizprua S.E. debe implementar obligatoriamente la arquitectura canónica de alta retención, diseño premium y conversión basada en la plantilla maestra (`articulo-emprender.html` y `plantilla-articulo.html`):

### 🏗️ Secuencia Estructural Obligatoria (Los 15 Componentes en Orden Estricto):
1. **Header Canónico Oficial:** Barra superior de anuncios (`#announcement-bar`) con cupos en naranja y Navbar estandarizada (`h-20` / 80px) con logotipo (`h-28` / 112px) y botón WhatsApp.
2. **Barra de Progreso de Lectura:** `#progress-bar` en naranja de marca (`bg-brand-orange`, `h-1`, `fixed top-0 left-0 z-[60]`).
3. **Contenedor Principal de 2 Columnas (Flex):**
   - `main.flex-grow.py-8.sm:py-12.px-4.sm:px-6.lg:px-8.max-w-7xl.mx-auto.w-full`
   - `div.flex.flex-col.lg:flex-row.gap-8.lg:gap-12.items-start.relative`
4. **Columna Izquierda (Sidebar TOC Flotante):**
   - `aside#guideSidebar.hidden.lg:block.w-72.flex-shrink-0.sticky.top-36.max-h-[calc(100vh-10rem)].overflow-y-auto.custom-scroll.pr-2`
   - Encabezado `Contenido del Artículo` y lista numerada: `01. Introducción`, `02. Resumen Ejecutivo (TL;DR)`, `03. Punto 1...`, etc. Con clases `.nav-doc-link` y `.dot-indicator` sincronizados con Scrollspy.
5. **Columna Derecha (Cuerpo Editorial):**
   - `div.flex-1.min-w-0.max-w-3xl`
   - **5.1. Migas de Pan (Breadcrumbs):** `Inicio / Blog / [Categoría]` con enlaces funcionales.
   - **5.2. Píldora de Categoría:** `bg-brand-orange/10 text-brand-orange px-3.5 py-1 rounded-full border border-brand-orange/20` con texto en mayúsculas pequeñas.
   - **5.3. Título Principal (`<h1>`):** Estilo Natural en Español (Sentence Case): solo la primera letra del título y nombres propios o siglas en mayúscula (`text-2xl sm:text-4xl lg:text-5xl font-black text-slate-900 tracking-tight leading-tight`). Evitar mayúsculas en cada palabra.
   - **5.4. Barra de Autor & Metadatos:**
     - Avatar circular de Arubel (`assets/avatar-arubel.jpg`, `w-8 h-8 rounded-full border border-brand-blue/30`).
     - Nombre: `Arubel Aizprua` (bold).
     - Píldora de tiempo estimado de lectura: `bg-brand-blue/10 text-brand-blue px-2 py-0.5 rounded-full font-bold`.
     - Edición: `Edición Panamá 2026`.
     - 4 Botones de compartir: WhatsApp (`#25D366`), LinkedIn (`#0A66C2`), X (Twitter) y botón Copiar Enlace con feedback `¡Copiado!`.
   - **5.5. Imagen de Portada:** Proporción oficial `654 x 315 px`, esquinas `rounded-3xl overflow-hidden shadow-lg border border-slate-200`, con marca de agua discreta de 10px `AIZPRUA S.E.` abajo a la derecha.
   - **5.6. Introducción Inicial:** Gancho editorial claro con tipografía legible y párrafo introductorio de alto impacto (`text-base sm:text-lg`).
   - **5.7. Resumen Ejecutivo (TL;DR) en 3 Tarjetas:**
     - Contenedor destacado `bg-slate-50 border border-slate-200 rounded-3xl p-6 sm:p-7 shadow-xs`.
     - Título con badge "Resumen Ejecutivo (TL;DR) en 30 segundos".
     - Cuadrícula de 3 columnas (`grid sm:grid-cols-3 gap-4`) con 3 tarjetas blancas (`bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs`) destacando los 3 aprendizajes clave.
   - **5.8. Secciones Numéricas de Contenido:**
     - Encabezados con badges circulares alineados: contenedor `flex items-start gap-3`, badge circular `shrink-0 w-8 h-8 rounded-full bg-brand-blue text-white flex items-center justify-center font-bold text-sm`, y título con `leading-8 m-0`.
     - Callouts destacados de principios legales / alertas DGI / Mitradel con iconos Lucide.
   - **5.9. Tabla Comparativa de Alto Impacto:** Tabla responsiva estructurada que contraste situaciones reales (ej. *Negocio Informal en Riesgo vs. Negocio Blindado con Escudo Preventivo*).
   - **5.10. Lead Magnet & Conversión Temático:** Banner oscuro `bg-slate-900 text-white rounded-3xl p-6 sm:p-8 relative overflow-hidden shadow-2xl` con mockup 3D y botón CTA directo alineado 100% al tema del artículo.
   - **5.11. Acordeón de Preguntas Frecuentes (FAQ):** Mínimo 3 a 5 preguntas directas en elementos `<details class="group bg-white rounded-2xl border border-slate-200 p-4 open:shadow-md">`.
   - **5.12. Barra Inferior de Compartir:** Recuadro `bg-slate-100/80` con botones de WhatsApp y Copiar Enlace.
   - **5.13. Ficha de Autor Inferior:** Tarjeta blanca `rounded-3xl` con foto de Arubel, cargo de fundador, biografía y enlace directo de WhatsApp.
   - **5.14. Artículos Recomendados (Serie Dinámica):** Cuadrícula `#recommended-articles-grid` (`grid grid-cols-1 sm:grid-cols-2 gap-6`) alimentada dinámicamente mediante `blog-recommendations.js` con exactamente 2 tarjetas por serie temática de lectura, auto-excluyendo el artículo actual y con títulos en estilo natural en español (Sentence Case).
6. **Footer Canónico Oficial:** 4 columnas (Marca/Redes, Soluciones, Contacto, Legal) + Copyright 2026.
7. **Botones Flotantes:** Volver arriba (`#scroll-top-btn`) + Botón flotante de WhatsApp.
8. **Scripts Oficiales:** Lucide icons, barra de lectura scroll, scroll to top, copiar enlace, scrollspy en sidebar TOC y `blog-recommendations.js`.


## 📐 Regla Canónica de Alineación y Centrado de Iconos SVG con el Texto (Cero Emojis & Cero Iconos Flotantes)
* **DISTINCIÓN OBLIGATORIA POR ESTRUCTURA Y NÚMERO DE LÍNEAS:**
  1. **Textos de 1 Sola Línea (Badges, Píldoras, Botones breves, Chips, Selectores, Títulos simples):**
     - **Alineación Centrada Estricta:** Debe utilizar OBLIGATORIAMENTE `inline-flex items-center` o `flex items-center`.
     - **Cero márgenes de desfase:** Sin márgenes superiores (`mt-0.5`, `mt-1`) para que el eje central del icono coincida exactamente con el centro óptico del texto.
  2. **Bloques Compuestos (Callouts, Cajas de Alerta, Banners con Título + Párrafo Explicativo):**
     - **Arquitectura Canónica Obligatoria (Opción 1 Oficial):** El icono y el título deben conformar su **propia fila de encabezado** utilizando estrictamente `flex items-center gap-2 mb-1.5` para garantizar un centrado automático y milimétrico al 100% entre el icono y el texto del título.
     - **Párrafo Explicativo:** Se ubica inmediatamente debajo con sangría de alineación visual (`pl-6` cuando el icono mide `w-4 h-4` / 16px) y `leading-relaxed` para que el texto fluya de forma impecable sin desalinear el encabezado:
       ```html
       <div class="bg-slate-50 border border-slate-200 rounded-2xl p-4 mb-6">
           <div class="flex items-center gap-2 mb-1.5">
               <i data-lucide="..." class="w-4 h-4 text-brand-blue shrink-0"></i>
               <h4 class="font-bold text-slate-800 text-xs">[Título de la Alerta o Garantía]</h4>
           </div>
           <p class="text-xs text-slate-600 leading-relaxed pl-6">[Texto explicativo]</p>
       </div>
       ```
     - **PROHIBICIÓN ESTRICTA:** Queda terminantemente prohibido colocar el icono al lado de todo el bloque aplicando `items-center` en el contenedor padre general, lo que provoca que el icono flote en el medio y descienda por debajo del título.
  3. **Listas y Textos Multilínea Continuos (Entregables, Bullets de Beneficios, Trámites de Hoja de Ruta, Párrafos sin título):**
     - **Contenedor:** Debe utilizar OBLIGATORIAMENTE `flex items-start gap-2` (o `gap-2.5`).
     - **Centrado a la Primera Línea:** El icono SVG debe estar **estrictamente centrado a la primera línea de texto**, incorporando `shrink-0 mt-0.5` con texto en `leading-snug`.
     - **PROHIBICIÓN ESTRICTA:** Prohibido usar `items-center` en listas de 2 o más líneas.
  4. **Propiedades Obligatorias del Icono:** Todo SVG / Lucide icon debe incluir `shrink-0` (o `flex-shrink-0`) para evitar aplastamientos por compresión flex.
* **MANDATO DE CERO EMOJIS:** Todo emoji encontrado en cualquier interfaz web o documento debe convertirse inmediatamente a su icono vectorial SVG oficial (`<i data-lucide="..."></i>` o SVG inline).
* **BOTONES DE CONVERSIÓN EN LEAD MAGNETS:** Los botones CTA dobles en banners de lead magnet deben llevar obligatoriamente `w-full sm:w-auto whitespace-nowrap shrink-0` para prevenir que el texto se parta en dos líneas y desplace los iconos lateralmente.

## 🖼️ Regla de Medidas, Proporciones y Portadas de Blog
* **MANDATO OBLIGATORIO DE DIMENSIONES:**
  1. **Portadas Horizontales Oficiales:** Proporción nativa de **`654 x 315 px`** (Aspect ratio: `aspect-[654/315]` o `2.076:1`).
  2. **Contenedor en Cards (`blog.html`):** Debe configurarse OBLIGATORIAMENTE con `relative aspect-[654/315] bg-slate-900 overflow-hidden` y la imagen con `w-full h-full object-cover group-hover:scale-105 transition duration-500`. Esto previene que se corten marcas de agua, textos o elementos superiores/inferiores.
  3. **Portadas Verticales / Mockups (Libros o Guías 1:1 / 3:4):** Deben utilizar OBLIGATORIAMENTE el formato *Showcase Ambiental*:
     ```html
     <div class="relative aspect-[16/9] bg-slate-950 overflow-hidden flex items-center justify-center p-3">
         <img src="..." class="absolute inset-0 w-full h-full object-cover blur-xl opacity-40 scale-125 pointer-events-none">
         <div class="absolute inset-0 bg-slate-950/40 pointer-events-none"></div>
         <img src="..." class="relative z-10 max-h-full w-auto object-contain rounded-xl shadow-2xl group-hover:scale-105 transition duration-500">
     </div>
     ```
* **PROHIBICIÓN ESTRICTA:** Queda terminantemente prohibido sobreponer badges o píldoras (`<span>`) en esquinas de tarjetas si la imagen original ya cuenta con textos, títulos o números en esa misma zona (ej. número «5» en mentalidad).

## 📌 Regla de Arquitectura de Barra Lateral (Sidebar TOC)
* **MANDATO OBLIGATORIO:**
  1. **Exclusividad del Índice:** La barra lateral sticky izquierda (`#guideSidebar`) debe albergar **ÚNICAMENTE** la lista de contenidos (`Contenido del Artículo`).
  2. **Espaciado Canónico Anti-Recorte:** Los enlaces `.nav-doc-link` deben utilizar `px-3 py-1.5 text-xs` con contenedor `space-y-0.5`. Esto asegura que los 13 enlaces quepan holgadamente en cualquier pantalla de laptop de 13" a 16" sin desbordarse.
  3. **Scrollbar Invisible:** Ocultar siempre la barra de scroll nativa con `::-webkit-scrollbar { display: none; }` y `scrollbar-width: none;`.
* **PROHIBICIÓN ESTRICTA:** Queda terminantemente prohibido colocar tarjetas de conversión secundarias o banners de venta al final del `#guideSidebar` cuando el índice tenga más de 6 elementos, para evitar que queden cortadas por la mitad en la parte inferior de la pantalla.

## 🔤 Regla de Capitalización de Títulos de Blog (Estilo Natural en Español / Sentence Case)
* **MANDATO OBLIGATORIO:** En TODO título de artículo de blog (`<h1>`, tarjetas en `blog.html`, metatags `<title>`, enlaces en "Artículos Recomendados" y widgets):
  1. **Estilo Natural en Español (Sentence Case):** Utilizar mayúscula inicial únicamente al principio de la oración y en nombres propios o siglas institucionales (ej. *Panamá*, *DGI*, *CSS*, *APC*). Queda terminantemente prohibido aplicar "Title Case" inglés (poner mayúscula en cada palabra) para evitar sobrecarga visual anti-natural.
  2. **Títulos que Inician con Números:** Si el título inicia con una cifra numérica (ej. *«5 consejos para...»*, *«4 errores fatales...»*, *«Las 7 multas ocultas...»*), la palabra que le sigue y el resto de la frase se escriben en minúsculas, salvo nombres propios o siglas.

## 📐 Regla de Tarjetas de Catálogo y Tienda Online con Altura Idéntica Infalible (Anti-Descuadre)
* **MANDATO OBLIGATORIO:** En cualquier grilla de catálogo de productos o soluciones (`tienda.html` o listados de compra):
  1. **Contenedor Principal de Tarjeta:** Debe incluir obligatoriamente `h-full flex flex-col justify-between`.
  2. **Cuerpo Superior (`.card-body`):** Debe llevar `flex-1 flex flex-col` para absorber el espacio disponible.
  3. **Showcase Visual:** Aspect ratio estándar bloqueado (`aspect-[4/3]`) con la imagen centrada y `max-h-[175px]`.
  4. **Categoría / Pill:** Altura mínima fija `min-h-[1.25rem]`.
  5. **Título (`<h3>`):** Altura mínima fija `min-h-[3.25rem] flex items-center leading-snug` para que títulos de 1 o 2 líneas mantengan exactamente el mismo punto de partida del texto inferior.
  6. **Párrafo Descriptivo:** Altura mínima fija `min-h-[3.75rem] flex items-start text-xs text-slate-600 leading-relaxed`.
  7. **Caja de Entregables:** Mismo número de elementos (exactamente 3 bullets) con contenedor estandarizado `space-y-2 mb-4 bg-slate-50 p-3.5 rounded-2xl border border-slate-100 min-h-[8.5rem] flex flex-col justify-center`. Cada bullet debe implementar obligatoriamente `flex items-start gap-2 text-xs font-medium` con icono `<i data-lucide="..." class="... shrink-0 mt-0.5">` y texto `<span class="leading-snug">` para alineación infalible con la primera línea de letra.
  8. **Bloque Inferior / Acciones:** Con `mt-auto`, contenedor de precio con `min-h-[2.5rem]` y contenedor de botones de acción con altura mínima fija `min-h-[5.5rem] flex flex-col justify-end space-y-2` (botón principal de compra + enlace o badge secundario alineado).
  9. **Arquitectura Responsiva de Precios, Badges y Pagos en Móvil (Anti-Colisión):**
     - En pantallas móviles estrechas (`< 640px` / móviles), amontonar precio anterior, precio actual, badge de descuento y método de pago en una sola fila provoca que los badges se quiebren verticalmente (ej. `50%` / `DCTO`) y que el texto de pago choque contra el badge.
     - **Estructura Canónica de 2 Columnas:**
       - **Columna Izquierda (Precios):** `flex items-baseline gap-1.5 shrink-0` con precio anterior (`line-through`), precio grande y `USD`. En desktop (`sm:`) incluye el badge de descuento al lado con `hidden sm:inline-block whitespace-nowrap`.
       - **Columna Derecha (Beneficios & Pagos en 2 Niveles):** `flex flex-col sm:flex-row items-end sm:items-baseline gap-0.5 sm:gap-2 text-right shrink-0`. En móvil muestra el badge arriba con `inline-block sm:hidden whitespace-nowrap` y el método de pago o garantía abajo con `whitespace-nowrap`.
  10. **Paginación Canónica de Catálogo:** Configurada con paginación dinámica (`PRODUCTS_PER_PAGE = 4`, exactamente 2 filas de 2 columnas en desktop/tablet) sincronizada en tiempo real con los filtros laterales y el buscador, con scroll suave automático (`#products-grid` con `scroll-mt-28`).
* **PROHIBICIÓN ESTRICTA:** Queda terminantemente prohibido forzar badges de descuento y avisos de pago a convivir en una única fila horizontal en móvil sin separación responsiva, o mezclar tarjetas con y sin cajas de entregables en la misma grilla, previniendo que los botones de compra queden desnivelados entre columnas.

## 🛡️ Regla de Diseño Fallback para Productos sin Imagen (Respaldo Visual Permanente)
* **MANDATO OBLIGATORIO:** Cuando un producto o solución en catálogo no cuente con mockup o fotografía, o cuando un archivo de imagen falle al cargar (`onerror`), debe renderizarse de forma obligatoria el componente canónico en código puro con las siguientes especificaciones:
  1. **Contenedor:** `relative bg-gradient-to-br from-slate-900 via-slate-800 to-brand-blue-dark rounded-2xl overflow-hidden mb-4 aspect-[4/3] flex items-center justify-center p-4 border border-slate-700/60 shadow-inner`.
  2. **Icono Central en Relieve:** Círculo `w-14 h-14 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 text-brand-orange mx-auto flex items-center justify-center mb-2 shadow-lg` con icono Lucide representativo (`w-8 h-8`).
  3. **Texto de Identidad:** Texto principal en `text-xs font-bold text-white block` y subtítulo en `text-[10px] text-brand-orange-light font-bold block`.
  4. **Píldoras Superiores:** Badges de formato o entrega en `text-[10px] font-black uppercase px-2.5 py-1 rounded-full shadow-xs`.
  5. **Manejador `onerror` Automático:** Las imágenes de catálogo deben incluir un manejador `onerror="handleProductImageError(this)"` que active de forma inmediata el diseño fallback institucional sin romper la cuadrícula ni mostrar el icono de imagen rota nativo.
* **PROHIBICIÓN ESTRICTA:** Queda terminantemente prohibido dejar tarjetas sin imagen con cajas vacías o iconos rotos del navegador (`broken image`).

## 📐 Regla de Tarjetas de Testimonios con Altura e Identidad Idéntica (Anti-Descuadre Permanente)
* **MANDATO OBLIGATORIO:** En toda cuadrícula, grilla o sección de testimonios de clientes (`principal.html`, landing pages o páginas de producto):
  1. **Grilla Contenedora:** Debe incluir obligatoriamente `grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch` (o el número de columnas respectivo con `items-stretch`).
  2. **Contenedor Principal de la Tarjeta:** Debe llevar OBLIGATORIAMENTE `h-full flex flex-col justify-between`.
  3. **Bloque de Estrellas:** Debe llevar dimensiones fijas con `shrink-0 mb-4`.
  4. **Párrafo del Testimonio (Cita):** Debe utilizar OBLIGATORIAMENTE `flex-1 min-h-[6.5rem] sm:min-h-[7.25rem] flex items-start text-xs sm:text-sm text-slate-700 leading-relaxed italic mb-6`. Esto absorbe cualquier diferencia de líneas entre testimonios cortos y largos sin deformar la tarjeta.
  5. **Ficha Inferior del Autor:** Debe configurarse OBLIGATORIAMENTE con `mt-auto pt-4 border-t border-slate-100 flex items-center gap-3 min-h-[3.75rem] shrink-0`. El logotipo de empresa o avatar de iniciales debe llevar estrictamente `w-10 h-10 rounded-full border border-slate-200/90 bg-white p-1 shrink-0 overflow-hidden` y la imagen `w-full h-full object-contain rounded-full`. Esto garantiza que la línea divisoria (`border-t`) y los logotipos queden alineados exactamente en el mismo milímetro horizontal.
  6. **Textos del Autor:** El contenedor de textos debe llevar `min-w-0` y los textos `truncate` para prevenir que nombres largos o empresas rompan la alineación.
* **PROHIBICIÓN ESTRICTA:** Queda terminantemente prohibido utilizar párrafos de testimonio fluidos sin `flex-1` ni `min-h`, o dejar las fichas de autor sin `mt-auto` ni `min-h`, para evitar que la línea divisoria quede en alturas escalonadas o desniveladas.

## 📝 Regla de Arquitectura para Tests Interactivos, Quizzes y Diagnósticos Empresariales
* **MANDATO OBLIGATORIO:** En todo cuestionario, test interactivo, evaluador o autodiagnóstico (`test-interactivo.html`, quizzes o calculadoras de riesgo):
  1. **Navegación Retroactiva Pre-Finalización (Botón Anterior):**
     - El botón **«Anterior»** (`#prev-btn`) debe estar **100% disponible, visible y destacado** (`bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold px-3.5 py-2 rounded-xl text-xs`) durante todo el flujo de preguntas antes de terminar el test para permitir corregir selecciones accidentales.
     - **Paso 1 / Pregunta 1 (`currentQuestion === 0`):** Debe transformarse dinámicamente en `← Cambiar Perfil` para permitir regresar a la pantalla de perfiles iniciales sin recargar la página.
     - **Preguntas Subsecuentes (`currentQuestion > 0`):** Debe mostrar `← Pregunta Anterior`.
  2. **Memoria y Resalte Visual de Corrección:**
     - Al retroceder con el botón anterior, la opción que el usuario había seleccionado previamente debe resaltarse con un anillo y fondo activo (`ring-2 ring-brand-blue bg-blue-50/40 border-brand-blue`) para que vea con claridad qué marcó por error y pueda corregirla con un solo toque.
  3. **Sello y Bloqueo Post-Finalización (Vista de Resultados):**
     - Una vez contestada la última pregunta y calculados los resultados (`#results-view`), la vista de preguntas y el botón de retroceso deben **ocultarse y bloquearse estrictamente** para preservar la integridad del informe oficial emitido y evitar alteraciones posteriores sin un reinicio voluntario explícito (`restartQuiz()`).
  4. **Alineación Superior Estricta de Selectores e Iconos (`items-start`):**
     - En toda tarjeta de opción táctil multilínea (título + descripción) y en encabezados de pregunta: el contenedor debe utilizar obligatoriamente `flex items-start justify-between` y el bloque izquierdo `flex items-start gap-3`. El selector circular (radio), icono o badge debe llevar obligatoriamente `shrink-0 mt-0.5`.
     - **PROHIBICIÓN ESTRICTA:** Queda terminantemente prohibido usar `flex items-center` en botones de opción o encabezados con texto multilínea para evitar que los selectores o iconos queden flotando en el medio vertical entre el título y la descripción.

## 🖼️ Regla Estricta de Metadatos de Redes Sociales y Open Graph (Anti-Discrepancia de Marca)
* **MANDATO OBLIGATORIO:** En TODA página web nueva o editada del ecosistema Aizprua S.E. (`<head>`), es **estrictamente obligatorio** configurar correctamente las etiquetas Open Graph y Twitter Cards (`og:image`, `og:image:secure_url`, `twitter:image`) respetando el destino temático de cada URL:
  1. **Imagen Canónica Institucional / General (Escudo Oficial):**
     - Toda página institucional, informativa, herramientas de diagnóstico, catálogo o servicios generales (incluyendo `principal.html`, `tienda.html`, `blog.html`, `escuela.html`, `checklist-comercial.html`, `test-interactivo.html`, `test-empresarial.html`, `links.html`, `ruc.html`, `verificador.html`, `privacidad.html`, `terminos.html`, `404.html` y páginas del embudo) debe utilizar OBLIGATORIAMENTE la URL del escudo oficial:
       `https://aizprua.com/assets/aizprua-shield-og.jpg`
     - Especificaciones de metadatos recomendadas:
       ```html
       <meta property="og:image" content="https://aizprua.com/assets/aizprua-shield-og.jpg">
       <meta property="og:image:secure_url" content="https://aizprua.com/assets/aizprua-shield-og.jpg">
       <meta property="og:image:type" content="image/jpeg">
       <meta property="og:image:width" content="1080">
       <meta property="og:image:height" content="1080">
       <meta name="twitter:card" content="summary_large_image">
       <meta name="twitter:image" content="https://aizprua.com/assets/aizprua-shield-og.jpg">
       ```
  2. **Artículos de Blog:** Deben utilizar obligatoriamente su portada oficial individual de alta resolución (`portada-articulo-[slug].png`), nunca imágenes de libros o productos ajenos.
  3. **Páginas de Lead Magnet Específicas:** Páginas de entrega de recursos gratuitos (ej. `recursos.html`, `guia-preventiva.html`) deben usar la portada del recurso correspondiente (`guia-preventiva-cover.jpg`).
  4. **Exclusividad Estricta de `plan-360-og.jpg` y `portada-plan-360.png`:**
     - Esta portada pertenece ÚNICA Y EXCLUSIVAMENTE a las páginas oficiales de venta de ese producto (`plan-360.html` y `plan-360-digital.html`).
* **PROHIBICIÓN ESTRICTA:** Queda terminantemente prohibido usar `plan-360-og.jpg` o `portada-plan-360.png` como imagen por defecto (placeholder) al crear o duplicar páginas nuevas (como `checklist-comercial.html`, `escuela.html`, `tienda.html` o artículos de blog), para evitar que al compartir los enlaces en WhatsApp o redes sociales aparezca la portada de un libro en lugar de la identidad corporativa de la página.

## 🧭 Regla de Consulta Previa para Nuevos Recursos (404, Links y Recursos Gratuitos)
* **MANDATO OBLIGATORIO:** Cada vez que se cree o integre un nuevo recurso, herramienta, guía, diagnóstico, descargable o solución dentro del ecosistema Aizprua S.E., el asistente **debe preguntar obligatoriamente al usuario antes de agregarlo** a las páginas de directorio y accesos rápidos:
  1. **Página de Error (`404.html`):** ¿Deseas incluirlo en la cuadrícula de recursos recomendados?
  2. **Página de Enlaces Bio (`links.html`):** ¿Deseas incluirlo como botón de acceso rápido?
  3. **Página de Descargas (`recursos-gratuitos.html`):** ¿Deseas incluirlo en el catálogo de herramientas y guías gratuitas?
* **PROHIBICIÓN ESTRICTA:** Queda terminantemente prohibido agregar enlaces o tarjetas de un nuevo recurso en `404.html`, `links.html` o `recursos-gratuitos.html` de forma automática o autónoma sin haber obtenido la confirmación y elección expresa del usuario.

## 🔄 Regla de Sincronización Obligatoria Tienda Online ↔ CSV del CRM (`modelo-catalogo.csv`)
* **MANDATO OBLIGATORIO:** El archivo `public/assets/modelo-catalogo.csv` es la plantilla oficial de importación de productos hacia el CRM de la empresa. En toda ocasión donde se realice una modificación en el catálogo:
  1. **Nuevo Producto en Tienda:** Cada vez que se añada un producto a `public/products-data.js` o `public/tienda.html`, es **estrictamente obligatorio** agregarlo simultáneamente a `public/assets/modelo-catalogo.csv` con su código SKU (`codigo`), nombre comercial (`nome`), marca (`marca: Aizprua S.E.`), categoría de CRM (`categoria`), precio en USD (`preco`), costo base (`custo`) y cantidad en stock (`estoque`).
  2. **Eliminación o Desactivación:** Si un producto se retira o se oculta de la tienda online, debe eliminarse de inmediato del archivo `modelo-catalogo.csv`.
  3. **Modificación de Precios o Stock:** Si el precio de venta o el inventario físico disponible cambia (ej. unidades físicas del Plan 360, tazas o hoodies), ambos archivos (`products-data.js` y `modelo-catalogo.csv`) deben actualizarse en el mismo paso.
  4. **Fuente Única de Verdad (Single Source of Truth):** Las propiedades `sku`, `cost` y `stock` deben residir dentro del array `AIZPRUA_PRODUCTS` en `products-data.js`. Para garantizar sincronización infalible, se puede ejecutar el script `sync-catalog.js` para regenerar el CSV sin inconsistencias.
  5. **Privacidad y Exclusión de Git (Secreto Comercial):** Por contener costos de producción internos (`custo`) e inventario real (`estoque`), `public/assets/modelo-catalogo.csv` es un archivo de gestión estrictamente local y confidencial. Debe permanecer excluido en `.gitignore` y queda terminantemente prohibido subirlo a repositorios de GitHub.
  6. **Sincronización con el Catálogo Maestro Markdown (Ubicación Fija e Inamovible):** Todo cambio, adición o retiro de productos en la tienda debe mantenerse sincronizado también en el archivo maestro corporativo de la empresa:
     `C:\Users\Arubel Aizprua\Downloads\Business\Aizprua S.E\5. Tienda\1. Productos y Precios\Catalogo_Maestro_Productos_y_Precios.md`
     **PROHIBICIÓN DE TRASLADO:** Queda **terminantemente prohibido mover, reubicar o cambiar de carpeta** este archivo. Debe permanecer siempre y de forma exclusiva en su ruta de origen (`5. Tienda\1. Productos y Precios\`).
* **PROHIBICIÓN ESTRICTA:** Queda terminantemente prohibido crear productos huérfanos en la tienda sin su correspondiente entrada en el CSV del CRM, o dejar el archivo `modelo-catalogo.csv` o el `Catalogo_Maestro_Productos_y_Precios.md` desfasados respecto al catálogo público visible.

## 📚 Regla de Respaldo y Sincronización Editorial Blog ↔ Markdown (`4. Blog y Afiliaciones`)
* **MANDATO OBLIGATORIO:** Cada artículo publicado en el blog web (`public/articulo-*.html`) debe contar con su correspondiente copia documental en formato **Markdown limpio (`.md`)** en la carpeta corporativa:
  `C:\Users\Arubel Aizprua\Downloads\Business\Aizprua S.E\4. Blog y Afiliaciones\`
* **ACCIONES DE SINCRONIZACIÓN:**
  1. **Nuevo Artículo en Blog:** Al crear un nuevo artículo en la web, es **estrictamente obligatorio** generar su versión en Markdown en la carpeta `4. Blog y Afiliaciones` con el formato limpio de títulos, resumen ejecutivo (TL;DR), secciones de contenido, ejemplos prácticos y FAQs.
  2. **Modificación de Artículo Existente:** Si se edita el contenido de un artículo en el blog web, debe actualizarse simultáneamente su documento Markdown en `4. Blog y Afiliaciones`.
  3. **Script de Automatización:** Para sincronizar o regenerar todos los artículos de forma matemática e instantánea, se puede ejecutar:
     ```bash
     npm run sync-blog
     ```
     o `node scripts/export-blog-to-markdown.js`.
* **PROHIBICIÓN ESTRICTA:** Queda terminantemente prohibido guardar código HTML crudo (con `<div>`, clases de CSS o scripts) en la carpeta `4. Blog y Afiliaciones`. Dichos archivos deben ser documentos de texto enriquecido puro en Markdown legibles y portables.

## 📐 Regla Canónica de Menús Desplegables Flotantes Personalizados (Separación Física & Anti-Pegado)
* **MANDATO OBLIGATORIO:** En todo documento ejecutivo, cotización, factura proforma, panel interactivo, formulario comercial o interfaz web del ecosistema **Aizprua S.E.**, los selectores de opciones deben implementarse obligatoriamente mediante **menús desplegables flotantes personalizados** (`.custom-dropdown`) respetando la siguiente arquitectura:
  1. **Separación Vertical Física Obligatoria (`mt-2` / 8px):** El menú desplegable (`.dropdown-menu`) debe contar estrictamente con `mt-2` (8px de separación vertical física) respecto al botón principal desencadenante. Esto previene que la lista de opciones quede pegada o adherida al borde inferior del campo, otorgando aire y elevación visual.
  2. **Estética y Elevación Visual:** Contenedor con esquinas redondeadas (`rounded-xl`), borde corporativo sutil (`border border-slate-700` en temas oscuros o `border-slate-200` en temas claros) y sombra de elevación profunda (`shadow-2xl` o `shadow-xl`) con divisor entre opciones (`divide-y`).
  3. **Flecha Indicadora (Chevron) Vectorial:** Utilizar obligatoriamente el icono vectorial Lucide `<i data-lucide="chevron-down" class="dropdown-chevron ... transition-transform duration-200"></i>` con margen y `shrink-0`. Debe rotar a 180° (`rotate-180`) de manera fluida al abrirse el menú. Queda estrictamente prohibido usar la flecha nativa apretada de los navegadores.
  4. **Patrón de Sincronización con Input Oculto (`<input type="hidden">`):** Todo selector personalizado debe encapsular un `<input type="hidden" id="..." value="..." onchange="...">` dentro del contenedor `.custom-dropdown` para preservar al 100% la compatibilidad con funciones de cálculo, guardado en `localStorage`, exportación o pasarela sin alterar las llamadas directas por ID en JavaScript.
  5. **Manejadores de Interacción Estándar:**
     - Función `toggleDropdown(btn)` para abrir/cerrar.
     - Cierre automático al hacer clic fuera del menú mediante listener global `document.addEventListener('click', ...)`.
     - Cierre automático de los demás desplegables al abrir uno nuevo (`closeAllDropdowns()`).
     - Función `setCustomDropdownValue(id, value, customText)` para sincronizar etiquetas dinámicamente desde código (ej. carga de borradores, plantillas rápidas o traspaso de cotización a factura).
  6. **Limpieza Absoluta en Impresión (`@media print`):** En hojas imprimibles (PDF / papel), las flechas y menús desplegables deben ocultarse de forma estricta:
     ```css
     .dropdown-chevron, .dropdown-menu {
         display: none !important;
     }
     ```
     El botón desencadenante debe renderizarse como texto limpio continuo sin apariencia de botón ni flechas.
* **PROHIBICIÓN ESTRICTA:** Queda terminantemente prohibido utilizar elementos nativos `<select>` sin estilar en interfaces comerciales ejecutivas donde la lista emergente nativa aparezca adherida o pegada al botón sin separación vertical, o donde la flecha nativa del sistema operativo quede aprisionada contra el texto.

## 🔤 Regla Anti-Palabras Huérfanas en Titulares de Sección para Escritorio (Desktop Continuous Heading)
* **MANDATO OBLIGATORIO:** En todo titular principal de sección (`<h2>` o encabezados de alto impacto) en páginas de aterrizaje, páginas institucionales o catálogos del ecosistema **Aizprua S.E.** (`principal.html`, `llave-en-mano.html`, `conferencias.html`, `tienda.html`, `escuela.html`, etc.):
  1. **Cero Palabras Huérfanas en Escritorio:** En pantallas de escritorio (`lg:` ≥ 1024px), queda **estrictamente prohibido** permitir que un titular se quiebre dejando una única palabra o sigla solitaria descolgada en la segunda línea (ej. *«¿Qué Arriesgas Operando sin Estructura»* / *«Legal?»*, *«Empresarios que hoy operan con»* / *«tranquilidad»*, *«Tres Modalidades Diseñadas para Generar»* / *«Resultados»*, o *«Aizprua»* / *«S.E.»*).
  2. **Amplitud Responsiva del Contenedor:** Los contenedores de cabecera de sección centrada deben configurarse obligatoriamente con amplitud proporcional en escritorio utilizando `max-w-3xl lg:max-w-4xl` o `max-w-3xl lg:max-w-5xl` (nunca restringidos a un `max-w-2xl` rígido en desktop si el titular supera los 35 caracteres).
  3. **Despliegue Continuo de Impacto (`lg:whitespace-nowrap`):** En titulares de hasta 60 caracteres que conformen una sola idea ejecutiva contundente, debe aplicarse estrictamente la clase `lg:whitespace-nowrap` en el elemento `<h2>` para asegurar una sola línea horizontal continua, fluida y de máxima autoridad visual.
  4. **Preservación Responsiva en Móvil y Tablet:** En dispositivos móviles y tablets (< 1024px), el titular debe mantener su flujo natural multilínea flexible (sin `whitespace-nowrap`), permitiendo que el texto quiebre equilibradamente en dos renglones sin desbordar la pantalla ni generar scroll horizontal.
* **PROHIBICIÓN ESTRICTA:** Queda terminantemente prohibido encerrar titulares en contenedores angostos artificiales (`max-w-2xl` o `max-w-xl` fijos) en escritorio que desfiguren el ritmo tipográfico y provoquen palabras viudas/huérfanas al final del renglón.

## 🧮 Regla Canónica de Cálculos Fiscales, Moneda y Retenciones de Panamá (DGI & Facturación)
* **MANDATO OBLIGATORIO:** En todo documento financiero, cotización comercial, factura proforma, simulador de crédito o pasarela de cobro del ecosistema **Aizprua S.E.** (`cotizacion.html`, `factura.html`, `calculadora-precios.html`, `tienda.html`, etc.):
  1. **Moneda Oficial & Formato:** Todo valor monetario debe expresarse en Dólares de los Estados Unidos (USD / moneda de curso legal en Panamá) formateado obligatoriamente con separador de miles y exactamente 2 decimales: `$X,XXX.XX USD`.
  2. **Cálculo Matemático Oficial del ITBMS (7%):** El Impuesto de Transferencia de Bienes Muebles y Servicios (ITBMS) se calcula estrictamente como el 7% sobre el subtotal imponible, utilizando redondeo bancario de precisión para prevenir discrepancias de centavos:
     ```javascript
     const itbms = Math.round((subtotal * 0.07 + Number.EPSILON) * 100) / 100;
     ```
  3. **Mecanismo de Retención Fiscal del ITBMS (50% DGI):** Si el cliente es un Agente de Retención certificado ante la Dirección General de Ingresos (DGI) o una entidad estatal, la retención aplicable es **estrictamente el 50% sobre el monto del ITBMS generado**, y se resta del total a pagar:
     ```javascript
     const retencionITBMS = aplicaRetencion ? Math.round((itbms * 0.50 + Number.EPSILON) * 100) / 100 : 0;
     const totalPagar = subtotal + itbms - retencionITBMS;
     ```
     **PROHIBICIÓN ESTRICTA:** Queda terminantemente prohibido calcular la retención fiscal sobre el subtotal o sobre el total con impuesto incluido; en Panamá la retención legal de honorarios profesionales de intermediación es del 50% del ITBMS.
  4. **Formato Institucional de RUC y DV:** En todo comprobante fiscal o ficha de cliente, el Registro Único de Contribuyente (RUC) debe documentarse con sus guiones oficiales correspondientes y su Dígito Verificador (DV) obligatorio (ej. *155718245-2-2023 DV 45* o *8-765-1234 DV 12*).

## 🖨️ Regla de Impresión y Exportación a PDF para Documentos Ejecutivos
* **MANDATO OBLIGATORIO:** En todo documento formal imprimible o exportable a PDF (`cotizacion.html`, `factura.html`, `informe-diagnostico.html`, `hoja-de-ruta.html`):
  1. **Limpieza Absoluta en `@media print`:** La hoja impresa debe lucir como un documento corporativo de firma legal de alta fidelidad, ocultando sin excepción:
     ```css
     @media print {
         #announcement-bar, header, nav, #whatsapp-float, .btn-action, .no-print,
         .dropdown-chevron, .dropdown-menu, #mobile-menu, button:not(.printable) {
             display: none !important;
         }
     }
     ```
  2. **Protección Anti-Quiebre de Tablas (`break-inside: avoid`):** Toda tabla de partidas, resumen de impuestos, cuadro de firmas y cuentas bancarias debe incorporar obligatoriamente `page-break-inside: avoid; break-inside: avoid;` para prevenir que una tabla o el bloque de totales quede partido por la mitad entre dos páginas.
  3. **Fidelidad Cromática y Fondos Corporativos:** Mantener activos los contrastes suaves de tabla mediante:
     ```css
     -webkit-print-color-adjust: exact;
     print-color-adjust: exact;
     ```
  4. **Paginación Oficial:** Formato estándar tamaño Carta (Letter / 8.5" x 11") con márgenes de seguridad de 12 mm a 15 mm en los cuatro costados.

## 📲 Regla de Enlaces y Protocolo de Conversión a WhatsApp Oficial
* **MANDATO OBLIGATORIO:** En todo botón de llamado a la acción (CTA), enlace de contacto o atención al cliente que dirija a WhatsApp dentro de cualquier página o plantilla:
  1. **Número Oficial Único Canónico:** Utilizar estrictamente el enlace oficial internacional con código de país 507:
     `https://wa.me/50765461527`
     **PROHIBICIÓN:** Prohibido usar prefijos con signos más (`+507`), espacios, guiones o enlaces api (`api.whatsapp.com`) que puedan fallar en aplicaciones nativas de iOS o Android.
  2. **Atributos de Apertura Segura:** Todo enlace externo a WhatsApp debe incorporar obligatoriamente:
     `target="_blank" rel="noopener noreferrer"`
  3. **Codificación Paramétrica Obligatoria (`encodeURIComponent`):** Todo mensaje predeterminado (`?text=...`) debe redactarse en español formal, contextualizado al servicio de la página (ej. cotizaciones, conferencias, trámites) y codificado con `encodeURIComponent` si se inyecta por JavaScript, previniendo caracteres corruptos o saltos de línea inválidos en navegadores móviles.
  4. **Estándar Visual Vectorial:** Utilizar siempre el icono oficial de Lucide `<i data-lucide="message-circle"></i>` con color corporativo `#25D366` o blanco puro sobre fondo verde WhatsApp.

## 🛒 Regla de Resiliencia y Persistencia del Carrito de Compras (Local Storage)
* **MANDATO OBLIGATORIO:** En la tienda online (`tienda.html`), catálogo interactivo y carrito lateral (*Cart Drawer*):
  1. **Encapsulamiento Seguro de `localStorage`:** Toda lectura, escritura o eliminación en almacenamiento local debe estar obligatoriamente protegida dentro de bloques `try...catch`:
     ```javascript
     function getCartItems() {
         try {
             return JSON.parse(localStorage.getItem('aizprua_cart') || '[]');
         } catch (e) {
             console.warn('Almacenamiento local bloqueado o no disponible:', e);
             return [];
         }
     }
     ```
     Esto previene bloqueos catastróficos de JavaScript en navegadores con navegación privada estricta (ej. Safari iOS Private Browsing).
  2. **Sincronización Reactiva del Contador (`#cart-count-badge`):** Cualquier adición, cambio de unidades o eliminación de un producto debe despachar inmediatamente la actualización visual del badge numérico en el botón del carrito:
     ```javascript
     if (badge) {
         badge.textContent = totalQty;
         badge.classList.toggle('hidden', totalQty === 0);
     }
     ```
  3. **Sanitización de Datos y Cero Precios Fantasma:** Antes de abrir la pasarela de pago o transferir el pedido a WhatsApp, el carrito debe verificar que los IDs y precios de los productos coincidan con el catálogo vigente, evitando compras con precios desactualizados en caché.

## 🌐 Regla de Rutas Canónicas Limpias y SEO Multiplataforma (Clean URLs)
* **MANDATO OBLIGATORIO:** En todo el árbol de navegación del sitio web servido por Express (`server.js`):
  1. **Cero Extensiones `.html` en Enlaces Internos:** Toda referencia en menús de navegación, botones de llamado a la acción, migas de pan (breadcrumbs) y enlaces del pie de página debe utilizar **rutas limpias canónicas** sin la terminación `.html`:
     - Correcto: `href="/tienda"`, `href="/escuela"`, `href="/blog"`, `href="/conferencias"`, `href="/test-interactivo"`
     - Prohibido: `href="/tienda.html"`, `href="/escuela.html"`, `href="blog.html"`
  2. **Etiqueta Canónica Obligatoria:** Toda página debe incluir en su `<head>` la URL canónica absoluta con protocolo seguro HTTPS:
     `<link rel="canonical" href="https://aizprua.com/[ruta-limpia]">`
  3. **Metatags Open Graph & Twitter Cards Completos:** Cada página debe contar con su bloque SEO social completo: `og:title`, `og:description`, `og:image` (imagen válida existente en `/assets/`), `og:url`, `og:site_name="Aizprua S.E."` y `og:locale="es_PA"`.

## 🔒 Regla de Privacidad y Cumplimiento de la Ley 81 de Protección de Datos (Panamá)
* **MANDATO OBLIGATORIO:** En cumplimiento de la **Ley 81 de 2019 de Protección de Datos Personales** de la República de Panamá y su Decreto Ejecutivo 285 de 2021:
  1. **Consentimiento Informado en Formularios:** En toda interfaz web que capture datos personales o comerciales de clientes (nombre, correo electrónico, teléfono, número de RUC, detalles contables o respuestas del test interactivo):
     - Debe incluirse una leyenda clara de privacidad con enlace directo a [`/privacidad`](/privacidad):
       ```html
       <p class="text-[11px] text-slate-500 mt-2">
           Tus datos están protegidos bajo la Ley 81 de 2019. Consulta nuestra 
           <a href="/privacidad" class="underline hover:text-brand-blue">Política de Privacidad</a>.
       </p>
       ```
  2. **Prohibición Estricta de Fuga de Datos:** Queda **terminantemente prohibido** registrar números de cédula, RUCs reales de clientes, contraseñas, correos privados o balances contables en repositorios de Git públicos, archivos de ejemplo (`.example`) o en salidas de depuración `console.log` en código de producción.
  3. **Derechos ARCO y Supresión de Datos Locales:** En aplicaciones con memoria en navegador (`cotizacion.html`, `factura.html`), se debe proveer un mecanismo claro (botón «Nuevo / Limpiar») para que el usuario pueda vaciar su información almacenada en `localStorage` cuando lo desee.

## 🗺️ Regla Estricta de Sincronización del Catálogo Maestro & Enlaces (`panel.html` & `MAPA_PAGINAS.md`)
* **MANDATO OBLIGATORIO:** Ante cualquier creación, renombre, cambio de URL o eliminación de una página HTML en `public/`:
  1. **Actualización Inmediata y Simultánea:**
     - **En el Centro de Mando Visual:** Agregar, modificar o remover inmediatamente el objeto de la página en `PAGES_DB` dentro de `public/panel.html`, manteniendo el conteo de páginas actualizado.
     - **En la Ficha Maestra:** Agregar, modificar o remover la fila correspondiente en la tabla de `MAPA_PAGINAS.md`.
  2. **Auditoría Anti-Enlaces Rotos:** Al eliminar o renombrar un archivo, se debe verificar y actualizar todo enlace interno en menús de navegación (`<header>`, `<footer>`), tarjetas de blog y botones de llamado a la acción para prevenir errores 404 a los visitantes.
  3. **Ruta Limpia Canónica Oficial:** Registrar siempre la URL limpia canónica sin extensión `.html` para producción (`https://aizprua.com/[ruta]`).
  4. **Protección de Privacidad:** Toda página administrativa, interna, panel o entorno de prueba debe incorporar obligatoriamente la etiqueta `<meta name="robots" content="noindex, nofollow">` para evitar su indexación en motores de búsqueda.

## 🔻 Regla Canónica de Tipografía y Tamaños de Letra en Pie de Página (Footer)
* **MANDATO OBLIGATORIO:** En todo pie de página (`<footer>`) de cualquier página del ecosistema de **Aizprua S.E.** (landing pages, blog, herramientas, embudos y páginas de gracias), la jerarquía de tamaños de letra debe seguir de forma estricta el estándar de [`public/principal.html`](/principal.html):
  1. **Nombre de Marca / Logo Tipográfico (Columna 1):**
     - Tamaño: `text-xl` (20px)
     - Clases canónicas: `<a href="/" class="text-xl font-bold text-white tracking-tight mb-3 hover:text-brand-orange transition inline-block">Aizprua S.E.</a>`
  2. **Párrafo Descriptivo / Eslogan de Marca (Columna 1):**
     - Tamaño: `text-sm` (14px) con `text-slate-400`
     - Clases canónicas: `<p class="text-sm text-slate-400 mb-3">...</p>`
     - **PROHIBICIÓN ESTRICTA:** Queda prohibido usar `text-xs` en este párrafo institucional.
  3. **Títulos de Columnas (`<h4>`):**
     - Tamaño: Base estándar (`text-base` / 16px sin clase reductora)
     - Clases canónicas: `<h4 class="font-bold text-white mb-4">...</h4>`
     - **PROHIBICIÓN ESTRICTA:** Prohibido forzar `text-sm` o `text-xs` en los encabezados `<h4>` del footer.
  4. **Listas y Enlaces de Navegación (`<ul>`):**
     - Tamaño: `text-sm` (14px) con `text-slate-400`
     - Clases canónicas: `<ul class="space-y-2 text-sm text-slate-400">`
     - **PROHIBICIÓN ESTRICTA:** Prohibido usar `text-xs` en los listados de soluciones, contacto o legal.
  5. **Barra / Párrafo Inferior de Copyright:**
     - Tamaño: `text-xs` (12px) con `text-slate-400`
     - Clases canónicas:
       - En footer completo: `<div class="border-t border-slate-800 pt-8 text-center text-xs text-slate-400">&copy; [AÑO] Aizprua S.E. Firma Legal y Empresarial en Panamá. Todos los derechos reservados.</div>`
       - En footers simplificados (páginas de gracias o descarga): `<footer class="bg-slate-900 text-slate-400 py-8 text-center text-xs border-t border-slate-800 mt-auto">...</footer>`
     - **PROHIBICIÓN ESTRICTA:** Prohibido usar `text-sm` en la línea de copyright inferior.

## 🪟 Regla Canónica de Pop-ups, Modales y Lightboxes de Conversión (`banco-popups.html`)
* **MANDATO OBLIGATORIO:** Todo pop-up, modal o ventana emergente implementado en el ecosistema debe seguir estrictamente los 5 modelos de conversión y los estándares UX/UI catalogados en [`public/banco-popups.html`](/banco-popups):
  1. **Los 5 Modelos Oficiales de Conversión:**
     - **Modelo 01 (Flyer VIP de Taller / Evento):** Poster visual oscuro con conferencista Arubel Aizprua, tipografía impactante en blanco/rojo, avatar circular exterior con borde cian (`#00E5FF`) y tarjeta inferior blanca con botón dorado de conversión inmediata (`#FFBA08` `ELEGIR MI OPCIÓN →`).
     - **Modelo 02 (Descarga de Guía PDF / Lead Magnet):** Contenedor blanco con showcase de mockup 3D en gradiente oscuro, formulario directo (input de correo) y botón naranja de descarga (`brand-orange`).
     - **Modelo 03 (Test / Diagnóstico Express de 3 Minutos):** Tarjeta con barra de progreso, 3 opciones interactivas en tarjetas táctiles seleccionables y avance guiado.
     - **Modelo 04 (Exit-Intent / Oferta de Retención):** Lightbox de última oportunidad con temporizador de cuenta regresiva (15:00 min) y descuento exclusivo antes de abandonar la pestaña.
     - **Modelo 05 (Slide-in Toast Discreto):** Notificación flotante en esquina inferior derecha (`fixed bottom-6 right-6 z-[90]`) con micro-mockup y botón de acceso rápido sin interrumpir la lectura completa.
  2. **Estándares Técnicos y Accesibilidad Obligatoria:**
     - **Backdrop:** `fixed inset-0 z-[100] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 modal-hidden` con clase `.modal-backdrop`.
     - **Animación:** `.modal-content` con `transition: transform 0.25s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.25s ease-out` que transiciona desde `scale(0.95) translateY(10px)` hasta su tamaño natural.
     - **Botón Cerrar Flotante Exterior:** Ubicado obligatoriamente en `absolute -top-3.5 -right-3.5 z-40 w-9 h-9 rounded-full bg-white hover:bg-slate-100 text-slate-900 flex items-center justify-center transition shadow-2xl cursor-pointer hover:scale-110` con icono Lucide `<i data-lucide="x" class="w-4 h-4 stroke-[2.5]"></i>`.
     - **Cierre Multifunción:** Obligatorio permitir cierre al hacer clic fuera del modal (`handleBackdropClick`), al pulsar la tecla `Escape` (`keydown`), y bloquear el scroll de fondo añadiendo `overflow-hidden` al `<body>`.

## 📝 Regla de Usabilidad en Formularios y Textareas (`resize-y` Obligatorio)
* **MANDATO OBLIGATORIO:** En todo formulario de agendamiento, diagnóstico empresarial, cotizador o solicitud de propuesta formal (`agendar.html`, `formulario-diagnostico.html`, `conferencias.html`, `informe-diagnostico.html`):
  1. **Redimensionamiento Vertical Permitido:** Todo campo `<textarea>` debe incorporar obligatoriamente la clase `resize-y` junto con una altura mínima cómoda (`min-h-[100px]` o `min-h-[120px]`).
  2. **PROHIBICIÓN ESTRICTA:** Queda **terminantemente prohibido usar `resize-none`** en áreas de texto donde el cliente deba exponer su situación jurídica, societaria o tributaria, ya que bloquea visualmente la redacción y deteriora severamente la experiencia de usuario.

## 🔘 Regla Anti-Colisión de Botones Flotantes Globales (Stack Derecho: Volver Arriba + WhatsApp)
* **MANDATO OBLIGATORIO:** En cualquier página del sitio web que incluya el botón de scroll hacia arriba y el botón flotante de WhatsApp:
  1. **Contenedor Unificado en un Solo Eje:** Ambos elementos deben residir obligatoriamente dentro de un contenedor padre común:
     ```html
     <div class="fixed bottom-6 right-6 z-[90] flex flex-col items-center gap-5 pointer-events-none">
         <!-- Botón Scroll to Top -->
         <button id="scroll-top-btn" onclick="scrollToTop()" class="... pointer-events-auto ...">...</button>
         <!-- Botón WhatsApp Flotante -->
         <a href="..." class="whatsapp-btn ... pointer-events-auto ...">...</a>
     </div>
     ```
  2. **Prevención de Colisión y Bloqueos de Clic:** El contenedor padre debe llevar `pointer-events-none` para no bloquear clics en el contenido subyacente de la página, y los botones internos deben llevar `pointer-events-auto`.
  3. **PROHIBICIÓN ESTRICTA:** Queda terminantemente prohibido anclar el botón de "Volver Arriba" y el botón de WhatsApp con posiciones fijas independientes (ej. ambos con `fixed bottom-6 right-6`), lo que provoca que un botón quede montado encima del otro e inhabilite su uso.

## 🛡️ Regla de Logotipo Institucional en Barra de Navegación (Prohibición de `logo.png`)
* **MANDATO OBLIGATORIO:** En toda barra de navegación principal (`<header>`):
  1. **Archivo Vectorial Canónico Oficial:** El logotipo debe referenciar exclusivamente el SVG vectorial:
     `assets/LOGOS PARA DIGITAL INDIVIDUALES-07.svg`
  2. **Fallback Obligatorio de Seguridad:** Debe incluir un manejador `onerror` apuntando al logo alternativo vectorial:
     `onerror="this.onerror=null; this.src='assets/logo-aizprua-navbar.svg';"`
  3. **Dimensiones Estandarizadas:**
     - En barras de navegación institucionales de `h-20` (80px): Altura de logotipo de `h-16 w-auto object-contain` (o `h-28` centrado en landing pages canónicas).
  4. **PROHIBICIÓN ESTRICTA:** Queda **terminantemente prohibido referenciar `assets/logo.png`**, ya que dicho archivo de mapa de bits no existe en el repositorio y genera errores de imagen rota.











