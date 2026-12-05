const cheerio = require('cheerio');
const { fetchUrl, checkSslCertificate } = require('./scanner-engine');

/**
 * Normaliza texto para comparar keywords sin distinción de tildes ni mayúsculas.
 */
function normalizeText(str = '') {
  return String(str)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

/**
 * Extrae todos los objetos JSON-LD declarados en la página.
 */
function extractJsonLd($) {
  const schemas = [];
  const types = new Set();

  $('script[type="application/ld+json"]').each((_, el) => {
    const raw = $(el).html();
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw);
      const collect = (node) => {
        if (!node || typeof node !== 'object') return;
        if (Array.isArray(node)) {
          node.forEach(collect);
          return;
        }
        schemas.push(node);
        if (node['@type']) {
          const t = Array.isArray(node['@type']) ? node['@type'] : [node['@type']];
          t.forEach((item) => types.add(String(item)));
        }
        if (Array.isArray(node['@graph'])) {
          node['@graph'].forEach(collect);
        }
      };
      collect(parsed);
    } catch (e) {
      // Ignorar JSON-LD mal formado para no detener auditoría
    }
  });

  return { schemas, types: Array.from(types) };
}

/**
 * Evalúa un sitio web frente a los 6 bloques de los 65 Factores SEO 2026.
 * @param {string} rawUrl - URL pública a auditar.
 * @param {string} targetKeyword - Keyword principal opcional para evaluación semántica.
 */
async function runSeoAudit(rawUrl, targetKeyword = '') {
  if (!rawUrl || typeof rawUrl !== 'string') {
    throw new Error('Debes proporcionar una URL válida.');
  }

  let url = rawUrl.trim();
  if (!/^https?:\/\//i.test(url)) {
    url = 'https://' + url;
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(url);
  } catch (e) {
    throw new Error('Formato de URL inválido. Ejemplo: https://tudominio.com');
  }

  if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
    throw new Error('Solo se admiten protocolos HTTP o HTTPS.');
  }

  const origin = parsedUrl.origin;
  const domain = parsedUrl.hostname;
  const normalizedKw = normalizeText(targetKeyword);

  // 1. Descarga de página principal y recursos técnicos en paralelo
  const pageResult = await fetchUrl(url, 9500);
  if (!pageResult.ok && pageResult.status === 0) {
    throw new Error(`No fue posible conectar con ${url}: ${pageResult.error || 'Error de red'}`);
  }

  const finalUrl = pageResult.finalUrl || url;
  let finalParsed = parsedUrl;
  try {
    finalParsed = new URL(finalUrl);
  } catch (e) {
    finalParsed = parsedUrl;
  }

  const notFoundProbe = `/seo-test-404-${Math.random().toString(36).slice(2, 8)}`;
  const [robotsRes, sitemapRes, notFoundRes, sslRes] = await Promise.all([
    fetchUrl(`${finalParsed.origin}/robots.txt`, 4500),
    fetchUrl(`${finalParsed.origin}/sitemap.xml`, 4500),
    fetchUrl(`${finalParsed.origin}${notFoundProbe}`, 4500),
    checkSslCertificate(finalParsed.hostname, 4500),
  ]);

  const html = pageResult.body || '';
  const $ = cheerio.load(html);
  const headers = pageResult.headers || {};
  const { types: schemaTypes, schemas } = extractJsonLd($);

  const checks = [];
  const addCheck = (id, factorNum, category, title, status, detail, recommendation) => {
    checks.push({
      id,
      factorNum,
      category,
      title,
      status, // 'pass' | 'warning' | 'fail'
      detail,
      recommendation,
    });
  };

  // ==========================================================
  // BLOQUE 1: CONTENIDO & SEMÁNTICA
  // ==========================================================
  const h1Elements = $('h1');
  const h1Count = h1Elements.length;
  const h1Text = h1Elements.first().text().replace(/\s+/g, ' ').trim();
  const h1HasKw = !normalizedKw || normalizeText(h1Text).includes(normalizedKw);

  if (h1Count === 1 && h1Text.length >= 10 && h1HasKw) {
    addCheck(
      'h1-unico',
      2,
      'contenido',
      'H1 Único y Orientado a Keyword',
      'pass',
      `1 etiqueta H1 detectada ("${h1Text.slice(0, 75)}${h1Text.length > 75 ? '...' : ''}")${normalizedKw ? ' e incluye tu keyword' : ''}.`,
      'Mantén un solo H1 descriptivo alineado con la intención principal de búsqueda.'
    );
  } else if (h1Count === 0) {
    addCheck(
      'h1-unico',
      2,
      'contenido',
      'H1 Único y Orientado a Keyword',
      'fail',
      'No se encontró ninguna etiqueta <h1> en el documento HTML.',
      'Agrega exactamente un <h1> visible al inicio con la keyword principal.'
    );
  } else {
    const reasons = [];
    if (h1Count > 1) reasons.push(`hay ${h1Count} etiquetas H1`);
    if (h1Text.length < 10) reasons.push('el texto del H1 es demasiado corto');
    if (!h1HasKw) reasons.push(`no contiene la keyword "${targetKeyword}"`);
    addCheck(
      'h1-unico',
      2,
      'contenido',
      'H1 Único y Orientado a Keyword',
      'warning',
      `Requiere ajuste: ${reasons.join(', ')}.`,
      'Usa un único <h1> descriptivo por URL con tu palabra clave cerca del inicio.'
    );
  }

  // Factor #3: Keyword en los primeros caracteres / primer párrafo
  const $cleanBody = cheerio.load(html);
  $cleanBody('script, style, noscript, svg, header, nav, footer').remove();
  const cleanText = $cleanBody('body').text().replace(/\s+/g, ' ').trim();
  const firstParagraphText = $cleanBody('main p, article p, p').first().text().replace(/\s+/g, ' ').trim();
  const openingSlice = (firstParagraphText || cleanText).slice(0, 180);

  if (normalizedKw) {
    const inOpening = normalizeText(openingSlice).includes(normalizedKw);
    addCheck(
      'kw-inicio',
      3,
      'contenido',
      'Keyword en Primeros Caracteres',
      inOpening ? 'pass' : 'warning',
      inOpening
        ? `Tu keyword "${targetKeyword}" aparece desde el inicio del texto principal.`
        : `Tu keyword "${targetKeyword}" no aparece en los primeros 180 caracteres visibles.`,
      'Incluye la palabra clave de forma natural dentro de las primeras dos frases.'
    );
  } else {
    addCheck(
      'kw-inicio',
      3,
      'contenido',
      'Apertura de Contenido Visible',
      openingSlice.length >= 60 ? 'pass' : 'warning',
      openingSlice.length >= 60
        ? `Primer párrafo claro detectado (${openingSlice.length} caracteres iniciales analizables).`
        : 'Poco texto introductorio visible antes de bloques o scripts.',
      'Coloca un párrafo introductorio claro con tu keyword principal arriba de la página.'
    );
  }

  // Factor #4: Jerarquía H2-H6
  const h2Count = $('h2').length;
  const h3Count = $('h3').length;
  if (h2Count >= 2) {
    addCheck(
      'jerarquia-headings',
      4,
      'contenido',
      'Jerarquía de Encabezados H2-H6',
      'pass',
      `${h2Count} subtítulos H2 y ${h3Count} H3 estructuran el contenido.`,
      'Conserva el orden lógico H1 -> H2 -> H3 sin saltar niveles.'
    );
  } else if (h2Count === 0 && h3Count > 0) {
    addCheck(
      'jerarquia-headings',
      4,
      'contenido',
      'Jerarquía de Encabezados H2-H6',
      'fail',
      `Se encontraron ${h3Count} etiquetas H3 pero ningún H2 (salto de nivel H1 -> H3).`,
      'Usa etiquetas H2 para los bloques principales antes de usar H3.'
    );
  } else {
    addCheck(
      'jerarquia-headings',
      4,
      'contenido',
      'Jerarquía de Encabezados H2-H6',
      'warning',
      `Solo se detectó ${h2Count} subtítulo H2 en la página.`,
      'Divide la página en secciones claras usando al menos 2 o 3 subtítulos H2.'
    );
  }

  // Factor #6: Profundidad y extensión
  const words = cleanText ? cleanText.split(/\s+/).filter((w) => w.length > 1) : [];
  const wordCount = words.length;
  if (wordCount >= 550) {
    addCheck(
      'profundidad-texto',
      6,
      'contenido',
      'Profundidad y Extensión del Contenido',
      'pass',
      `Aprox. ${wordCount.toLocaleString('en-US')} palabras de contenido indexable.`,
      'Mantén el contenido útil, actualizado y sin relleno innecesario.'
    );
  } else if (wordCount >= 220) {
    addCheck(
      'profundidad-texto',
      6,
      'contenido',
      'Profundidad y Extensión del Contenido',
      'warning',
      `Aprox. ${wordCount} palabras detectadas (adecuado para landing corta, justo para posicionar guías).`,
      'Amplía explicaciones, comparativas o casos prácticos para cubrir mejor la intención.'
    );
  } else {
    addCheck(
      'profundidad-texto',
      6,
      'contenido',
      'Profundidad y Extensión del Contenido',
      'fail',
      `Solo se detectaron ~${wordCount} palabras de texto indexable (thin content o renderizado solo en JS).`,
      'Asegura al menos 400–600 palabras de HTML real visible sin depender únicamente de JavaScript.'
    );
  }

  // Factor #7 y #8: Escaneo visual y negritas
  const strongCount = $('strong, b').length;
  const paragraphCount = $('p').length;
  addCheck(
    'legibilidad-escaneo',
    8,
    'contenido',
    'Legibilidad, Párrafos y Destacados',
    strongCount >= 2 && paragraphCount >= 3 ? 'pass' : 'warning',
    `${paragraphCount} párrafos y ${strongCount} destacados en negrita (<strong>/<b>).`,
    'Usa párrafos cortos (3-4 líneas) y resalta conceptos clave en negrita para facilitar el escaneo.'
  );

  // Factor #9: Listas para Featured Snippets
  const listCount = $('main ul, main ol, article ul, article ol, ul, ol').length;
  addCheck(
    'listas-snippets',
    9,
    'contenido',
    'Listas y Viñetas (Featured Snippets)',
    listCount >= 1 ? 'pass' : 'warning',
    listCount >= 1
      ? `${listCount} listas estructuradas (<ul>/<ol>) detectadas en el HTML.`
      : 'No se detectaron listas estructuradas para fragmentos destacados.',
    'Incluye listas con viñetas o pasos numerados (5-8 ítems) para optar a Posición Cero en Google.'
  );

  // Factor #13: Idioma HTML
  const htmlLang = ($('html').attr('lang') || '').trim();
  addCheck(
    'idioma-html',
    13,
    'contenido',
    'Atributo Idioma (lang) Declarado',
    htmlLang ? 'pass' : 'warning',
    htmlLang ? `Idioma declarado correctamente: lang="${htmlLang}".` : 'Falta el atributo lang en la etiqueta <html>.',
    'Agrega lang="es" (o tu código de idioma) en <html> para correcta indexación regional.'
  );

  // Factor #15: Preguntas Frecuentes (FAQ)
  const hasFaqSchema = schemaTypes.some((t) => t.toLowerCase().includes('faqpage'));
  const hasFaqDom = $('details').length >= 2 || /preguntas frecuentes|faq/i.test(cleanText);
  addCheck(
    'faq-integradas',
    15,
    'contenido',
    'Preguntas Frecuentes (FAQ) y Respuestas Directas',
    hasFaqSchema || hasFaqDom ? 'pass' : 'warning',
    hasFaqSchema
      ? 'Cuenta con sección FAQ y datos estructurados FAQPage Schema.'
      : hasFaqDom
        ? 'Se detectaron preguntas frecuentes en texto/acordeones, pero falta FAQPage Schema.'
        : 'No se detectó bloque de Preguntas Frecuentes ni FAQPage Schema.',
    'Agrega 3 a 5 preguntas reales de tus clientes (People Also Ask) marcadas con FAQPage JSON-LD.'
  );

  // ==========================================================
  // BLOQUE 2: SNIPPET & VISIBILIDAD SERP
  // ==========================================================
  const metaTitle = $('title').first().text().replace(/\s+/g, ' ').trim();
  const titleHasKw = !normalizedKw || normalizeText(metaTitle).includes(normalizedKw);
  if (metaTitle && metaTitle.length >= 30 && metaTitle.length <= 65 && titleHasKw) {
    addCheck(
      'meta-title',
      16,
      'snippet',
      'Meta Title Optimizado (50-60 caracteres)',
      'pass',
      `${metaTitle.length} caracteres: "${metaTitle}"`,
      'Longitud ideal para mostrarse completo en Google sin recortes.'
    );
  } else if (!metaTitle) {
    addCheck(
      'meta-title',
      16,
      'snippet',
      'Meta Title Optimizado (50-60 caracteres)',
      'fail',
      'Falta la etiqueta <title> en el <head>.',
      'Define un <title> único de 50-60 caracteres con la keyword al inicio.'
    );
  } else {
    addCheck(
      'meta-title',
      16,
      'snippet',
      'Meta Title Optimizado (50-60 caracteres)',
      'warning',
      `Tiene ${metaTitle.length} caracteres${!titleHasKw ? ` y no incluye "${targetKeyword}"` : ''} ("${metaTitle.slice(0, 70)}...").`,
      'Ajusta el título entre 50 y 60 caracteres colocando la palabra clave al principio.'
    );
  }

  const metaDesc = ($('meta[name="description"]').attr('content') || '').replace(/\s+/g, ' ').trim();
  if (metaDesc && metaDesc.length >= 90 && metaDesc.length <= 165) {
    addCheck(
      'meta-description',
      17,
      'snippet',
      'Meta Description Orientada al CTR',
      'pass',
      `${metaDesc.length} caracteres definidos para el snippet de Google.`,
      'Incluye beneficio claro y llamado a la acción en menos de 155–160 caracteres.'
    );
  } else if (!metaDesc) {
    addCheck(
      'meta-description',
      17,
      'snippet',
      'Meta Description Orientada al CTR',
      'fail',
      'No existe etiqueta <meta name="description">.',
      'Redacta una meta descripción persuasiva de 120–155 caracteres orientada al clic.'
    );
  } else {
    addCheck(
      'meta-description',
      17,
      'snippet',
      'Meta Description Orientada al CTR',
      'warning',
      `Longitud de ${metaDesc.length} caracteres (óptimo entre 110 y 155 caracteres).`,
      'Evita descripciones muy cortas o que excedan 160 caracteres para impedir cortes en SERP.'
    );
  }

  // Factor #18 y #19: URL limpia y jerárquica
  const hasQuery = finalParsed.search.length > 0;
  const hasUpperOrUnderscore = /[A-Z_\s]/.test(finalParsed.pathname);
  const pathSegments = finalParsed.pathname.split('/').filter(Boolean);
  if (!hasQuery && !hasUpperOrUnderscore && pathSegments.length <= 4) {
    addCheck(
      'url-limpia',
      18,
      'snippet',
      'URL Limpia, Corta y Jerárquica',
      'pass',
      `Estructura limpia: ${finalParsed.pathname || '/'}`,
      'Mantén slugs cortos en minúsculas separados por guiones medios.'
    );
  } else {
    addCheck(
      'url-limpia',
      18,
      'snippet',
      'URL Limpia, Corta y Jerárquica',
      'warning',
      `Ruta detectada: ${finalParsed.pathname}${finalParsed.search} (contiene parámetros, mayúsculas, guiones bajos o mucha profundidad).`,
      'Usa URLs amigables en minúsculas, separadas por guiones y sin parámetros dinámicos.'
    );
  }

  // Factor #20: HTTPS y SSL
  const isHttps = finalParsed.protocol === 'https:';
  if (isHttps && sslRes.valid) {
    addCheck(
      'https-ssl',
      20,
      'snippet',
      'HTTPS y Certificado SSL Activo',
      'pass',
      `HTTPS activo (${sslRes.protocol || 'TLS'}, emisor: ${sslRes.issuer || 'Válido'}, vence: ${sslRes.validTo || 'N/A'}).`,
      'Asegura redirección automática 301 de http:// hacia https://.'
    );
  } else {
    addCheck(
      'https-ssl',
      20,
      'snippet',
      'HTTPS y Certificado SSL Activo',
      'fail',
      isHttps ? `Error en certificado SSL: ${sslRes.error || 'Inválido'}.` : 'El sitio no carga sobre HTTPS.',
      'Activa certificado SSL/TLS vigente y fuerza HTTPS en todo el dominio.'
    );
  }

  // Factor #21: Breadcrumbs y BreadcrumbList
  const hasBreadcrumbSchema = schemaTypes.some((t) => t.toLowerCase().includes('breadcrumblist'));
  const hasBreadcrumbHtml = $('nav[aria-label*="breadcrumb" i], .breadcrumb, .breadcrumbs').length > 0;
  addCheck(
    'breadcrumbs',
    21,
    'snippet',
    'Breadcrumbs y Schema BreadcrumbList',
    hasBreadcrumbSchema ? 'pass' : hasBreadcrumbHtml ? 'warning' : 'fail',
    hasBreadcrumbSchema
      ? 'BreadcrumbList Schema (JSON-LD) implementado.'
      : hasBreadcrumbHtml
        ? 'Migas de pan visuales detectadas, pero falta marcado JSON-LD BreadcrumbList.'
        : 'No se detectaron breadcrumbs ni BreadcrumbList Schema.',
    'Implementa migas de pan con BreadcrumbList JSON-LD para enriquecer la URL en Google.'
  );

  // Factor #22: Schema Markup JSON-LD
  addCheck(
    'schema-markup',
    22,
    'snippet',
    'Schema Markup (JSON-LD)',
    schemaTypes.length > 0 ? 'pass' : 'fail',
    schemaTypes.length > 0
      ? `${schemas.length} bloque(s) JSON-LD detectados: ${schemaTypes.join(', ')}.`
      : 'No se encontraron datos estructurados JSON-LD.',
    'Agrega Schema.org acorde a la página (Article, Service, Product, WebApplication, FAQPage).'
  );

  // Factor #23: Open Graph y Twitter Cards
  const ogTitle = $('meta[property="og:title"]').attr('content');
  const ogDesc = $('meta[property="og:description"]').attr('content');
  const ogImg = $('meta[property="og:image"]').attr('content');
  const twCard = $('meta[name="twitter:card"]').attr('content');
  const ogCount = [ogTitle, ogDesc, ogImg, twCard].filter(Boolean).length;
  addCheck(
    'open-graph',
    23,
    'snippet',
    'Open Graph y Twitter Cards',
    ogCount === 4 ? 'pass' : ogCount >= 2 ? 'warning' : 'fail',
    `${ogCount} de 4 etiquetas principales encontradas (og:title, og:description, og:image, twitter:card).`,
    'Completa las 4 etiquetas OG/Twitter con imagen mínima de 1200x630 px para compartir en redes y WhatsApp.'
  );

  // Factor #25: Sitemap XML
  const sitemapValid = sitemapRes.ok && /<(urlset|sitemapindex)/i.test(sitemapRes.body || '');
  addCheck(
    'sitemap-xml',
    25,
    'snippet',
    'Sitemap XML Activo',
    sitemapValid ? 'pass' : 'fail',
    sitemapValid
      ? `Sitemap XML válido localizado en ${finalParsed.origin}/sitemap.xml.`
      : `No se encontró un sitemap XML válido en ${finalParsed.origin}/sitemap.xml (HTTP ${sitemapRes.status}).`,
    'Publica un sitemap.xml limpio con tus URLs canónicas y envíalo en Google Search Console.'
  );

  // ==========================================================
  // BLOQUE 3: MULTIMEDIA & EXPERIENCIA
  // ==========================================================
  const imgs = $('img');
  const imgTotal = imgs.length;
  let imgsWithAlt = 0;
  let imgsWithDims = 0;
  let imgsWebpOrAvif = 0;
  let imgsLazy = 0;
  let imgsBadNames = 0;

  imgs.each((_, el) => {
    const src = ($(el).attr('src') || $(el).attr('data-src') || '').trim();
    const alt = ($(el).attr('alt') || '').trim();
    const w = $(el).attr('width');
    const h = $(el).attr('height');
    const loading = ($(el).attr('loading') || '').toLowerCase();

    if (alt.length > 0) imgsWithAlt++;
    if (w && h) imgsWithDims++;
    if (/\.(webp|avif)(\?|$)/i.test(src)) imgsWebpOrAvif++;
    if (loading === 'lazy') imgsLazy++;

    const fileName = src.split('/').pop() || '';
    if (/^(img_|dsc_|screenshot|captura|whatsapp\s*image|photo_|\d{6,})/i.test(fileName)) {
      imgsBadNames++;
    }
  });

  const hasPictureWebp = $('picture source[type*="webp" i], picture source[type*="avif" i]').length > 0;

  if (imgTotal === 0) {
    addCheck('img-alt', 26, 'multimedia', 'Alt Text Descriptivo en Imágenes', 'warning', 'No se detectaron etiquetas <img> en el HTML inicial.', 'Incluye imágenes optimizadas con atributo alt descriptivo.');
    addCheck('img-names', 27, 'multimedia', 'Nombres Descriptivos de Archivo', 'pass', 'Sin archivos de imagen genéricos detectados.', 'Nombra archivos con palabras clave separadas por guiones.');
    addCheck('img-webp', 29, 'multimedia', 'Formatos Modernos WebP / AVIF', 'warning', 'Sin imágenes detectadas para verificar formato WebP/AVIF.', 'Usa imágenes WebP (<150 KB) para mejorar el LCP.');
    addCheck('img-dims', 30, 'multimedia', 'Dimensiones width/height (Anti-CLS)', 'pass', 'Sin imágenes con dimensiones faltantes.', 'Define siempre width y height en tus imágenes.');
  } else {
    const altPct = Math.round((imgsWithAlt / imgTotal) * 100);
    addCheck(
      'img-alt',
      26,
      'multimedia',
      'Alt Text Descriptivo en Imágenes',
      altPct === 100 ? 'pass' : altPct >= 70 ? 'warning' : 'fail',
      `${imgsWithAlt} de ${imgTotal} imágenes (${altPct}%) tienen atributo alt descriptivo.`,
      'Completa el atributo alt en todas las imágenes para accesibilidad y Google Images.'
    );

    addCheck(
      'img-names',
      27,
      'multimedia',
      'Nombres Descriptivos de Archivo',
      imgsBadNames === 0 ? 'pass' : 'warning',
      imgsBadNames === 0
        ? `Nombres de archivo limpios en las ${imgTotal} imágenes analizadas.`
        : `${imgsBadNames} imagen(es) usan nombres genéricos (ej. IMG_, Screenshot, WhatsApp Image).`,
      'Renombra tus imágenes con palabras descriptivas separadas por guiones antes de subirlas.'
    );

    const webpPct = Math.round((imgsWebpOrAvif / imgTotal) * 100);
    addCheck(
      'img-webp',
      29,
      'multimedia',
      'Formatos Modernos WebP / AVIF',
      webpPct >= 50 || hasPictureWebp ? 'pass' : webpPct > 0 ? 'warning' : 'fail',
      hasPictureWebp
        ? 'Uso de <picture> con fuentes WebP/AVIF detectado.'
        : `${imgsWebpOrAvif} de ${imgTotal} imágenes (${webpPct}%) usan formato .webp o .avif.`,
      'Convierte tus PNG/JPG pesados a WebP para reducir peso entre 25% y 35%.'
    );

    const dimsPct = Math.round((imgsWithDims / imgTotal) * 100);
    addCheck(
      'img-dims',
      30,
      'multimedia',
      'Dimensiones width/height (Prevención de CLS)',
      dimsPct >= 80 ? 'pass' : dimsPct > 0 ? 'warning' : 'fail',
      `${imgsWithDims} de ${imgTotal} imágenes (${dimsPct}%) declaran width y height explícitos.`,
      'Agrega width y height en cada <img> para evitar saltos visuales (CLS < 0.1).'
    );
  }

  // Factor #31: Video embebido
  const hasVideo = $('video, iframe[src*="youtube"], iframe[src*="youtu.be"], iframe[src*="vimeo"]').length > 0
    || schemaTypes.some((t) => t.toLowerCase().includes('videoobject'));
  addCheck(
    'video-contenido',
    31,
    'multimedia',
    'Contenido en Vídeo y Permanencia',
    hasVideo ? 'pass' : 'warning',
    hasVideo ? 'Contenido audiovisual (<video> / YouTube / VideoObject) detectado.' : 'No se detectó vídeo embebido en esta página.',
    'Incrustar un vídeo explicativo aumenta el tiempo en página y reduce la tasa de rebote.'
  );

  // ==========================================================
  // BLOQUE 4: ENLAZADO & ARQUITECTURA
  // ==========================================================
  let internalLinks = 0;
  let externalLinks = 0;
  let genericAnchors = 0;
  let externalWithRel = 0;
  const genericWords = new Set(['aqui', 'haz clic aqui', 'click aqui', 'clic aqui', 'ver mas', 'leer mas', 'mas info', 'link', 'enlace']);

  $('a[href]').each((_, el) => {
    const href = ($(el).attr('href') || '').trim();
    if (!href || href.startsWith('#') || href.startsWith('javascript:') || href.startsWith('mailto:') || href.startsWith('tel:')) {
      return;
    }

    const anchorText = normalizeText($(el).text().replace(/\s+/g, ' '));
    const rel = ($(el).attr('rel') || '').toLowerCase();

    let linkUrl;
    try {
      linkUrl = new URL(href, finalUrl);
    } catch (e) {
      return;
    }

    if (linkUrl.hostname === finalParsed.hostname || linkUrl.hostname.endsWith('.' + finalParsed.hostname.replace(/^www\./, ''))) {
      internalLinks++;
      if (anchorText && genericWords.has(anchorText)) {
        genericAnchors++;
      }
    } else if (linkUrl.protocol.startsWith('http')) {
      externalLinks++;
      if (rel.includes('noopener') || rel.includes('nofollow') || rel.includes('sponsored')) {
        externalWithRel++;
      }
    }
  });

  addCheck(
    'interlinking-saliente',
    35,
    'enlazado',
    'Interlinking Interno Saliente',
    internalLinks >= 3 ? 'pass' : internalLinks >= 1 ? 'warning' : 'fail',
    `${internalLinks} enlace(s) interno(s) saliente(s) hacia otras páginas del sitio.`,
    'Enlaza de 3 a 8 páginas internas relacionadas para distribuir autoridad y evitar callejones sin salida.'
  );

  addCheck(
    'anchor-text',
    36,
    'enlazado',
    'Anchor Text Descriptivo',
    genericAnchors === 0 ? 'pass' : 'warning',
    genericAnchors === 0
      ? 'No se detectaron textos de enlace genéricos ("haz clic aquí", "ver más").'
      : `Se detectaron ${genericAnchors} enlace(s) con anchor text genérico poco descriptivo.`,
    'Describe el contenido destino en el texto del enlace en lugar de usar "haz clic aquí" o "ver más".'
  );

  addCheck(
    'enlaces-externos',
    39,
    'enlazado',
    'Enlaces Externos y Control de Atributos rel',
    externalLinks >= 1 ? 'pass' : 'warning',
    externalLinks >= 1
      ? `${externalLinks} enlace(s) externo(s) detectado(s) (${externalWithRel} con atributo rel configurado).`
      : 'No se detectaron enlaces salientes hacia fuentes externas o perfiles oficiales.',
    'Cita fuentes oficiales o de autoridad cuando respaldes datos y usa rel="noopener noreferrer" / "sponsored" según corresponda.'
  );

  const robotsBody = robotsRes.body || '';
  const blocksAll = /User-agent:\s*\*\s*[\r\n]+Disallow:\s*\/\s*$/im.test(robotsBody);
  addCheck(
    'robots-txt',
    42,
    'enlazado',
    'Robots.txt Bien Configurado',
    robotsRes.ok && !blocksAll ? 'pass' : 'fail',
    robotsRes.ok
      ? blocksAll
        ? 'PELIGRO: robots.txt contiene "Disallow: /" bloqueando todo el rastreo.'
        : `robots.txt activo en ${finalParsed.origin}/robots.txt sin bloqueos globales.`
      : `No se encontró archivo robots.txt (HTTP ${robotsRes.status}).`,
    'Asegura un robots.txt accesible que referencie tu Sitemap sin bloquear CSS, JS ni páginas públicas.'
  );

  // ==========================================================
  // BLOQUE 5: SEO TÉCNICO ON-PAGE
  // ==========================================================
  const ttfb = pageResult.duration || 0;
  addCheck(
    'ttfb-velocidad',
    43,
    'tecnico',
    'Tiempo de Respuesta del Servidor (TTFB)',
    ttfb < 900 ? 'pass' : ttfb < 2000 ? 'warning' : 'fail',
    `Respuesta HTML inicial en ${ttfb} ms.`,
    'Mantén el TTFB bajo 800 ms usando caché, CDN y recursos ligeros para proteger LCP.'
  );

  const viewport = ($('meta[name="viewport"]').attr('content') || '').toLowerCase();
  addCheck(
    'mobile-viewport',
    46,
    'tecnico',
    'Mobile-First (Meta Viewport Responsivo)',
    viewport.includes('width=device-width') ? 'pass' : 'fail',
    viewport ? `Viewport configurado: "${viewport}".` : 'Falta <meta name="viewport" content="width=device-width, initial-scale=1.0">.',
    'Configura meta viewport responsivo: Google indexa primero la versión móvil.'
  );

  const contentEncoding = (headers['content-encoding'] || '').toLowerCase();
  const htmlKb = Math.round(Buffer.byteLength(html, 'utf8') / 1024);
  addCheck(
    'compresion-peso',
    47,
    'tecnico',
    'Compresión HTTP y Peso del HTML',
    (contentEncoding || htmlKb < 250) ? 'pass' : 'warning',
    `Tamaño HTML: ${htmlKb} KB${contentEncoding ? ` | Compresión: ${contentEncoding}` : ' | Sin cabecera content-encoding detectada'}.`,
    'Habilita compresión Gzip o Brotli en el servidor y minimiza scripts o CSS en línea excesivos.'
  );

  addCheck(
    'lazy-loading',
    48,
    'multimedia',
    'Lazy Loading en Imágenes Secundarias',
    imgTotal <= 1 || imgsLazy > 0 ? 'pass' : 'warning',
    imgTotal <= 1
      ? 'No requiere lazy loading adicional por mínima cantidad de imágenes.'
      : `${imgsLazy} de ${imgTotal} imágenes utilizan loading="lazy".`,
    'Agrega loading="lazy" en imágenes fuera de la primera pantalla (never above the fold).'
  );

  const canonical = ($('link[rel="canonical"]').attr('href') || '').trim();
  addCheck(
    'canonical-tag',
    50,
    'tecnico',
    'Etiqueta Canonical Implementada',
    canonical ? 'pass' : 'fail',
    canonical ? `Canonical declarada: ${canonical}` : 'Falta <link rel="canonical"> en el documento.',
    'Incluye una URL canónica auto-referenciada para evitar contenido duplicado por parámetros.'
  );

  const is404Proper = notFoundRes.status === 404;
  addCheck(
    'pagina-404',
    51,
    'tecnico',
    'Manejo Correcto de Error 404',
    is404Proper ? 'pass' : 'warning',
    is404Proper
      ? 'El servidor devuelve código HTTP 404 real para URLs inexistentes.'
      : `La prueba de ruta inexistente devolvió HTTP ${notFoundRes.status} (posible Soft 404).`,
    'Configura una página 404 personalizada que responda con estatus HTTP 404 real y enlaces útiles.'
  );

  const hasCta = $('a[href*="wa.me"], a[href*="whatsapp"], button, a.btn, a[class*="bg-"], form').length > 0;
  addCheck(
    'cta-conversion',
    52,
    'tecnico',
    'Llamado a la Acción (CTA) Visible',
    hasCta ? 'pass' : 'warning',
    hasCta ? 'Botones de acción, formularios o enlaces de conversión detectados.' : 'No se identificaron CTAs o formularios claros en la estructura HTML.',
    'Define un CTA contrastante visible arriba y al final de la página orientado a la conversión.'
  );

  const hasFavicon = $('link[rel="icon"], link[rel="shortcut icon"], link[rel="apple-touch-icon"]').length > 0;
  addCheck(
    'favicon',
    53,
    'tecnico',
    'Favicon e Identidad Visual en SERPs',
    hasFavicon ? 'pass' : 'warning',
    hasFavicon ? 'Favicon e iconos de plataforma declarados en <head>.' : 'No se encontró etiqueta <link rel="icon"> en el HTML.',
    'Incluye favicon (SVG/PNG/ICO >= 48x48 px) para destacar en resultados móviles de Google.'
  );

  // ==========================================================
  // BLOQUE 6: E-E-A-T & AUTORIDAD DE MARCA
  // ==========================================================
  const hasAuthor = Boolean($('meta[name="author"]').attr('content'))
    || $('a[rel="author"], [itemprop="author"]').length > 0
    || schemaTypes.some((t) => t.toLowerCase() === 'person');
  addCheck(
    'autor-eeat',
    54,
    'eeat',
    'Autoría e Identidad Verificable (E-E-A-T)',
    hasAuthor ? 'pass' : 'warning',
    hasAuthor ? 'Autor declarado mediante metadatos, perfil o schema Person.' : 'No se detectó autor visible, meta author ni schema Person.',
    'Firma tus artículos y guías con nombre real, bio y enlace a página de autor (crítico en finanzas/legal).'
  );

  const hasSocialLinks = $('a[href*="instagram.com"], a[href*="facebook.com"], a[href*="linkedin.com"], a[href*="youtube.com"], a[href*="twitter.com"], a[href*="x.com"]').length > 0;
  addCheck(
    'redes-sociales',
    56,
    'eeat',
    'Perfiles y Actividad en Redes Sociales',
    hasSocialLinks ? 'pass' : 'warning',
    hasSocialLinks ? 'Enlaces a perfiles sociales oficiales detectados en la página.' : 'No se detectaron enlaces hacia perfiles en redes sociales oficiales.',
    'Vincula tus perfiles activos oficiales desde el footer y sameAs en Schema Organization.'
  );

  const hasAboutLink = $('a[href*="nosotros"], a[href*="quienes"], a[href*="equipo"], a[href*="about"]').length > 0
    || /sobre nosotros|quiénes somos|quienes somos|equipo/i.test(cleanText);
  addCheck(
    'sobre-nosotros',
    59,
    'eeat',
    'Página o Sección "Sobre Nosotros"',
    hasAboutLink ? 'pass' : 'warning',
    hasAboutLink ? 'Referencia a sección o página institucional de equipo/nosotros encontrada.' : 'No se detectó enlace claro hacia "Sobre Nosotros" o "Equipo".',
    'Crea y enlaza una página de Nosotros con historia, equipo real y credenciales de la firma.'
  );

  const hasLegalPages = $('a[href*="privacidad"], a[href*="privacy"], a[href*="terminos"], a[href*="terms"], a[href*="legal"]').length >= 1;
  addCheck(
    'paginas-legales',
    60,
    'eeat',
    'Páginas Legales (Privacidad y Términos)',
    hasLegalPages ? 'pass' : 'fail',
    hasLegalPages ? 'Enlaces a políticas legales de privacidad o términos detectados.' : 'No se detectaron enlaces a Política de Privacidad ni Términos de Uso.',
    'Agrega enlaces visibles en el footer hacia Política de Privacidad (Ley 81) y Términos.'
  );

  const hasReviews = schemaTypes.some((t) => ['review', 'aggregaterating'].includes(t.toLowerCase()))
    || /testimonios|reseñas|clientes satisfechos/i.test(cleanText);
  addCheck(
    'resenas-testimonios',
    62,
    'eeat',
    'Reseñas y Testimonios Verificables',
    hasReviews ? 'pass' : 'warning',
    hasReviews ? 'Testimonios de clientes o marcado Review/AggregateRating detectado.' : 'No se detectaron reseñas ni AggregateRating Schema.',
    'Añade testimonios verificables y marcado AggregateRating/Review para mostrar estrellas en SERPs.'
  );

  const hasContactInfo = $('a[href^="mailto:"], a[href^="tel:"], a[href*="wa.me"]').length > 0;
  addCheck(
    'contacto-visible',
    64,
    'eeat',
    'Datos de Contacto Visibles y Transparencia',
    hasContactInfo ? 'pass' : 'fail',
    hasContactInfo ? 'Canales de contacto directos detectados (correo, teléfono o WhatsApp).' : 'No se encontraron enlaces directos de correo, teléfono ni WhatsApp.',
    'Muestra teléfono, correo institucional y ubicación visibles para elevar la confianza (Trustworthiness).'
  );

  // ==========================================================
  // CÁLCULO DE PUNTUACIÓN GLOBAL Y POR BLOQUE
  // ==========================================================
  const categories = {
    contenido: { name: 'Contenido & Semántica', score: 0, total: 0, passed: 0, pct: 0 },
    snippet: { name: 'Snippet & Visibilidad SERP', score: 0, total: 0, passed: 0, pct: 0 },
    multimedia: { name: 'Multimedia & Experiencia', score: 0, total: 0, passed: 0, pct: 0 },
    enlazado: { name: 'Enlazado & Arquitectura', score: 0, total: 0, passed: 0, pct: 0 },
    tecnico: { name: 'SEO Técnico On-Page', score: 0, total: 0, passed: 0, pct: 0 },
    eeat: { name: 'E-E-A-T & Autoridad', score: 0, total: 0, passed: 0, pct: 0 },
  };

  let totalPoints = 0;
  let maxPoints = 0;

  checks.forEach((chk) => {
    const weight = chk.status === 'fail' ? 0 : chk.status === 'warning' ? 0.5 : 1;
    totalPoints += weight;
    maxPoints += 1;

    if (categories[chk.category]) {
      categories[chk.category].total += 1;
      categories[chk.category].score += weight;
      if (chk.status === 'pass') {
        categories[chk.category].passed += 1;
      }
    }
  });

  Object.values(categories).forEach((cat) => {
    cat.pct = cat.total > 0 ? Math.round((cat.score / cat.total) * 100) : 0;
  });

  const overallScore = maxPoints > 0 ? Math.round((totalPoints / maxPoints) * 100) : 0;

  let grade = 'Crítico';
  let gradeBadge = 'Requiere Reconstrucción SEO';
  let gradeColor = '#ef4444';
  if (overallScore >= 85) {
    grade = 'Excelente';
    gradeBadge = 'SEO Listo para Rankear';
    gradeColor = '#10b981';
  } else if (overallScore >= 65) {
    grade = 'Aceptable';
    gradeBadge = 'Base Sólida con Ajustes';
    gradeColor = '#FF8A1E';
  } else if (overallScore >= 40) {
    grade = 'Mejorable';
    gradeBadge = 'Fugas de Tráfico Orgánico';
    gradeColor = '#f59e0b';
  }

  // Factores estratégicos complementarios (Off-Page / Search Console / Revisión Humana)
  const strategicChecklist = [
    { factorNum: 1, title: 'Intención de Búsqueda (Search Intent)', category: 'Contenido', desc: 'Confirmar manualmente frente al Top 5 de Google si la SERP premia guía, herramienta o landing de venta.' },
    { factorNum: 11, title: 'Actualización y Freshness', category: 'Contenido', desc: 'Establecer revisión trimestral de precios, normas vigentes (DGI/MITRADEL 2026) y fecha dateModified.' },
    { factorNum: 14, title: 'Control de Canibalización en GSC', category: 'Contenido', desc: 'Verificar en Search Console que no existan dos URLs propias compitiendo por la misma keyword.' },
    { factorNum: 24, title: 'Optimización para AI Overviews (SGE)', category: 'SERP', desc: 'Incluir respuestas directas y datos verificables citables por motores generativos.' },
    { factorNum: 37, title: 'Cero Páginas Huérfanas', category: 'Arquitectura', desc: 'Asegurar que cada URL reciba al menos 1–3 enlaces internos desde páginas pilar o del blog.' },
    { factorNum: 44, title: 'Core Web Vitals Reales (CLS & INP)', category: 'Técnico', desc: 'Validar en PageSpeed Insights / CrUX que LCP < 2.5s, CLS < 0.1 e INP < 200ms.' },
    { factorNum: 57, title: 'Búsquedas de Marca (Brand Queries)', category: 'E-E-A-T', desc: 'Monitorear en GSC el crecimiento mensual de búsquedas directas por nombre de empresa.' },
    { factorNum: 58, title: 'Google Business Profile Verificado', category: 'E-E-A-T', desc: 'Mantener perfil completo en Google Maps con categoría exacta, fotos, horarios y respuesta a reseñas.' },
  ];

  return {
    url: finalUrl,
    domain: finalParsed.hostname,
    targetKeyword: targetKeyword.trim(),
    scannedAt: new Date().toISOString(),
    overallScore,
    grade,
    gradeBadge,
    gradeColor,
    metrics: {
      ttfbMs: ttfb,
      htmlKb,
      wordCount,
      internalLinks,
      externalLinks,
      imgTotal,
      schemaTypes,
    },
    snippetPreview: {
      title: metaTitle || '(Sin etiqueta <title> definida)',
      description: metaDesc || '(Sin meta description definida; Google extraerá un fragmento automático).',
      url: finalUrl,
      ogImage: ogImg || '',
    },
    stats: {
      totalChecks: checks.length,
      passed: checks.filter((c) => c.status === 'pass').length,
      warnings: checks.filter((c) => c.status === 'warning').length,
      failed: checks.filter((c) => c.status === 'fail').length,
    },
    categories,
    checks,
    strategicChecklist,
  };
}

module.exports = { runSeoAudit };
