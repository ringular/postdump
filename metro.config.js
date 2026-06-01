// @ts-check
const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');
const { createProxyMiddleware } = require('http-proxy-middleware');

const projectRoot = __dirname;
const BACKEND_URL = 'http://127.0.0.1:3001';

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(projectRoot);

config.resolver.alias = {
  '@': path.resolve(projectRoot, 'src'),
};

// Proxy /api requests through Metro tunnel to the local backend.
// This way the phone only needs the tunnel URL — Metro forwards API
// calls to 127.0.0.1:3001. Works on any network.
const apiProxy = createProxyMiddleware({
  target: BACKEND_URL,
  changeOrigin: true,
});

config.server = {
  ...config.server,
  // enhanceMiddleware receives (metroMiddleware, server) — NOT an Express app.
  // Return a Connect middleware that proxies /api/* to the backend, else falls
  // through to Metro for JS/asset requests.
  enhanceMiddleware: (metroMiddleware, server) => {
    return (req, res, next) => {
      if (req.url.startsWith('/api/')) {
        return apiProxy(req, res, next);
      }
      return metroMiddleware(req, res, next);
    };
  },
};

module.exports = config;
