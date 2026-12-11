import { createClient } from '@supabase/supabase-js';

function parseDimensions(medidaStr) {
  const nums = String(medidaStr || '')
    .replace(/,/g, '.')
    .match(/\d+(\.\d+)?/g);
  if (nums && nums.length >= 3) {
    return {
      width: Math.max(11, Math.round(Number(nums[0]))),
      height: Math.max(2, Math.round(Number(nums[1]))),
      length: Math.max(16, Math.round(Number(nums[2]))),
    };
  }
  return { width: 16, height: 8, length: 20 };
}

function parseWeightKg(pesoStr) {
  const raw = String(pesoStr || '').trim().toLowerCase().replace(',', '.');
  const num = parseFloat(raw);
  if (!num || Number.isNaN(num)) return 0.3;
  if (raw.includes('kg')) return Math.max(0.05, num);
  return Math.max(0.05, num / 1000);
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const token = process.env.MELHOR_ENVIO_TOKEN;
  const cepOrigem = (process.env.MELHOR_ENVIO_CEP_ORIGEM || '13347458').replace(/\D/g, '');
  if (!token) {
    return res.status(400).json({ error: 'MELHOR_ENVIO_TOKEN não configurado.' });
  }

  try {
    const { pedidoId } = req.body || {};
    if (!pedidoId) return res.status(400).json({ error: 'Informe pedidoId.' });

    const supabase = createClient(
      process.env.VITE_SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY
    );

    // Verifica autenticação do admin enviado no header Authorization
    const authHeader = req.headers.authorization || '';
    if (authHeader.startsWith('Bearer ')) {
      const userClient = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY, {
        global: { headers: { Authorization: authHeader } },
      });
      const { data: pedidoRow, error: pErr } = await userClient
        .from('loja_pedidos')
        .select('*')
        .eq('id', pedidoId)
        .single();
      if (pErr || !pedidoRow) {
        return res.status(403).json({ error: 'Pedido não encontrado ou sem permissão.' });
      }

      const end = pedidoRow.endereco || {};
      const itens = Array.isArray(pedidoRow.itens) ? pedidoRow.itens : [];
      const baseUrl =
        process.env.MELHOR_ENVIO_SANDBOX === 'true'
          ? 'https://sandbox.melhorenvio.com.br'
          : 'https://melhorenvio.com.br';

      const shipmentProducts = (itens.length > 0 ? itens : [{}]).map((it, idx) => {
        const dims = parseDimensions(it.medida_com_caixa);
        return {
          id: String(it.ft_id || idx),
          width: dims.width,
          height: dims.height,
          length: dims.length,
          weight: parseWeightKg(it.peso_com_caixa),
          insurance_value: Math.max(1, Number(it.preco || 20)),
          quantity: Math.max(1, Number(it.qty || 1)),
        };
      });

      const totalWeight = Number(
        Math.max(
          0.1,
          shipmentProducts.reduce((acc, p) => acc + p.weight * p.quantity, 0)
        ).toFixed(2)
      );
      const maxWidth = Math.max(11, ...shipmentProducts.map((p) => p.width));
      const maxLength = Math.max(16, ...shipmentProducts.map((p) => p.length));
      const sumHeight = Math.min(
        80,
        Math.max(4, shipmentProducts.reduce((acc, p) => acc + p.height * p.quantity, 0))
      );

      // 1. Busca dados do remetente na conta do Melhor Envio
      const meRes = await fetch(`${baseUrl}/api/v2/me`, {
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
          'User-Agent': 'AEM3D Loja (contato@aem3d.com.br)',
        },
      });
      const meData = await meRes.json();

      // 2. Cota serviços disponíveis para escolher o serviço correspondente (ou PAC/Jadlog mais próximo)
      const calcRes = await fetch(`${baseUrl}/api/v2/me/shipment/calculate`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
          'User-Agent': 'AEM3D Loja (contato@aem3d.com.br)',
        },
        body: JSON.stringify({
          from: { postal_code: cepOrigem },
          to: { postal_code: String(end.cep || '').replace(/\D/g, '') },
          products: shipmentProducts,
        }),
      });
      const calcList = await calcRes.json();
      const validServices = (Array.isArray(calcList) ? calcList : []).filter((s) => !s.error && Number(s.price) > 0);
      const chosenService =
        validServices.find((s) =>
          `${s.company?.name || ''} ${s.name || ''}`.toLowerCase().includes((pedidoRow.frete_servico || '').toLowerCase())
        ) || validServices[0];

      if (!chosenService) {
        return res.status(400).json({ error: 'Nenhum serviço de frete disponível para o CEP deste pedido.' });
      }

      // 3. Insere etiqueta no carrinho do Melhor Envio
      const cartRes = await fetch(`${baseUrl}/api/v2/me/cart`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
          'User-Agent': 'AEM3D Loja (contato@aem3d.com.br)',
        },
        body: JSON.stringify({
          service: chosenService.id,
          from: {
            name: `${meData.firstname || 'A&M'} ${meData.lastname || '3D'}`.trim(),
            phone: meData.phone?.phone || '19999380929',
            email: meData.email || 'amaroemateu3d@gmail.com',
            document: String(meData.document || '').replace(/\D/g, ''),
            address: meData.address?.address || 'Rua',
            number: String(meData.address?.number || 'SN'),
            district: meData.address?.district || 'Centro',
            city: meData.address?.city?.city || 'Indaiatuba',
            state_abbr: meData.address?.city?.state?.state_abbr || 'SP',
            country_id: 'BR',
            postal_code: cepOrigem,
          },
          to: {
            name: pedidoRow.cliente_nome,
            phone: String(pedidoRow.cliente_whatsapp || '').replace(/\D/g, ''),
            email: pedidoRow.cliente_email || 'cliente@aem3d.com.br',
            document: String(pedidoRow.cliente_cpf || '').replace(/\D/g, ''),
            address: end.rua || 'Rua',
            complement: end.complemento || '',
            number: String(end.numero || 'SN'),
            district: end.bairro || 'Bairro',
            city: String(end.cidade || '').split('/')[0].trim(),
            state_abbr: end.uf || (String(end.cidade || '').split('/')[1] || 'SP').trim(),
            country_id: 'BR',
            postal_code: String(end.cep || '').replace(/\D/g, ''),
          },
          products: itens.map((it) => ({
            name: `${it.titulo}${it.variacaoNome ? ` (${it.variacaoNome})` : ''}`,
            quantity: Math.max(1, Number(it.qty || 1)),
            unitary_value: Math.max(1, Number(it.preco || 20)),
          })),
          volumes: [
            {
              height: sumHeight,
              width: maxWidth,
              length: maxLength,
              weight: totalWeight,
            },
          ],
          options: {
            insurance_value: Math.max(1, Number(pedidoRow.subtotal || 20)),
            receipt: false,
            own_hand: false,
            non_commercial: true,
          },
        }),
      });

      const cartData = await cartRes.json();
      if (!cartRes.ok || !cartData?.id) {
        return res.status(400).json({
          error: cartData?.message || JSON.stringify(cartData?.errors || cartData) || 'Erro ao enviar etiqueta para o Melhor Envio.',
        });
      }

      const meHeaders = {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        'User-Agent': 'AEM3D Loja (contato@aem3d.com.br)',
      };

      // 4. Tenta pagar automaticamente a etiqueta usando o saldo da carteira Melhor Envio
      let paid = false;
      let fallbackReason = null;
      let etiquetaUrl = `${baseUrl}/carrinho`;

      try {
        const checkoutRes = await fetch(`${baseUrl}/api/v2/me/shipment/checkout`, {
          method: 'POST',
          headers: meHeaders,
          body: JSON.stringify({ orders: [cartData.id] }),
        });
        const checkoutData = await checkoutRes.json().catch(() => ({}));

        if (checkoutRes.ok && !checkoutData?.error) {
          paid = true;
          // 5. Gera a etiqueta paga
          await fetch(`${baseUrl}/api/v2/me/shipment/generate`, {
            method: 'POST',
            headers: meHeaders,
            body: JSON.stringify({ orders: [cartData.id] }),
          }).catch(() => {});

          await new Promise((r) => setTimeout(r, 900));

          // 6. Solicita URL pública de impressão (PDF)
          const printRes = await fetch(`${baseUrl}/api/v2/me/shipment/print`, {
            method: 'POST',
            headers: meHeaders,
            body: JSON.stringify({ mode: 'public', orders: [cartData.id] }),
          });
          const printData = await printRes.json().catch(() => ({}));
          etiquetaUrl = printData?.url || `${baseUrl}/meus-envios`;
        } else {
          fallbackReason =
            checkoutData?.message ||
            checkoutData?.error ||
            'Saldo insuficiente na carteira do Melhor Envio para pagamento automático.';
        }
      } catch (payErr) {
        fallbackReason = payErr?.message || 'Não foi possível pagar automaticamente; etiqueta mantida no carrinho.';
      }

      await supabase.rpc('set_loja_pedido_etiqueta', {
        p_pedido_id: pedidoId,
        p_melhor_envio_order_id: String(cartData.id),
        p_etiqueta_url: etiquetaUrl,
      });

      return res.status(200).json({
        success: true,
        paid,
        fallbackReason,
        melhorEnvioOrderId: cartData.id,
        protocol: cartData.protocol,
        etiquetaUrl,
      });
    }

    return res.status(401).json({ error: 'Token de autenticação ausente.' });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
