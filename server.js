'use strict';

const express = require('express');
const path = require('node:path');
const collection = require('./data/collection.json');

const app = express();
const publicDir = path.join(__dirname, 'public');
const port = Number(process.env.PORT ?? 3000);
const siteUrl = process.env.SITE_URL || process.env.RENDER_EXTERNAL_URL;

if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid PORT');

app.disable('x-powered-by');
app.use((req, res, next) => {
  res.set({
    'Content-Security-Policy': "default-src 'self'; script-src 'self' https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; frame-src https://yandex.ru/map-widget/v1/; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()'
  });
  next();
});

app.get('/api/health', (req, res) => res.set('Cache-Control', 'no-store').json({ status: 'ok' }));
app.get('/api/collection', (req, res) => res.json(collection));
app.get('/api/collection/:id', (req, res) => {
  const product = collection.find(item => item.id === req.params.id);
  if (!product) return res.status(404).json({ error: 'Модель не найдена' });
  res.json(product);
});
app.use('/api', (req, res) => res.status(404).json({ error: 'Маршрут не найден' }));

if (siteUrl) {
  const { readFileSync } = require('node:fs');
  const url = new URL(siteUrl);
  const origin = url.origin.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
  if (!/^https?:\/\//.test(origin)) throw new Error('SITE_URL must be an HTTP(S) URL');
  const html = readFileSync(path.join(publicDir, 'index.html'), 'utf8')
    .replace('content="/images/hero.webp"', 'content="' + origin + '/images/hero.webp"')
    .replace('<!-- public-url -->', '<link rel="canonical" href="' + origin + '/"><meta property="og:url" content="' + origin + '/">');
  app.get(['/', '/index.html'], (req, res) => res.type('html').send(html));
}

app.use(express.static(publicDir));
app.use((req, res) => res.status(404).sendFile(path.join(publicDir, '404.html')));
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = err.status >= 400 && err.status < 500 ? err.status : 500;
  if (status === 500) console.error(err);
  const message = status === 500 ? 'Внутренняя ошибка сервера' : 'Некорректный запрос';
  if (/^\/api(?:\/|$)/.test(req.path)) return res.status(status).json({ error: message });
  res.status(status).type('text').send(message);
});

if (require.main === module) {
  const server = app.listen(port, '0.0.0.0', () => console.log('Шоурум брендовой одежды — порт ' + port));
  server.on('error', error => {
    console.error('Ошибка запуска сервера:', error.message);
    process.exitCode = 1;
  });
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => server.close());
  }
}

module.exports = app;
