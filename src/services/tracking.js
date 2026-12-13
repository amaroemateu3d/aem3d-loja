// ============================================================================
// MOTOR DE RASTREAMENTO DINÂMICO — META PIXEL + GOOGLE TAG (GA4 / GOOGLE ADS)
// Lê os IDs configurados no painel AM3D (RPC get_loja_marketing_config) e
// injeta os scripts oficiais automaticamente sem precisar alterar código.
// ============================================================================

import { supabase, EMPRESA_ID, WHATSAPP_LOJA } from '../supabaseClient';

let loadedConfig = null;
let initialized = false;

function injectMetaPixel(pixelId) {
  const cleanId = String(pixelId || '').replace(/[^0-9]/g, '');
  if (!cleanId || typeof window === 'undefined' || window.__aem3dMetaPixelLoaded) return;
  window.__aem3dMetaPixelLoaded = cleanId;

  /* eslint-disable */
  !(function (f, b, e, v, n, t, s) {
    if (f.fbq) return;
    n = f.fbq = function () {
      n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
    };
    if (!f._fbq) f._fbq = n;
    n.push = n;
    n.loaded = !0;
    n.version = '2.0';
    n.queue = [];
    t = b.createElement(e);
    t.async = !0;
    t.src = v;
    s = b.getElementsByTagName(e)[0];
    s.parentNode.insertBefore(t, s);
  })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
  /* eslint-enable */

  window.fbq('init', cleanId);
  window.fbq('track', 'PageView');
}

function injectGoogleTag(ga4Id, adsId) {
  const primaryId = String(ga4Id || adsId || '').trim();
  if (!primaryId || typeof window === 'undefined' || window.__aem3dGtagLoaded) return;
  window.__aem3dGtagLoaded = primaryId;

  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(primaryId)}`;
  document.head.appendChild(script);

  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    window.dataLayer.push(arguments);
  };
  window.gtag('js', new Date());
  if (ga4Id) window.gtag('config', String(ga4Id).trim());
  if (adsId && String(adsId).trim() !== String(ga4Id || '').trim()) {
    window.gtag('config', String(adsId).trim());
  }
}

export async function initMarketingTracking() {
  if (initialized && loadedConfig) return loadedConfig;
  initialized = true;

  const fallback = {
    metaPixelId: import.meta.env.VITE_META_PIXEL_ID || '',
    googleTagId: import.meta.env.VITE_GOOGLE_TAG_ID || '',
    googleAdsId: import.meta.env.VITE_GOOGLE_ADS_ID || '',
    googleAdsConversionLabel: import.meta.env.VITE_GOOGLE_ADS_CONVERSION_LABEL || '',
    storeWhatsapp: WHATSAPP_LOJA,
    storeEmail: 'amaroemateu3d@gmail.com',
    storeCity: 'Interior de SP',
    storeResponsible: 'Amaro & Mateu 3D',
  };

  try {
    const { data, error } = await supabase.rpc('get_loja_marketing_config', {
      p_empresa_id: EMPRESA_ID,
    });
    if (!error && data && typeof data === 'object') {
      loadedConfig = {
        ...fallback,
        ...data,
        metaPixelId: data.metaPixelId || fallback.metaPixelId,
        googleTagId: data.googleTagId || fallback.googleTagId,
        googleAdsId: data.googleAdsId || fallback.googleAdsId,
        googleAdsConversionLabel: data.googleAdsConversionLabel || fallback.googleAdsConversionLabel,
        storeWhatsapp: data.storeWhatsapp || fallback.storeWhatsapp,
      };
    } else {
      loadedConfig = fallback;
    }
  } catch {
    loadedConfig = fallback;
  }

  if (loadedConfig.metaPixelId) {
    injectMetaPixel(loadedConfig.metaPixelId);
  }
  if (loadedConfig.googleTagId || loadedConfig.googleAdsId) {
    injectGoogleTag(loadedConfig.googleTagId, loadedConfig.googleAdsId);
  }

  return loadedConfig;
}

export function trackViewContent(product, variation = null) {
  if (!product || typeof window === 'undefined') return;
  const price = Number(variation?.preco || product.preco || 0);
  const id = variation?.nome ? `${product.ft_id}_${variation.nome}` : product.ft_id;
  const name = variation?.nome ? `${product.titulo} - ${variation.nome}` : product.titulo;

  try {
    if (typeof window.fbq === 'function') {
      window.fbq('track', 'ViewContent', {
        content_ids: [String(id)],
        content_name: String(name || ''),
        content_type: 'product',
        value: price,
        currency: 'BRL',
      });
    }
    if (typeof window.gtag === 'function') {
      window.gtag('event', 'view_item', {
        currency: 'BRL',
        value: price,
        items: [{ item_id: String(id), item_name: String(name || ''), price }],
      });
    }
  } catch {
    // silencioso
  }
}

export function trackAddToCart(item) {
  if (!item || typeof window === 'undefined') return;
  const value = Number(item.preco || 0) * Number(item.qty || 1);
  const id = item.variacaoNome ? `${item.ft_id}_${item.variacaoNome}` : item.ft_id;

  try {
    if (typeof window.fbq === 'function') {
      window.fbq('track', 'AddToCart', {
        content_ids: [String(id)],
        content_name: String(item.titulo || ''),
        content_type: 'product',
        value,
        currency: 'BRL',
      });
    }
    if (typeof window.gtag === 'function') {
      window.gtag('event', 'add_to_cart', {
        currency: 'BRL',
        value,
        items: [
          {
            item_id: String(id),
            item_name: String(item.titulo || ''),
            price: Number(item.preco || 0),
            quantity: Number(item.qty || 1),
          },
        ],
      });
    }
  } catch {
    // silencioso
  }
}

export function trackInitiateCheckout(items = [], total = 0) {
  if (typeof window === 'undefined') return;
  const safeTotal = Number(total || 0);
  const ids = items.map((i) => String(i.variacaoNome ? `${i.ft_id}_${i.variacaoNome}` : i.ft_id));

  try {
    sessionStorage.setItem(
      'aem3d_last_checkout',
      JSON.stringify({ total: safeTotal, ids, at: Date.now() })
    );
  } catch {
    // ignore
  }

  try {
    if (typeof window.fbq === 'function') {
      window.fbq('track', 'InitiateCheckout', {
        content_ids: ids,
        num_items: items.reduce((a, b) => a + Number(b.qty || 1), 0),
        value: safeTotal,
        currency: 'BRL',
      });
    }
    if (typeof window.gtag === 'function') {
      window.gtag('event', 'begin_checkout', {
        currency: 'BRL',
        value: safeTotal,
        items: items.map((i) => ({
          item_id: String(i.ft_id),
          item_name: String(i.titulo || ''),
          price: Number(i.preco || 0),
          quantity: Number(i.qty || 1),
        })),
      });
    }
  } catch {
    // silencioso
  }
}

export function trackPurchase({ orderNumber = '', total = 0, items = [] } = {}) {
  if (typeof window === 'undefined') return;
  let safeTotal = Number(total || 0);
  let ids = items.map((i) => String(i.ft_id || ''));

  if (safeTotal <= 0) {
    try {
      const saved = JSON.parse(sessionStorage.getItem('aem3d_last_checkout') || 'null');
      if (saved && Date.now() - Number(saved.at || 0) < 2 * 60 * 60 * 1000) {
        safeTotal = Number(saved.total || 0);
        if (ids.length === 0 && Array.isArray(saved.ids)) ids = saved.ids;
      }
    } catch {
      // ignore
    }
  }

  try {
    if (typeof window.fbq === 'function') {
      window.fbq('track', 'Purchase', {
        content_ids: ids,
        content_type: 'product',
        value: safeTotal,
        currency: 'BRL',
      });
    }
    if (typeof window.gtag === 'function') {
      window.gtag('event', 'purchase', {
        transaction_id: String(orderNumber || `AEM3D-${Date.now()}`),
        currency: 'BRL',
        value: safeTotal,
        items: items.map((i) => ({
          item_id: String(i.ft_id || ''),
          item_name: String(i.titulo || ''),
          price: Number(i.preco || 0),
          quantity: Number(i.qty || 1),
        })),
      });
      if (loadedConfig?.googleAdsId && loadedConfig?.googleAdsConversionLabel) {
        window.gtag('event', 'conversion', {
          send_to: `${loadedConfig.googleAdsId}/${loadedConfig.googleAdsConversionLabel}`,
          value: safeTotal,
          currency: 'BRL',
          transaction_id: String(orderNumber || ''),
        });
      }
    }
  } catch {
    // silencioso
  }
}
