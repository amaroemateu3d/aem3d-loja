import { X, ShieldCheck, Truck, FileText, RefreshCw } from 'lucide-react';
import { WHATSAPP_LOJA } from '../supabaseClient';

const PAGES = {
  trocas: {
    title: 'Política de Trocas e Devoluções',
    icon: RefreshCw,
  },
  envios: {
    title: 'Política de Envios e Prazos',
    icon: Truck,
  },
  privacidade: {
    title: 'Política de Privacidade (LGPD)',
    icon: ShieldCheck,
  },
  termos: {
    title: 'Termos de Uso e Atendimento',
    icon: FileText,
  },
};

export default function LegalModal({ pageKey, onClose, config = {} }) {
  if (!pageKey || !PAGES[pageKey]) return null;

  const meta = PAGES[pageKey];
  const Icon = meta.icon;
  const email = config.storeEmail || 'amaroemateu3d@gmail.com';
  const whats = String(config.storeWhatsapp || WHATSAPP_LOJA || '5519999380929').replace(/\D/g, '');
  const responsible = config.storeResponsible || 'Amaro & Mateu 3D';
  const city = config.storeCity || 'São Paulo - SP';

  return (
    <div
      className="drawer-backdrop"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        zIndex: 1200,
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: '#fff',
          borderRadius: '16px',
          maxWidth: '680px',
          width: '100%',
          maxHeight: '88vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 24px 60px rgba(15, 23, 42, 0.25)',
          overflow: 'hidden',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            padding: '18px 22px',
            borderBottom: '1px solid #e2e8f0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: '#f8fafc',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Icon size={20} color="#7c3aed" />
            <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#0f172a' }}>
              {meta.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            style={{
              background: 'transparent',
              border: 'none',
              color: '#64748b',
              cursor: 'pointer',
              padding: '4px',
            }}
          >
            <X size={20} />
          </button>
        </div>

        <div
          style={{
            padding: '22px',
            overflowY: 'auto',
            color: '#334155',
            fontSize: '0.92rem',
            lineHeight: 1.65,
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
          }}
        >
          {pageKey === 'trocas' && (
            <>
              <p>
                A <strong>A&amp;M 3D ({responsible})</strong> respeita integralmente o Código de Defesa do Consumidor (Lei nº 8.078/1990). Todas as compras realizadas em <strong>aem3d.com.br</strong> possuem garantia e direito de arrependimento claros.
              </p>
              <h4 style={{ margin: '4px 0 0', color: '#0f172a' }}>1. Direito de Arrependimento (até 7 dias corridos)</h4>
              <p>
                Você pode solicitar a devolução por arrependimento em até <strong>7 dias corridos</strong> após o recebimento do pedido. O produto deve ser devolvido sem sinais de uso inadequado e em embalagem segura. Após o recebimento e conferência, realizamos o <strong>reembolso integral (100% do valor pago, incluindo o frete)</strong> via Pix ou estorno no cartão pelo Mercado Pago em até 5 dias úteis.
              </p>
              <h4 style={{ margin: '4px 0 0', color: '#0f172a' }}>2. Produto com Defeito ou Avaria no Transporte</h4>
              <p>
                Caso sua peça chegue quebrada, danificada no transporte ou diferente do pedido, entre em contato em até <strong>30 dias</strong> enviando uma foto pelo WhatsApp ou e-mail abaixo. Providenciamos a <strong>reposição imediata sem custo</strong> ou o reembolso total, conforme sua preferência.
              </p>
              <h4 style={{ margin: '4px 0 0', color: '#0f172a' }}>3. Como Solicitar Troca ou Devolução</h4>
              <p>
                Basta informar o número do pedido pelo WhatsApp ou pelo e-mail <strong>{email}</strong>. Emitimos o código de postagem reversa sem custo para você.
              </p>
            </>
          )}

          {pageKey === 'envios' && (
            <>
              <p>
                Enviamos para todo o Brasil através de transportadoras parceiras e Correios (via <strong>Melhor Envio</strong>), com código de rastreamento enviado diretamente para o seu WhatsApp e e-mail.
              </p>
              <h4 style={{ margin: '4px 0 0', color: '#0f172a' }}>1. Prazo de Postagem</h4>
              <p>
                Todos os itens exibidos como disponíveis na loja possuem estoque físico pronto. Após a confirmação do pagamento pelo Mercado Pago, a postagem é feita em <strong>1 a 2 dias úteis</strong>.
              </p>
              <h4 style={{ margin: '4px 0 0', color: '#0f172a' }}>2. Cálculo de Frete e Prazos</h4>
              <p>
                O valor exato e o prazo estimado de entrega são calculados automaticamente no carrinho ao informar seu CEP, antes de finalizar o pedido.
              </p>
              <h4 style={{ margin: '4px 0 0', color: '#0f172a' }}>3. Embalagem Reforçada</h4>
              <p>
                Peças em impressão 3D são conferidas individualmente e embaladas com proteção adequada para chegar intactas até você.
              </p>
            </>
          )}

          {pageKey === 'privacidade' && (
            <>
              <p>
                Esta Política de Privacidade segue a Lei Geral de Proteção de Dados (<strong>LGPD — Lei nº 13.709/2018</strong>) e explica como a <strong>A&amp;M 3D ({responsible})</strong> protege seus dados em <strong>aem3d.com.br</strong>.
              </p>
              <h4 style={{ margin: '4px 0 0', color: '#0f172a' }}>1. Quais dados coletamos</h4>
              <p>
                Coletamos apenas os dados estritamente necessários para processar e entregar seu pedido: nome completo, CPF (obrigatório para emissão da etiqueta de envio junto às transportadoras), endereço de entrega, e-mail e WhatsApp para envio do rastreamento.
              </p>
              <h4 style={{ margin: '4px 0 0', color: '#0f172a' }}>2. Pagamentos Seguros</h4>
              <p>
                Nenhum dado de cartão de crédito fica armazenado em nosso site. Todo o processamento de pagamentos (Pix e Cartão) é realizado diretamente no ambiente criptografado do <strong>Mercado Pago</strong>.
              </p>
              <h4 style={{ margin: '4px 0 0', color: '#0f172a' }}>3. Cookies e Métricas</h4>
              <p>
                Utilizamos cookies técnicos para manter seu carrinho salvo e ferramentas de análise (como Google Analytics e Meta Pixel, quando ativos) para melhorar a navegação e ofertar produtos relevantes. Você pode solicitar exclusão ou revisão dos seus dados a qualquer momento pelo e-mail <strong>{email}</strong>.
              </p>
            </>
          )}

          {pageKey === 'termos' && (
            <>
              <p>
                Ao navegar e comprar em <strong>aem3d.com.br</strong>, você concorda com os presentes Termos de Uso da loja oficial <strong>A&amp;M 3D ({responsible})</strong>, sediada em <strong>{city}</strong>.
              </p>
              <h4 style={{ margin: '4px 0 0', color: '#0f172a' }}>1. Produtos em Impressão 3D</h4>
              <p>
                Nossas peças são produzidas por manufatura aditiva (impressão 3D) com filamentos de alta qualidade. Pequenas linhas características do processo de impressão 3D e leves variações de tonalidade conforme a tela do dispositivo são normais e atestam a produção artesanal tecnológica.
              </p>
              <h4 style={{ margin: '4px 0 0', color: '#0f172a' }}>2. Preços e Formas de Pagamento</h4>
              <p>
                Os preços exibidos são em Reais (BRL) e podem ser pagos via Pix (com 5% de desconto automático no checkout) ou cartão de crédito via Mercado Pago. O preço válido é sempre o exibido no momento da conclusão do pedido.
              </p>
              <h4 style={{ margin: '4px 0 0', color: '#0f172a' }}>3. Canais Oficiais de Atendimento</h4>
              <p>
                Atendimento de segunda a sexta-feira em horário comercial pelo WhatsApp, Instagram <strong>@aem3d_</strong> ou e-mail <strong>{email}</strong>.
              </p>
            </>
          )}

          <div
            style={{
              marginTop: '8px',
              padding: '14px 16px',
              borderRadius: '10px',
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              fontSize: '0.84rem',
            }}
          >
            <strong>Atendimento A&amp;M 3D ({responsible})</strong>
            <div>📍 {city} • 📸 Instagram: @aem3d_</div>
            <div>✉️ E-mail: {email}</div>
            <div style={{ marginTop: '8px' }}>
              <a
                href={`https://wa.me/${whats}?text=${encodeURIComponent('Olá A&M 3D! Preciso de ajuda com uma dúvida no site aem3d.com.br.')}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'inline-block',
                  padding: '6px 12px',
                  borderRadius: '8px',
                  background: '#10b981',
                  color: '#fff',
                  fontWeight: 700,
                  textDecoration: 'none',
                  fontSize: '0.82rem',
                }}
              >
                Falar no WhatsApp
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
