/**
 * ============================================================
 * AIZPRUA S.E. — ESCUDO PREVENTIVO SERVER
 * ============================================================
 * Express server que sirve la landing page estática y expone
 * los endpoints de la API de CyberSource Flex Microform v2.
 * 
 * Endpoints:
 *   GET  /api/capture-context   → Genera Capture Context JWT para Flex Microform
 *   POST /api/process-payment   → Cobra $79 USD usando el Transient Token
 *   GET  /api/health            → Health check para Coolify
 *   *    /*                     → Archivos estáticos de la landing page
 */

require('dotenv').config();
const express = require('express');
const compression = require('compression');
const path = require('path');
const crypto = require('crypto');
const { cybersourceRequest } = require('./lib/cybersource-auth');
const { runAudit } = require('./lib/scanner-engine');
const { runSeoAudit } = require('./lib/seo-scanner');
const { consultarHkaDgiInteligente, validarPazYSalvo } = require('./lib/ruc-service');

// Secret para firmar tokens de sesión de pago (1 hora)
const PAYMENT_SESSION_SECRET = process.env.CS_SHARED_SECRET_B64 || 'aizprua_secure_session_key_2026';

function generatePaymentSessionCookie(transactionId) {
  const timestamp = Date.now();
  const data = `${transactionId}:${timestamp}`;
  const sig = crypto.createHmac('sha256', PAYMENT_SESSION_SECRET).update(data).digest('hex');
  return `${data}:${sig}`;
}

function isValidPaymentSession(cookieHeader) {
  if (!cookieHeader) return false;
  const match = cookieHeader.match(/ep_paid_session=([^;]+)/);
  if (!match) return false;
  const parts = match[1].split(':');
  if (parts.length !== 3) return false;
  const [transactionId, timestampStr, sig] = parts;
  const timestamp = parseInt(timestampStr, 10);
  if (isNaN(timestamp)) return false;
  
  // Validar expiración (72 horas / 3 días)
  const maxAgeMs = 72 * 60 * 60 * 1000;
  if (Date.now() - timestamp > maxAgeMs) return false;
  
  // Validar firma HMAC
  const expectedSig = crypto.createHmac('sha256', PAYMENT_SESSION_SECRET).update(`${transactionId}:${timestamp}`).digest('hex');
  return sig === expectedSig;
}

const app = express();
app.set('trust proxy', true);

// ============================================================
// COMPRESIÓN DE ALTO RENDIMIENTO (GZIP / DEFLATE)
// ============================================================
app.use(compression({
  threshold: 1024, // Comprimir respuestas mayores a 1 KB
  filter: (req, res) => {
    if (req.headers['x-no-compression']) {
      return false;
    }
    return compression.filter(req, res);
  }
}));

// ============================================================
// CABECERAS DE CIBERSEGURIDAD WEB (OWASP A+ RATING)
// ============================================================
app.use((req, res, next) => {
  // 1. Strict-Transport-Security (HSTS: 1 año, subdominios y precarga)
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');

  // 2. Anti-Clickjacking
  res.setHeader('X-Frame-Options', 'DENY');

  // 3. Anti-MIME Sniffing
  res.setHeader('X-Content-Type-Options', 'nosniff');

  // 4. Política de Referencia
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

  // 5. Restricción de Sensores y Hardware
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(self "https://*.cybersource.com")');

  // 6. Content-Security-Policy (CSP Canónica OWASP compatible con CyberSource, CDNs, Clarity, Google Analytics/GTM y Google Fonts)
  const cspDirectives = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.tailwindcss.com https://unpkg.com https://cdn.jsdelivr.net https://*.cybersource.com https://*.cardinalcommerce.com https://challenges.cloudflare.com https://www.clarity.ms https://*.clarity.ms https://www.googletagmanager.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdn.jsdelivr.net",
    "font-src 'self' https://fonts.gstatic.com data:",
    "img-src 'self' data: https: blob: https://*.clarity.ms https://c.bing.com https://*.google-analytics.com https://*.googletagmanager.com",
    "media-src 'self' https: blob:",
    "connect-src 'self' https: wss: https://*.clarity.ms https://c.bing.com https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com",
    "frame-src 'self' https://*.cybersource.com https://*.cardinalcommerce.com https://challenges.cloudflare.com",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self' https:"
  ].join('; ');

  res.setHeader('Content-Security-Policy', cspDirectives);

  next();
});

app.use(express.json());

// ============================================================
// CONFIGURACIÓN DE CYBERSOURCE (desde variables de entorno)
// ============================================================
const CS_CONFIG = {
  merchantId: process.env.CS_MERCHANT_ID || 'bg_aizpruase',
  keyId: process.env.CS_KEY_ID || '',
  sharedSecretB64: process.env.CS_SHARED_SECRET_B64 || '',
  host: process.env.CS_HOST || 'apitest.cybersource.com'
};

function formatHttpsOrigin(str) {
  if (!str) return null;
  let s = str.trim();
  if (s.startsWith('http://')) {
    s = 'https://' + s.slice(7);
  } else if (!s.startsWith('https://')) {
    s = 'https://' + s;
  }
  return s.replace(/\/+$/, '');
}

const TARGET_ORIGINS = (process.env.TARGET_ORIGINS || 'https://conferencias.aizprua.com,https://escudo.aizprua.com,https://llave.aizprua.com,https://aizprua.com,https://www.aizprua.com,https://escudo.aizpruase.com,https://localhost:3000').split(',').map(s => s.trim());
const PORT = process.env.PORT || 3000;

// ============================================================
// MIDDLEWARE: Bloquear acceso a archivos del servidor
// ============================================================
app.use((req, res, next) => {
  const blocked = ['/server.js', '/package.json', '/package-lock.json', '/.env', '/.env.example', '/Dockerfile', '/.dockerignore'];
  if (blocked.includes(req.path) || req.path.startsWith('/lib/') || req.path.startsWith('/node_modules/')) {
    return res.status(404).send('Not Found');
  }
  next();
});

// ============================================================
// API: Health Check
// ============================================================
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'Aizprua S.E. Escudo Preventivo + CyberSource',
    environment: CS_CONFIG.host.includes('test') ? 'SANDBOX' : 'PRODUCTION',
    merchantId: CS_CONFIG.merchantId,
    configured: !!(CS_CONFIG.keyId && CS_CONFIG.sharedSecretB64),
    host: req.headers.host || null,
    xForwardedHost: req.headers['x-forwarded-host'] || null
  });
});

// ============================================================
// API: Generar Capture Context para CyberSource Unified Checkout
// ============================================================
app.get('/api/capture-context', async (req, res) => {
  if (!CS_CONFIG.keyId || !CS_CONFIG.sharedSecretB64) {
    return res.status(500).json({
      error: 'CyberSource credentials not configured. Set CS_KEY_ID and CS_SHARED_SECRET_B64 environment variables.'
    });
  }

  try {
    const clientRefCode = 'EP-' + Date.now();
    
    // CyberSource exige que TODOS los targetOrigins sean utilizados por el navegador.
    // Solo enviamos el origen exacto desde el cual el usuario está navegando.
    const requestOrigin = req.headers.origin
      ? formatHttpsOrigin(req.headers.origin)
      : (req.headers.host ? formatHttpsOrigin(req.headers.host) : formatHttpsOrigin(TARGET_ORIGINS[0]));

    const payload = {
      targetOrigins: [requestOrigin],
      allowedCardNetworks: ['VISA', 'MASTERCARD'],
      clientReferenceInformation: {
        code: clientRefCode
      }
    };

    const result = await cybersourceRequest('/microform/v2/sessions', payload, CS_CONFIG);

    if (result.httpStatus === 200 || result.httpStatus === 201) {
      const jwtString = result.isRaw ? result.rawBody : (result.keyId ? JSON.stringify(result) : result);
      res.json({
        status: 'ok',
        captureContext: jwtString,
        clientReferenceCode: clientRefCode
      });
    } else {
      console.error('CyberSource Microform v2 Session Error:', JSON.stringify(result, null, 2));
      res.status(result.httpStatus || 500).json({
        error: 'Error generando Capture Context de CyberSource Microform',
        details: result.message || result
      });
    }
  } catch (err) {
    console.error('Capture Context Exception:', err);
    res.status(500).json({ error: 'Error de conexión con CyberSource', details: err.message });
  }
});

// ============================================================
// API: Procesar Pago con Transient Token
// ============================================================
app.post('/api/process-payment', async (req, res) => {
  if (!CS_CONFIG.keyId || !CS_CONFIG.sharedSecretB64) {
    return res.status(500).json({
      error: 'CyberSource credentials not configured.'
    });
  }

  let { transientToken, firstName, lastName, email, phone, address, clientReferenceCode } = req.body;

  if (!transientToken) {
    return res.status(400).json({ error: 'transientToken es requerido.' });
  }

  // Asegurar que transientTokenJwt sea siempre un string JWT plano
  let jwtString = transientToken;
  if (typeof transientToken === 'object' && transientToken !== null) {
    jwtString = transientToken.token || transientToken.transientTokenJwt || transientToken.jwt || JSON.stringify(transientToken);
  }

  try {
    const payload = {
      clientReferenceInformation: {
        code: clientReferenceCode || ('EP-' + Date.now())
      },
      processingInformation: {
        commerceIndicator: 'internet',
        actionList: ['DECISION_SKIP']
      },
      tokenInformation: {
        transientTokenJwt: jwtString
      },
      orderInformation: {
        amountDetails: {
          totalAmount: '79.00',
          currency: 'USD'
        },
        billTo: {
          firstName: firstName || 'N/A',
          lastName: lastName || 'N/A',
          address1: address || 'Panamá',
          locality: 'Panamá',
          administrativeArea: 'Panamá',
          postalCode: '00000',
          country: 'PA',
          email: email || '',
          phoneNumber: phone || ''
        },
        lineItems: [
          {
            unitPrice: '79.00',
            totalAmount: '79.00',
            taxAmount: '0.00',
            amountIncludesTax: true
          }
        ],
        invoiceDetails: {
          purchaseOrderNumber: 'CUS' + (clientReferenceCode || 'EP-123456').replace(/[^\d]/g, '').slice(-6),
          taxable: false
        }
      }
    };

    console.log(`💳 Procesando pago de $79.00 USD para ${firstName} ${lastName} (${email})...`);

    const result = await cybersourceRequest('/pts/v2/payments', payload, CS_CONFIG);

    console.log(`   → CyberSource Response: HTTP ${result.httpStatus} | Status: ${result.status} | RID: ${result.id || 'N/A'}`);

    if (result.status === 'AUTHORIZED') {
      // ✅ Pago autorizado — Registrar en Google Sheets vía webhook
      try {
        const webhookUrl = process.env.GOOGLE_SHEETS_WEBHOOK;
        if (webhookUrl) {
          await fetch(webhookUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify({
              sheet_id: 544966935, // ID de Hoja 2 (Asesorías y Diagnósticos)
              tipo: 'asesoria',
              nombre: `${firstName} ${lastName}`,
              email: email,
              telefono: phone,
              origen: 'Diagnóstico Escudo Preventivo ($79 USD) — CyberSource',
              detalles: `RID: ${result.id} | Ref: ${payload.clientReferenceInformation.code}`
            })
          });
          console.log(`   ✅ Cliente registrado en Google Sheets y MailerLite`);
        }
      } catch (webhookErr) {
        console.error('   ⚠️ Error registrando en Sheets:', webhookErr.message);
      }

      // 🛡️ Emitir Cookie de sesión de pago autorizada (Válida por 72 horas / 3 días)
      const sessionToken = generatePaymentSessionCookie(result.id);
      res.setHeader('Set-Cookie', `ep_paid_session=${sessionToken}; Path=/; Max-Age=259200; HttpOnly; SameSite=Lax`);

      return res.json({
        status: 'success',
        message: '¡Pago autorizado por Banco General!',
        cybersource: {
          id: result.id,
          status: result.status,
          ref: payload.clientReferenceInformation.code
        }
      });
    } else {
      // ❌ Pago declinado
      console.log('   ❌ Pago declinado por CyberSource. Detalle completo:', JSON.stringify(result, null, 2));
      const errorMsg = (result.errorInformation && result.errorInformation.message) ||
                        result.message ||
                        'Transacción declinada por CyberSource.';
      return res.json({
        status: 'decline',
        message: errorMsg,
        cybersource: {
          id: result.id,
          status: result.status,
          reason: result.errorInformation?.reason,
          details: result.errorInformation || result
        }
      });
    }
  } catch (err) {
    console.error('Process Payment Exception:', err);
    res.status(500).json({
      status: 'error',
      message: 'Error de conexión con el procesador de pagos.',
      details: err.message
    });
  }
});

// ============================================================
// API: Verificador de Sitios Web & Auditoría de Agentes IA
// ============================================================
app.post(['/api/scan', '/verificador/api/scan'], async (req, res) => {
  try {
    const { url } = req.body || {};
    if (!url || typeof url !== 'string') {
      return res.status(400).json({ error: 'Debes proporcionar una URL válida para analizar.' });
    }
    console.log(`[Verificador] Iniciando auditoría para: ${url}`);
    const auditData = await runAudit(url);
    return res.json(auditData);
  } catch (scanErr) {
    console.error('[Verificador] Error en auditoría:', scanErr);
    return res.status(500).json({
      error: `Error al analizar el sitio: ${scanErr.message || 'Fallo inesperado'}`
    });
  }
});

// ============================================================
// API: Auditor SEO 2026 (65 Factores On-Page, SERP & E-E-A-T)
// ============================================================
app.post(['/api/scan-seo', '/auditor-seo/api/scan'], async (req, res) => {
  try {
    const { url, keyword } = req.body || {};
    if (!url || typeof url !== 'string') {
      return res.status(400).json({ error: 'Debes proporcionar una URL válida para auditar.' });
    }
    console.log(`[Auditor SEO] Iniciando escaneo SEO para: ${url}${keyword ? ` (Keyword: ${keyword})` : ''}`);
    const seoReport = await runSeoAudit(url, typeof keyword === 'string' ? keyword : '');
    return res.json(seoReport);
  } catch (seoErr) {
    console.error('[Auditor SEO] Error en auditoría:', seoErr);
    return res.status(500).json({
      error: `Error al analizar SEO del sitio: ${seoErr.message || 'Fallo inesperado'}`
    });
  }
});

// ============================================================
// API: CONSULTA RUC & PAZ Y SALVO (THE FACTORY HKA / DGI)
// ============================================================
const rucRateLimitCounts = new Map();
const RUC_RATE_LIMIT_WINDOW_MS = 60 * 1000; // 1 minuto
const MAX_RUC_REQUESTS_PER_WINDOW = 40; // 40 consultas por minuto por IP

function rucRateLimiter(req, res, next) {
  const ip = req.ip || req.headers['x-forwarded-for'] || req.connection.remoteAddress || 'localhost';
  const now = Date.now();
  const clientData = rucRateLimitCounts.get(ip) || { count: 0, resetTime: now + RUC_RATE_LIMIT_WINDOW_MS };

  if (now > clientData.resetTime) {
    clientData.count = 0;
    clientData.resetTime = now + RUC_RATE_LIMIT_WINDOW_MS;
  }

  clientData.count++;
  rucRateLimitCounts.set(ip, clientData);

  if (clientData.count > MAX_RUC_REQUESTS_PER_WINDOW) {
    return res.status(429).json({
      success: false,
      found: false,
      message: '⚠️ Has superado el límite de consultas por minuto. Por favor espera unos segundos.'
    });
  }

  next();
}

app.post('/api/consulta-ruc', rucRateLimiter, async (req, res) => {
  try {
    const { query, tipoContribuyente } = req.body;
    if (!query) {
      return res.status(400).json({
        success: false,
        found: false,
        message: 'Parámetro RUC o Nombre requerido'
      });
    }

    const resultado = await consultarHkaDgiInteligente(String(query).trim(), tipoContribuyente);
    return res.json(resultado);
  } catch (error) {
    console.error('[RUC Server] Error procesando consulta fiscal:', error.message);
    return res.status(500).json({
      success: false,
      found: false,
      message: 'Error interno en el servidor al consultar la DGI',
      error: error.message
    });
  }
});

app.post('/api/validar-pazysalvo', async (req, res) => {
  try {
    const { ruc, numDoc, fechaValidez, numControl } = req.body;
    const resultado = validarPazYSalvo({ ruc, numDoc, fechaValidez, numControl });
    if (!resultado.valid && resultado.message.includes('Faltan datos')) {
      return res.status(400).json(resultado);
    }
    return res.json(resultado);
  } catch (error) {
    console.error('[RUC Server] Error en validación Paz y Salvo:', error.message);
    return res.status(500).json({ valid: false, message: 'Error interno al validar certificación' });
  }
});

// ============================================================
// RUTAS LIMPIAS (Sin extensión .html)
// ============================================================

// Normalizar barra final (trailing slash) excepto en la raíz '/'
// Ejemplo: /playbook/ -> /playbook con 301 (cumplimiento Google SEO)
app.use((req, res, next) => {
  if (req.path.length > 1 && req.path.endsWith('/')) {
    const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
    return res.redirect(301, req.path.slice(0, -1) + query);
  }
  next();
});

// 0. Directorio Oficial del Embudo Escudo Preventivo
const escudoPreventivoDir = path.join(__dirname, 'public', 'Embudo-Escudo-Preventivo');

// Redirecciones canónicas para evitar URLs duplicadas con el nombre de la carpeta
app.get(['/Embudo-Escudo-Preventivo', '/Embudo-Escudo-Preventivo/', '/Embudo-Escudo-Preventivo/index.html'], (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/' + query);
});
app.get(['/Embudo-Escudo-Preventivo/escudo-preventivo', '/Embudo-Escudo-Preventivo/escudo-preventivo.html'], (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/escudo-preventivo' + query);
});
app.get(['/Embudo-Escudo-Preventivo/gracias', '/Embudo-Escudo-Preventivo/gracias.html'], (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/gracias' + query);
});
app.get(['/Embudo-Escudo-Preventivo/guia-preventiva', '/Embudo-Escudo-Preventivo/guia-preventiva.html'], (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/guia-preventiva' + query);
});

// 1. Inicio: Enrutamiento Inteligente por Dominio para la Raíz (/)
// Si el subdominio es explícitamente escudo. (escudo.aizprua.com), muestra index.html (Escudo Preventivo)
// Para el dominio principal (aizprua.com, www.aizprua.com, localhost), muestra principal.html (Portal Oficial)
app.get('/', (req, res) => {
  const forwardedHost = (req.headers['x-forwarded-host'] || '').split(',')[0].trim().toLowerCase().replace(/:\d+$/, '');
  const reqHost = (req.headers.host || req.hostname || '').toLowerCase().replace(/:\d+$/, '');

  // Solo si es explícitamente el subdominio escudo.aizprua.com / escudos.aizprua.com (evita coincidir con el nombre del contenedor escudo-preventivo)
  if (forwardedHost.startsWith('escudo.') || reqHost.startsWith('escudo.') ||
      forwardedHost.startsWith('escudos.') || reqHost.startsWith('escudos.') ||
      forwardedHost.startsWith('www.escudo.') || reqHost.startsWith('www.escudo.') ||
      forwardedHost.startsWith('www.escudos.') || reqHost.startsWith('www.escudos.')) {
    return res.sendFile(path.join(escudoPreventivoDir, 'index.html'));
  }

  // Subdominio llave.aizprua.com / llaves.aizprua.com: Servicio Llave en Mano
  if (forwardedHost.startsWith('llave.') || reqHost.startsWith('llave.') ||
      forwardedHost.startsWith('llaves.') || reqHost.startsWith('llaves.') ||
      forwardedHost.startsWith('www.llave.') || reqHost.startsWith('www.llave.') ||
      forwardedHost.startsWith('www.llaves.') || reqHost.startsWith('www.llaves.')) {
    return res.sendFile(path.join(__dirname, 'public', 'llave-en-mano.html'));
  }

  // Subdominio conferencias.aizprua.com / conferencia.aizprua.com: Conferencias y Talleres In-Company
  if (forwardedHost.startsWith('conferencia.') || reqHost.startsWith('conferencia.') ||
      forwardedHost.startsWith('conferencias.') || reqHost.startsWith('conferencias.') ||
      forwardedHost.startsWith('www.conferencia.') || reqHost.startsWith('www.conferencia.') ||
      forwardedHost.startsWith('www.conferencias.') || reqHost.startsWith('www.conferencias.')) {
    return res.sendFile(path.join(__dirname, 'public', 'conferencias.html'));
  }

  // Redirección retrocompatible de asesoria. / asesorias. hacia conferencias.aizprua.com
  if (forwardedHost.startsWith('asesoria.') || reqHost.startsWith('asesoria.') ||
      forwardedHost.startsWith('asesorias.') || reqHost.startsWith('asesorias.') ||
      forwardedHost.startsWith('www.asesoria.') || reqHost.startsWith('www.asesoria.') ||
      forwardedHost.startsWith('www.asesorias.') || reqHost.startsWith('www.asesorias.')) {
    const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
    return res.redirect(301, 'https://conferencias.aizprua.com' + query);
  }

    // Dominio principal (aizprua.com, www.aizprua.com, localhost): nuevo portal principal
  return res.sendFile(path.join(__dirname, 'public', 'principal.html'));
});

app.get('/index.html', (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/' + query);
});

// 2. Página B: Video y Oferta
app.get('/escudo-preventivo', (req, res) => {
  res.sendFile(path.join(escudoPreventivoDir, 'escudo-preventivo.html'));
});

app.get('/escudo-preventivo.html', (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/escudo-preventivo' + query);
});

// 2.1. Guía Preventiva Anti-Multas 2026 (Embudo Escudo Preventivo)
app.get('/guia-preventiva', (req, res) => {
  res.sendFile(path.join(escudoPreventivoDir, 'guia-preventiva.html'));
});

app.get('/guia-preventiva.html', (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/guia-preventiva' + query);
});

// Validación Bing Webmaster Tools
app.get('/BingSiteAuth.xml', (req, res) => {
  res.type('application/xml');
  res.sendFile(path.join(__dirname, 'public', 'BingSiteAuth.xml'));
});

// 3. Página C: Recursos Gratuitos (Hub de Recursos)
app.get(['/recursos', '/recursos.html'], (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'recursos.html'));
});

app.get(['/recursos-gratuitos', '/recursos-gratuitos.html'], (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/recursos' + query);
});

// 3.1. Biblioteca Interactiva de Recursos (Gated Hub)
app.get('/biblioteca', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'biblioteca.html'));
});

app.get(['/biblioteca.html', '/hub', '/hub.html'], (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/biblioteca' + query);
});

// 3.2. Agendar / Sesión de Calificación de Blindaje Legal
app.get('/agendar', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'agendar.html'));
});

app.get(['/agendar.html', '/blindar', '/blindar.html', '/sesion', '/sesion.html', '/aplicar', '/aplicar.html'], (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/agendar' + query);
});

// 4. Hub Post-Descarga Guía Gratuita
app.get('/gracias-guia', (req, res) => {
  res.sendFile(path.join(escudoPreventivoDir, 'gracias-guia.html'));
});

app.get(['/gracias-guia.html', '/Embudo-Escudo-Preventivo/gracias-guia', '/Embudo-Escudo-Preventivo/gracias-guia.html'], (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/gracias-guia' + query);
});

// 4.1. Playbook Oficial & Super-Guía de Blindaje 2026 (Canónica: /guia-blindaje)
app.get('/guia-blindaje', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'guia-blindaje.html'));
});

app.get(['/guia-blindaje.html', '/playbook', '/playbook.html', '/guia', '/guia.html', '/guia-interactiva', '/docs', '/docs.html', '/blindaje'], (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/guia-blindaje' + query);
});

// 4.2. Guía Práctica: Cómo Conseguir un Préstamo en Panamá 2026 (Canónica: /guia-prestamos)
app.get('/guia-prestamos', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'guia-prestamos.html'));
});

app.get(['/guia-prestamos.html', '/prestamos', '/prestamos.html', '/credito-panama'], (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/guia-prestamos' + query);
});

// 4.3. Plan 360 Empresarial: Kit Físico + Digital (Canónica: /plan-360)
app.get('/plan-360', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'plan-360.html'));
});

app.get(['/plan-360.html', '/plan360', '/plan360.html'], (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/plan-360' + query);
});

// 4.4. Plan 360 Empresarial: Edición Digital Global Hotmart (Canónica: /plan-360-digital)
app.get('/plan-360-digital', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'plan-360-digital.html'));
});

app.get(['/plan-360-digital.html', '/plan360-digital', '/plan360-digital.html', '/digital-360'], (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/plan-360-digital' + query);
});

// 4.5. Página de Agradecimiento Hotmart Plan 360 Digital (Canónica: /gracias-plan-360-digital)
app.get('/gracias-plan-360-digital', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'gracias-plan-360-digital.html'));
});

app.get(['/gracias-plan-360-digital.html', '/gracias-360-digital'], (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/gracias-plan-360-digital' + query);
});

// 4.6. Embudo Test de Auditoría Rápida: Captura (Canónica: /test-empresarial)
app.get('/test-empresarial', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'test-empresarial.html'));
});

app.get(['/test-empresarial.html', '/test', '/test.html', '/auditoria', '/auditoria.html'], (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/test-empresarial' + query);
});

// 4.7. Embudo Test de Auditoría: Gracias + Oferta Tripwire Plan 360 (Canónica: /gracias-test)
app.get('/gracias-test', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'gracias-test.html'));
});

app.get(['/gracias-test.html', '/oferta-test', '/oferta-test.html'], (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/gracias-test' + query);
});

// 4.8. Embudo Test de Auditoría: Web App Interactiva (Canónica: /test-interactivo)
app.get('/test-interactivo', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'test-interactivo.html'));
});

app.get(['/test-interactivo.html', '/quiz', '/quiz.html', '/auditoria-interactiva', '/auditoria-interactiva.html'], (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/test-interactivo' + query);
});

// 4.8.0. Test del Cuadrante: Diagnóstico de Autoempleo (Canónica: /test-autoempleado)
app.get('/test-autoempleado', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'test-autoempleado.html'));
});

app.get(['/test-autoempleado.html', '/autoempleado', '/autoempleo', '/test-cuadrante', '/cuadrante'], (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/test-autoempleado' + query);
});

// 4.8.1. Test Interactivo de Estructura Legal en Panamá (Canónica: /test-estructura)
app.get('/test-estructura', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'test-estructura.html'));
});

app.get(['/test-estructura.html', '/quiz-estructura', '/quiz-estructura.html'], (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/test-estructura' + query);
});

// 4.8.2. Quiz Funnel Ligero de Blindaje Empresarial (Canónica: /quiz-blindaje)
app.get('/quiz-blindaje', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'quiz-blindaje.html'));
});

app.get('/quiz-blindaje.html', (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/quiz-blindaje' + query);
});

// 4.8.3. Calculadora de Libertad Financiera y Presupuesto (Canónica: /calculadora-libertad)
app.get('/calculadora-libertad', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'calculadora-libertad.html'));
});

app.get(['/calculadora-libertad.html', '/libertad-financiera', '/calculadora-inversion'], (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/calculadora-libertad' + query);
});

// 4.9. Tienda Online de Kits y Soluciones (Canónica: /tienda)
app.get('/tienda', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'tienda.html'));
});

app.get(['/tienda.html', '/catalogo', '/catalogo.html', '/productos', '/productos.html', '/store'], (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/tienda' + query);
});

// 4.9.1. Escuela de Negocios Aizprua S.E. (Canónica: /escuela)
app.get('/escuela', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'escuela.html'));
});

app.get(['/escuela.html', '/campus', '/campus.html', '/academia', '/academia.html'], (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/escuela' + query);
});

// 4.10. Blog de Inteligencia Empresarial & Legal (Canónica: /blog)
app.get('/blog', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'blog.html'));
});

app.get(['/blog.html', '/articulos', '/articulos.html', '/noticias'], (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/blog' + query);
});

// 4.11. Artículos Individuales del Blog
app.get('/articulo-emprender', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'articulo-emprender.html'));
});

app.get(['/articulo-emprender.html', '/como-empezar-a-emprender', '/como-empezar-a-emprender.html'], (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/articulo-emprender' + query);
});

app.get('/articulo-mentalidad', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'articulo-mentalidad.html'));
});

app.get(['/articulo-mentalidad.html', '/cambiar-manera-de-pensar', '/cambiar-manera-de-pensar.html'], (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/articulo-mentalidad' + query);
});

app.get('/articulo-credito-bancario', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'articulo-credito-bancario.html'));
});

app.get(['/articulo-credito-bancario.html', '/requisitos-credito-bancario', '/credito-comercial-panama'], (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/articulo-credito-bancario' + query);
});

app.get('/articulo-contratos-comerciales', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'articulo-contratos-comerciales.html'));
});

app.get(['/articulo-contratos-comerciales.html', '/errores-contratos-comerciales', '/contratos-panama'], (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/articulo-contratos-comerciales' + query);
});

app.get('/articulo-multas-panama', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'articulo-multas-panama.html'));
});

app.get(['/articulo-multas-panama.html', '/multas-dgi-css', '/multas-dgi-panama', '/multas-ocultas-panama'], (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/articulo-multas-panama' + query);
});

app.get('/articulo-dv-ruc-panama', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'articulo-dv-ruc-panama.html'));
});

app.get(['/articulo-dv-ruc-panama.html', '/calcular-dv-panama', '/digito-verificador-ruc', '/ruc-dv-panama'], (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/articulo-dv-ruc-panama' + query);
});

app.get('/articulo-cierre-fiscal-panama', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'articulo-cierre-fiscal-panama.html'));
});

app.get(['/articulo-cierre-fiscal-panama.html', '/cierre-fiscal-panama', '/cierre-fiscal-2026'], (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/articulo-cierre-fiscal-panama' + query);
});

// 4.12. Checklist Maestro de Cumplimiento Comercial en Panamá (Canónica: /checklist-comercial)
app.get('/checklist-comercial', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'checklist-comercial.html'));
});

app.get(['/checklist-comercial.html', '/checklist', '/checklist.html', '/cumplimiento-comercial'], (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/checklist-comercial' + query);
});

// 5. Hub Post-Pago (Protegido por Sesión Criptográfica)
app.get('/gracias', (req, res) => {
  if (!isValidPaymentSession(req.headers.cookie)) {
    console.log('🔒 Acceso no autorizado bloqueado a /gracias. Redirigiendo a /escudo-preventivo...');
    return res.redirect('/escudo-preventivo');
  }
  res.sendFile(path.join(escudoPreventivoDir, 'gracias.html'));
});

app.get('/gracias.html', (req, res) => {
  res.redirect(301, '/gracias');
});

// 6. Política de Privacidad
app.get('/privacidad', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'privacidad.html'));
});

app.get('/privacidad.html', (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/privacidad' + query);
});

// 7. Términos y Condiciones
app.get('/terminos', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'terminos.html'));
});

app.get('/terminos.html', (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/terminos' + query);
});

// 7.1. Política de Reembolso, Cancelación y Entrega
app.get('/reembolsos', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'reembolsos.html'));
});

app.get(['/reembolsos.html', '/politica-de-reembolso', '/politica-reembolso', '/politica-de-reembolso.html'], (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/reembolsos' + query);
});

// 8. Generador Ejecutivo de Hoja de Ruta
app.get('/hoja-de-ruta', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'hoja-de-ruta.html'));
});

app.get('/hoja-de-ruta.html', (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/hoja-de-ruta' + query);
});

// 9. Embudo Masterclass / Webinar (Completamente aislado sin redirecciones a la landing)
const masterclassDir = path.join(__dirname, 'public', 'Masterclass-Webinar');

app.get(['/masterclass', '/masterclass/', '/masterclass/index.html', '/Masterclass-Webinar', '/Masterclass-Webinar/'], (req, res) => {
  res.sendFile(path.join(masterclassDir, 'index.html'));
});
app.get(['/webinar', '/clase', '/envivo'], (req, res) => {
  res.sendFile(path.join(masterclassDir, 'index.html'));
});
app.get(['/masterclass/empresa', '/masterclass/empresa.html', '/empresa.html'], (req, res) => {
  res.sendFile(path.join(masterclassDir, 'empresa.html'));
});
app.get(['/masterclass/profesional', '/masterclass/profesional.html', '/profesional.html'], (req, res) => {
  res.sendFile(path.join(masterclassDir, 'profesional.html'));
});
app.get(['/masterclass/gracias-empresa', '/masterclass/gracias-empresa.html', '/gracias-empresa.html'], (req, res) => {
  res.sendFile(path.join(masterclassDir, 'gracias-empresa.html'));
});
app.get(['/masterclass/gracias-profesional', '/masterclass/gracias-profesional.html', '/gracias-profesional.html'], (req, res) => {
  res.sendFile(path.join(masterclassDir, 'gracias-profesional.html'));
});

// 10. Verificador de Sitios Web & Preparación para Agentes IA (Canónica: /verificador)
app.get('/verificador', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'verificador.html'));
});

app.get('/verificador.html', (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/verificador' + query);
});

// 10.1. Auditor SEO 2026 - 65 Factores (Canónica: /auditor-seo)
app.get('/auditor-seo', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'auditor-seo.html'));
});

app.get(['/auditor-seo.html', '/auditoria-seo', '/auditoria-seo.html', '/analizador-seo', '/analizador-seo.html', '/seo-audit'], (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/auditor-seo' + query);
});

app.get(['/demo-100', '/verificador/demo-100', '/plantilla-100', '/plantilla-100.html'], (req, res) => {
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Security-Policy', "default-src 'self' https: data: 'unsafe-inline';");
  res.sendFile(path.join(__dirname, 'public', 'plantilla-100.html'));
});

// 10.1. Hub Oficial de Enlaces & Bio Link (Canónica: /links)
app.get('/links', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'links.html'));
});

app.get(['/links.html', '/bio', '/bio.html'], (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/links' + query);
});

// 10.2. Página de Próximo Lanzamiento / En Construcción (Canónica: /construccion)
app.get('/construccion', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'construccion.html'));
});

app.get(['/construccion.html', '/proximamente', '/proximamente.html'], (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/construccion' + query);
});

// 10.3. Formulario de Diagnóstico Empresarial Previo (Canónica: /formulario-diagnostico)
app.get('/formulario-diagnostico', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'formulario-diagnostico.html'));
});

app.get(['/formulario-diagnostico.html', '/expediente', '/expediente.html', '/ficha-diagnostico'], (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/formulario-diagnostico' + query);
});

// 10.4. Informe Técnico de Diagnóstico (Canónica: /informe-diagnostico)
app.get('/informe-diagnostico', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'informe-diagnostico.html'));
});

app.get(['/informe-diagnostico.html', '/informe', '/informe.html'], (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/informe-diagnostico' + query);
});

// 10.5. Buscador y Validador de RUC / DV en Panamá (Canónica: /ruc)
app.get('/ruc', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'ruc.html'));
});

app.get(['/ruc.html', '/buscador-ruc', '/buscador-ruc.html', '/validador-ruc', '/validador-ruc.html'], (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/ruc' + query);
});

// 10.6. Calculadora de Precios y Rentabilidad (Método 4E - Canónica: /calculadora-precios)
app.get('/calculadora-precios', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'calculadora-precios.html'));
});

app.get(['/calculadora-precios.html', '/calculadora', '/calculadora.html', '/calculadora-costos', '/calculadora-costos.html'], (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/calculadora-precios' + query);
});

// 10.7. Guía Oficial de Préstamos Comerciales (Canónica: /guia-prestamos)
app.get('/guia-prestamos', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'guia-prestamos.html'));
});

app.get(['/guia-prestamos.html', '/prestamos', '/prestamos.html'], (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/guia-prestamos' + query);
});

// 10.8. Simulador de Préstamos Comerciales & Test Bancario SBP (Canónica: /simulador-prestamos)
app.get('/simulador-prestamos', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'simulador-prestamos.html'));
});

app.get(['/simulador-prestamos.html', '/simulador-prestamo', '/simulador-prestamo.html', '/calculadora-prestamos', '/calculadora-prestamos.html', '/test-bancario', '/test-bancario.html'], (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/simulador-prestamos' + query);
});

// 10.8.1. Calculadora de Gastos de Cierre Inmobiliarios (Canónica: /calculadora-gastos-cierre)
app.get('/calculadora-gastos-cierre', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'calculadora-gastos-cierre.html'));
});

app.get(['/calculadora-gastos-cierre.html', '/calculadora-cierre', '/calculadora-cierre.html', '/calculadora-inmobiliaria', '/calculadora-inmobiliaria.html', '/gastos-de-cierre', '/gastos-de-cierre.html'], (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/calculadora-gastos-cierre' + query);
});

// 10.8.2. Simulador de Estado de Resultados (Canónica: /simulador-estado-resultados)
app.get('/simulador-estado-resultados', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'simulador-estado-resultados.html'));
});

app.get(['/simulador-estado-resultados.html', '/estado-de-resultados', '/estado-de-resultados.html', '/calculadora-rentabilidad', '/calculadora-rentabilidad.html'], (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/simulador-estado-resultados' + query);
});

// 10.8.3. Simulador de Burn Rate & Runway (Canónica: /simulador-runway)
app.get('/simulador-runway', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'simulador-runway.html'));
});

app.get(['/simulador-runway.html', '/simulador-burn-rate', '/simulador-burn-rate.html', '/simulador-burn-rate-runway', '/simulador-burn-rate-runway.html', '/burn-rate', '/runway'], (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/simulador-runway' + query);
});

// 10.8.4. Calculadora de Honorarios y Servicios (Canónica: /calculadora-honorarios)
app.get('/calculadora-honorarios', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'calculadora-honorarios.html'));
});

app.get(['/calculadora-honorarios.html', '/calculadora-consultor', '/calculadora-consultor.html', '/calculadora-servicios', '/calculadora-servicios.html', '/calculadora-tarifas', '/calculadora-tarifas.html'], (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/calculadora-honorarios' + query);
});

// 10.8.5. Calculadora de Nómina, CSS (SIPE) y Salario Neto (Canónica: /calculadora-nomina)
app.get('/calculadora-nomina', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'calculadora-nomina.html'));
});

app.get(['/calculadora-nomina.html', '/calculadora-planilla', '/calculadora-planilla.html', '/calculadora-css', '/calculadora-css.html', '/calculadora-salario-neto', '/calculadora-salario-neto.html'], (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/calculadora-nomina' + query);
});

// 10.8.6. Calculadora de Liquidación y Prestaciones Laborales (Canónica: /calculadora-liquidacion)
app.get('/calculadora-liquidacion', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'calculadora-liquidacion.html'));
});

app.get(['/calculadora-liquidacion.html', '/calculadora-prestaciones', '/calculadora-prestaciones.html', '/liquidacion-panama', '/liquidacion-panama.html'], (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/calculadora-liquidacion' + query);
});

// 10.8.7. Calendario Fiscal Interactivo 2027 (Canónica: /calendario-fiscal)
app.get('/calendario-fiscal', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'calendario-fiscal.html'));
});

app.get(['/calendario-fiscal.html', '/calendario-fiscal-2027', '/calendario-tributario'], (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/calendario-fiscal' + query);
});

// 10.8.8. El calendario — Vista Visual por Días 2027 (Canónica: /el-calendario)
app.get('/el-calendario', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'el-calendario.html'));
});

app.get('/el-calendario.html', (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/el-calendario' + query);
});

const CALENDARIO_SHEET_WEBHOOK = 'https://script.google.com/macros/s/AKfycbwWvEs1skfTZZoqFdVZQgALnLqJrI-gW5C56FFKXvjLPfLwJoHo9UsbJtxsrf1iwF50Cw/exec';
const calendarioAlertLeads = [];
app.post('/api/calendario-alerta', async (req, res) => {
  const { name, phone, email, perfil, origen } = req.body || {};
  if (!name || !email) {
    return res.status(400).json({ ok: false, message: 'Nombre y correo son obligatorios.' });
  }
  const lead = { name, phone: phone || '', email, perfil: perfil || '', origen: origen || 'Calendario Fiscal 2027', at: new Date().toISOString() };
  calendarioAlertLeads.unshift(lead);
  if (calendarioAlertLeads.length > 200) calendarioAlertLeads.pop();
  console.log('[CALENDARIO_ALERTA]', JSON.stringify(lead));

  try {
    await fetch(CALENDARIO_SHEET_WEBHOOK, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tipo: 'calendario',
        nombre: name,
        email: email,
        telefono: phone || '',
        perfil: perfil || '',
        origen: lead.origen
      })
    });
  } catch (err) {
    console.warn('[CALENDARIO_WEBHOOK_WARN]', err.message);
  }

  res.json({ ok: true, message: 'Listo. Quedaste registrado para recibir recordatorios antes de cada fecha clave.' });
});

app.get('/api/calendario.ics', (req, res) => {
  const perfil = String(req.query.perfil || '').toLowerCase();
  const isNatural = perfil.includes('natural');
  const events = [];

  for (let m = 0; m < 12; m++) {
    const mm = String(m + 1).padStart(2, '0');
    const lastDay = String(new Date(2027, m + 1, 0).getDate()).padStart(2, '0');
    events.push({ date: `2027${mm}15`, title: m === 0 ? 'DGI: ITBMS dic 2026 (Form. 430/431)' : 'DGI: ITBMS mensual (Form. 430/431)', desc: 'Declarar y pagar dentro de los primeros 15 días del mes.' });
    events.push({ date: `2027${mm}20`, title: 'CSS: Presentación Planilla SIPE', desc: 'Presentar planilla mensual en SIPE hasta el día 20.' });
    events.push({ date: `2027${mm}${lastDay}`, title: 'CSS: Fecha límite Pago Cuota SIPE', desc: 'Cancelar factura SIPE antes de finalizar el mes.' });
  }

  if (!isNatural) {
    events.push({ date: '20270115', title: 'DGI: Tasa Única (Sociedades jul-dic)', desc: 'Pago anual Tasa Única para sociedades inscritas julio-diciembre.' });
    events.push({ date: '20270715', title: 'DGI: Tasa Única (Sociedades ene-jun)', desc: 'Pago anual Tasa Única para sociedades inscritas enero-junio.' });
    events.push({ date: '20270331', title: 'DGI: Renta Persona Jurídica + Impuesto de Aviso', desc: 'Presentar Declaración Jurada de Renta Jurídica e Impuesto de Aviso.' });
    events.push({ date: '20270430', title: 'DGI: Prórroga Renta Jurídica (solo presentación)', desc: 'El pago del impuesto venció en marzo.' });
  } else {
    events.push({ date: '20270315', title: 'DGI: Renta Persona Natural (Período 2026)', desc: 'Presentar Declaración Jurada de Renta Persona Natural.' });
    events.push({ date: '20270415', title: 'DGI: Prórroga Renta Natural (solo presentación)', desc: 'El pago del impuesto venció en marzo.' });
  }

  events.push(
    { date: '20270415', title: 'MITRADEL: 1ra partida Décimo Tercer Mes', desc: 'Pago primera partida del Décimo Tercer Mes.' },
    { date: '20270630', title: 'DGI: 1ra cuota Impuesto Estimado', desc: 'Primer pago adelantado de Impuesto Estimado.' },
    { date: '20270815', title: 'MITRADEL: 2da partida Décimo Tercer Mes', desc: 'Pago segunda partida del Décimo Tercer Mes.' },
    { date: '20270930', title: 'DGI: 2da cuota Impuesto Estimado', desc: 'Segundo pago adelantado de Impuesto Estimado.' },
    { date: '20271215', title: 'MITRADEL: 3ra partida Décimo Tercer Mes', desc: 'Pago tercera partida del Décimo Tercer Mes.' },
    { date: '20271231', title: 'DGI: 3ra cuota Estimado y Cierre Fiscal 2027', desc: 'Última cuota del estimado y cierre contable del año.' }
  );

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Aizprua S.E.//Calendario Fiscal Panama 2027//ES',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Aizprua S.E. - Calendario Fiscal Panama 2027'
  ];

  events.forEach((ev, idx) => {
    lines.push(
      'BEGIN:VEVENT',
      `UID:aizprua-2027-${idx}-${ev.date}@aizprua.com`,
      `DTSTART;VALUE=DATE:${ev.date}`,
      `DTEND;VALUE=DATE:${ev.date}`,
      `SUMMARY:${ev.title}`,
      `DESCRIPTION:${ev.desc} — https://aizprua.com/calendario-fiscal`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:Recordatorio Aizprua S.E.: ${ev.title}`,
      'TRIGGER:-P3D',
      'END:VALARM',
      'END:VEVENT'
    );
  });

  lines.push('END:VCALENDAR');
  res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="calendario-fiscal-panama-2027.ics"');
  res.send(lines.join('\r\n'));
});

// 10.9. Cotización Comercial Ejecutiva (Canónica: /cotizacion)
app.get('/cotizacion', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'cotizacion.html'));
});

app.get(['/cotizacion.html', '/cotizar', '/cotizar.html'], (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/cotizacion' + query);
});

// 10.10. Factura Proforma Ejecutiva (Canónica: /factura)
app.get('/factura', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'factura.html'));
});

app.get(['/factura.html', '/proforma', '/proforma.html'], (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/factura' + query);
});

// 10.11. Presentación Ejecutiva para Eventos (Canónica: /presentacion)
app.get(['/presentacion', '/evento', '/presentacion-evento'], (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'presentacion-evento.html'));
});

app.get(['/presentacion.html', '/evento.html', '/presentacion-evento.html'], (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/presentacion' + query);
});

// 10.12. Confirmación de Pago de Factura / Proforma (Canónica: /gracias-factura)
app.get('/gracias-factura', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'gracias-factura.html'));
});

app.get(['/gracias-factura.html', '/factura-pagada', '/pago-exitoso'], (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/gracias-factura' + query);
});

// 10.13. Escudo Preventivo (Rutas amigables en singular y plural con redirección a https://escudo.aizprua.com)
app.get(['/escudo', '/escudos', '/escudo.html', '/escudos.html'], (req, res) => {
  const forwardedHost = (req.headers['x-forwarded-host'] || '').split(',')[0].trim().toLowerCase().replace(/:\d+$/, '');
  const reqHost = (req.headers.host || req.hostname || '').toLowerCase().replace(/:\d+$/, '');
  const isEscudoSub = forwardedHost.startsWith('escudo.') || reqHost.startsWith('escudo.') ||
                      forwardedHost.startsWith('escudos.') || reqHost.startsWith('escudos.') ||
                      forwardedHost.startsWith('www.escudo.') || reqHost.startsWith('www.escudo.') ||
                      forwardedHost.startsWith('www.escudos.') || reqHost.startsWith('www.escudos.');
  if (isEscudoSub) {
    return res.sendFile(path.join(escudoPreventivoDir, 'index.html'));
  }
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, 'https://escudo.aizprua.com' + query);
});

// 10.14. Servicio Llave en Mano & Formalización Empresarial (Redirección a https://llave.aizprua.com)
app.get(['/llave', '/llaves', '/llave.html', '/llaves.html', '/llave-en-mano', '/llave-en-mano.html', '/paquetes', '/servicios', '/paquetes.html', '/servicios.html'], (req, res) => {
  const forwardedHost = (req.headers['x-forwarded-host'] || '').split(',')[0].trim().toLowerCase().replace(/:\d+$/, '');
  const reqHost = (req.headers.host || req.hostname || '').toLowerCase().replace(/:\d+$/, '');
  const isLlaveSub = forwardedHost.startsWith('llave.') || reqHost.startsWith('llave.') ||
                     forwardedHost.startsWith('llaves.') || reqHost.startsWith('llaves.') ||
                     forwardedHost.startsWith('www.llave.') || reqHost.startsWith('www.llave.') ||
                     forwardedHost.startsWith('www.llaves.') || reqHost.startsWith('www.llaves.');
  if (isLlaveSub) {
    return res.sendFile(path.join(__dirname, 'public', 'llave-en-mano.html'));
  }
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, 'https://llave.aizprua.com' + query);
});

// 10.15. Conferencias Magistrales & Formación In-Company (Redirección a https://conferencias.aizprua.com)
app.get(['/conferencias', '/conferencia', '/conferencias.html', '/conferencia.html', '/asesorias', '/asesorias.html', '/talleres', '/capacitacion', '/capacitaciones', '/talleres.html', '/capacitacion.html', '/capacitaciones.html'], (req, res) => {
  const forwardedHost = (req.headers['x-forwarded-host'] || '').split(',')[0].trim().toLowerCase().replace(/:\d+$/, '');
  const reqHost = (req.headers.host || req.hostname || '').toLowerCase().replace(/:\d+$/, '');
  const isConfSub = forwardedHost.startsWith('conferencia.') || reqHost.startsWith('conferencia.') ||
                    forwardedHost.startsWith('conferencias.') || reqHost.startsWith('conferencias.') ||
                    forwardedHost.startsWith('www.conferencia.') || reqHost.startsWith('www.conferencia.') ||
                    forwardedHost.startsWith('www.conferencias.') || reqHost.startsWith('www.conferencias.') ||
                    forwardedHost.startsWith('asesoria.') || reqHost.startsWith('asesoria.') ||
                    forwardedHost.startsWith('asesorias.') || reqHost.startsWith('asesorias.') ||
                    forwardedHost.startsWith('www.asesoria.') || reqHost.startsWith('www.asesoria.') ||
                    forwardedHost.startsWith('www.asesorias.') || reqHost.startsWith('www.asesorias.');
  if (isConfSub) {
    return res.sendFile(path.join(__dirname, 'public', 'conferencias.html'));
  }
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, 'https://conferencias.aizprua.com' + query);
});

// 10.16. Masterclass & Webinars de Blindaje
app.get(['/masterclass/empresa', '/masterclass/empresa.html'], (req, res) => {
  res.sendFile(path.join(masterclassDir, 'empresa.html'));
});
app.get(['/masterclass/profesional', '/masterclass/profesional.html'], (req, res) => {
  res.sendFile(path.join(masterclassDir, 'profesional.html'));
});
app.get(['/masterclass/gracias-empresa', '/masterclass/gracias-empresa.html'], (req, res) => {
  res.sendFile(path.join(masterclassDir, 'gracias-empresa.html'));
});
app.get(['/masterclass/gracias-profesional', '/masterclass/gracias-profesional.html'], (req, res) => {
  res.sendFile(path.join(masterclassDir, 'gracias-profesional.html'));
});

// 10.17. Centro de Mando Digital & Directorio Maestro (Canónica: /panel)
app.get(['/panel', '/panel-control', '/centro-mando'], (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'panel.html'));
});

app.get(['/panel.html', '/panel-control.html', '/centro-mando.html'], (req, res) => {
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  res.redirect(301, '/panel' + query);
});

// ARCHIVOS ESTÁTICOS (Masterclass, Embudo Escudo, Verificador & Landing Page)
app.use('/masterclass', express.static(masterclassDir, { extensions: ['html'] }));
app.use('/Embudo-Escudo-Preventivo', express.static(escudoPreventivoDir, { index: false }));
app.use(express.static(path.join(__dirname, 'public'), {
  index: false,
  maxAge: '7d',
  etag: true,
  setHeaders: (res, filePath) => {
    if (/\.(html|js|css)$/i.test(filePath)) {
      res.setHeader('Cache-Control', 'public, max-age=300');
    } else if (/\.(webp|avif|png|jpg|jpeg|svg|ico|woff2)$/i.test(filePath)) {
      res.setHeader('Cache-Control', 'public, max-age=604800, stale-while-revalidate=86400');
    }
  }
}));
// Favicon universal fallback (Sincronizado con YouTube)
app.get(['/favicon.ico', '/favicon.svg'], (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'favicon.svg'));
});
app.get('/favicon.png', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'favicon.png'));
});

// 11. Página 404 Oficial
app.get(['/404', '/404.html'], (req, res) => {
  res.status(404).sendFile(path.join(__dirname, 'public', '404.html'));
});

// Registro ligero de URLs 404 reales (excluye bots .php/.env/wp-*)
const recent404Logs = [];
function log404Request(req) {
  const url = req.originalUrl || req.path || '';
  if (/\.(php|env|git|asp|aspx)$/i.test(url) || /wp-admin|wp-login|xmlrpc/i.test(url)) return;
  const entry = {
    path: url,
    referer: req.get('referer') || '(directo)',
    at: new Date().toISOString()
  };
  recent404Logs.unshift(entry);
  if (recent404Logs.length > 50) recent404Logs.pop();
  console.warn(`[404] ${entry.path} | Referer: ${entry.referer}`);
}

app.get('/api/404-log', (req, res) => {
  res.json({ total: recent404Logs.length, items: recent404Logs });
});

// Fallback: redirigir cada embudo o servir página 404 con código de estado HTTP 404
app.get('*', (req, res) => {
  if (req.path.toLowerCase().startsWith('/verificador')) {
    return res.sendFile(path.join(__dirname, 'public', 'verificador.html'));
  }
  if (req.path.toLowerCase().includes('masterclass') || req.path.toLowerCase().includes('webinar')) {
    return res.sendFile(path.join(masterclassDir, 'index.html'));
  }
  if (req.path.startsWith('/api')) {
    return res.status(404).json({ error: 'Endpoint API no encontrado' });
  }
  log404Request(req);
  res.status(404).sendFile(path.join(__dirname, 'public', '404.html'));
});

// ============================================================
// INICIAR SERVIDOR
// ============================================================
app.listen(PORT, () => {
  console.log('');
  console.log('🛡️  Escudo Preventivo Server');
  console.log(`   URL:         http://localhost:${PORT}`);
  console.log(`   Ambiente:    ${CS_CONFIG.host.includes('test') ? '🟡 SANDBOX' : '🟢 PRODUCCIÓN'}`);
  console.log(`   Merchant ID: ${CS_CONFIG.merchantId}`);
  console.log(`   Credenciales: ${CS_CONFIG.keyId ? '✅ Configuradas' : '❌ FALTANTES (configurar .env)'}`);
  const rucUser = process.env.HKA_TOKEN_USUARIO || process.env.HKA_TOKEN_USUAR || process.env.HKA_TOKEN_EMPRESA || process.env.TOKEN_EMPRESA || process.env.TOKEN_USUARIO;
  const rucPass = process.env.HKA_TOKEN_PASSWORD || process.env.HKA_PASSWORD || process.env.TOKEN_PASSWORD || process.env.HKA_PASS;
  console.log(`   RUC & DV DGI: ${rucUser && rucPass ? '✅ Credenciales activas' : '❌ FALTANTES en Coolify (.env)'}`);
  console.log(`   Origins:     ${TARGET_ORIGINS.join(', ')}`);
  console.log('');
});
