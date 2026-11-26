// Giris noktasi. Phaser vendor/phaser.min.js ile global olarak yuklenir (derleme adimi yok).
import { boot } from './ui/app.js';

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}

// Cevrimdisi kullanim: service worker (HTTPS / localhost gerekir)
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  });
}
