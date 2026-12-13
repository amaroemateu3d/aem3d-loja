// ============================================================================
// FEED AUTOMÁTICO DE PRODUTOS (Google Merchant Center + Meta Commerce Catalog)
// Endpoint: https://aem3d.com.br/feed-produtos.xml (rewrite -> /api/feed)
// Suporta ?min_stock=2 (override) e ?format=json (prévia para o painel admin)
// ============================================================================

const DEFAULT_EMPRESA_ID = 'a0d8e8fc-66de-4e31-8c4d-eb4044c3c3a9';
const STORE_BASE_URL = 'https://aem3d.com.br';

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function cleanText(str, maxLen = 5000) {
  return String(str || '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function slugVar(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 28);
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    const supaUrl = (process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || 'https://jccjylxmbrmatpiltplo.supabase.co').replace(/\/$/, '');
    const supaKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;

    if (!supaUrl || !supaKey) {
      return res.status(500).json({ error: 'Variáveis do Supabase não configuradas na Vercel.' });
    }

    const headers = {
      apikey: supaKey,
      Authorization: `Bearer ${supaKey}`,
      'Content-Type': 'application/json',
    };

    const [catResp, cfgResp] = await Promise.all([
      fetch(`${supaUrl}/rest/v1/rpc/get_loja_catalogo`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ p_empresa_id: DEFAULT_EMPRESA_ID }),
      }),
      fetch(`${supaUrl}/rest/v1/rpc/get_loja_marketing_config`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ p_empresa_id: DEFAULT_EMPRESA_ID }),
      }),
    ]);

    if (!catResp.ok) {
      const txt = await catResp.text();
      return res.status(500).json({ error: `Falha ao consultar catálogo (${catResp.status}): ${txt}` });
    }

    const catalog = (await catResp.json()) || [];
    const mktCfg = cfgResp.ok ? (await cfgResp.json()) || {} : {};

    const minStockParam = req.query?.min_stock;
    const minStock =
      minStockParam !== undefined && minStockParam !== ''
        ? Math.max(1, parseInt(minStockParam, 10) || 1)
        : Math.max(1, parseInt(mktCfg.feedMinStock ?? 1, 10) || 1);

    const format = String(req.query?.format || 'xml').toLowerCase();
    const feedItems = [];

    for (const prod of catalog) {
      const ftId = String(prod.ft_id || '').trim();
      if (!ftId) continue;

      const basePrice = Number(prod.preco || 0);
      if (basePrice <= 0) continue;

      const fisicoTotal = Math.max(0, Number(prod.estoque || 0));
      if (fisicoTotal < minStock) continue;

      const baseFotos = Array.isArray(prod.fotos) ? prod.fotos.filter(Boolean) : [];
      const titulo = cleanText(prod.titulo || ftId, 150);
      const descricao = cleanText(
        prod.descricao ||
          `${titulo} — Peça exclusiva produzida em impressão 3D de alta qualidade pela A&M 3D. 5% OFF no Pix e envio para todo o Brasil.`,
        4500
      );
      const categorias = Array.isArray(prod.categorias) ? prod.categorias : [];
      const productType = categorias.length > 0 ? categorias.join(' > ') : 'Impressão 3D > Decoração e Presentes';

      const vars = Array.isArray(prod.variacoes) ? prod.variacoes : [];

      if (vars.length > 0) {
        for (const v of vars) {
          const vStock = Math.min(fisicoTotal, Math.max(0, Number(v?.estoque ?? 0)));
          if (vStock < minStock) continue;

          const vName = cleanText(v.nome || 'Padrão', 60);
          const vPrice = Number(v.preco || basePrice);
          if (vPrice <= 0) continue;

          const vFotos = [
            ...(Array.isArray(v.fotos) ? v.fotos.filter(Boolean) : []),
            ...(v.foto ? [v.foto] : []),
            ...baseFotos,
          ].filter((u, idx, arr) => u && arr.indexOf(u) === idx);

          const mainImg = vFotos[0] || `${STORE_BASE_URL}/logo.png`;
          const extraImgs = vFotos.slice(1, 6);

          feedItems.push({
            id: `${ftId}_${slugVar(vName) || 'VAR'}`,
            item_group_id: ftId,
            ft_id: ftId,
            title: cleanText(`${titulo} - ${vName}`, 150),
            description: descricao,
            link: `${STORE_BASE_URL}/?produto=${encodeURIComponent(ftId)}&variacao=${encodeURIComponent(vName)}`,
            image_link: mainImg,
            additional_image_links: extraImgs,
            price: vPrice,
            stock: vStock,
            color: vName,
            product_type: productType,
          });
        }
      } else {
        const mainImg = baseFotos[0] || `${STORE_BASE_URL}/logo.png`;
        const extraImgs = baseFotos.slice(1, 6);

        feedItems.push({
          id: ftId,
          item_group_id: null,
          ft_id: ftId,
          title: titulo,
          description: descricao,
          link: `${STORE_BASE_URL}/?produto=${encodeURIComponent(ftId)}`,
          image_link: mainImg,
          additional_image_links: extraImgs,
          price: basePrice,
          stock: fisicoTotal,
          color: null,
          product_type: productType,
        });
      }
    }

    if (format === 'json') {
      res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
      return res.status(200).json({
        ok: true,
        minStock,
        totalCatalog: catalog.length,
        eligibleCount: feedItems.length,
        feedUrl: `${STORE_BASE_URL}/feed-produtos.xml`,
        generatedAt: new Date().toISOString(),
        items: feedItems,
      });
    }

    const itemsXml = feedItems
      .map((it) => {
        const extraXml = (it.additional_image_links || [])
          .map((img) => `      <g:additional_image_link>${escapeXml(img)}</g:additional_image_link>`)
          .join('\n');
        const groupXml = it.item_group_id
          ? `      <g:item_group_id>${escapeXml(it.item_group_id)}</g:item_group_id>\n`
          : '';
        const colorXml = it.color
          ? `      <g:color>${escapeXml(it.color)}</g:color>\n`
          : '';

        return `    <item>
      <g:id>${escapeXml(it.id)}</g:id>
${groupXml}      <g:title>${escapeXml(it.title)}</g:title>
      <g:description>${escapeXml(it.description)}</g:description>
      <g:link>${escapeXml(it.link)}</g:link>
      <g:image_link>${escapeXml(it.image_link)}</g:image_link>
${extraXml ? extraXml + '\n' : ''}      <g:condition>new</g:condition>
      <g:availability>in_stock</g:availability>
      <g:price>${it.price.toFixed(2)} BRL</g:price>
      <g:brand>A&amp;M 3D</g:brand>
      <g:identifier_exists>no</g:identifier_exists>
      <g:product_type>${escapeXml(it.product_type)}</g:product_type>
${colorXml}      <g:shipping>
        <g:country>BR</g:country>
      </g:shipping>
    </item>`;
      })
      .join('\n');

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss xmlns:g="http://base.google.com/ns/1.0" version="2.0">
  <channel>
    <title>A&amp;M 3D — Catálogo Oficial</title>
    <link>${STORE_BASE_URL}</link>
    <description>Produtos em Impressão 3D, Presentes e Decoração — A&amp;M 3D (aem3d.com.br)</description>
${itemsXml}
  </channel>
</rss>`;

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 's-maxage=600, stale-while-revalidate=1200');
    return res.status(200).send(xml);
  } catch (err) {
    console.error('[feed] Erro ao gerar feed XML:', err);
    return res.status(500).json({ error: err?.message || String(err) });
  }
}
