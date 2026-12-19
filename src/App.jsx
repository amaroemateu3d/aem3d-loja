import { useState, useEffect, useMemo } from 'react';
import { ArrowLeft } from 'lucide-react';
import Header from './components/Header';
import HeroBanner from './components/HeroBanner';
import DestaquesCarousel from './components/DestaquesCarousel';
import CategoryShowcase, { getCategoryVisual } from './components/CategoryShowcase';
import ProductCard from './components/ProductCard';
import ProductModal from './components/ProductModal';
import CartDrawer from './components/CartDrawer';
import LegalModal from './components/LegalModal';
import {
  fetchLojaCatalogo,
  fetchLojaCategorias,
  isProdutoDisponivel,
} from './services/catalogo';
import {
  initMarketingTracking,
  trackViewContent,
  trackAddToCart,
  trackPurchase,
} from './services/tracking';
import { WHATSAPP_LOJA } from './supabaseClient';

export default function App() {
  const [products, setProducts] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedCategoria, setSelectedCategoria] = useState('home');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('destaque');

  const [modalState, setModalState] = useState({ product: null, variation: null });
  const [cartOpen, setCartOpen] = useState(false);
  const [orderReturn, setOrderReturn] = useState(null); // { numeroPedido, status: 'sucesso' | 'pendente' | 'falha' }
  const [legalPage, setLegalPage] = useState(null); // 'trocas' | 'envios' | 'privacidade' | 'termos'
  const [marketingCfg, setMarketingCfg] = useState({});
  const [cart, setCart] = useState(() => {
    try {
      const saved = localStorage.getItem('aem3d_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('aem3d_cart', JSON.stringify(cart));
    } catch {
      // ignora erro de quota
    }
  }, [cart]);

  // Inicializa Meta Pixel + Google Tag (dinamicamente via Supabase) e captura páginas legais por URL
  useEffect(() => {
    if (typeof window === 'undefined') return;
    initMarketingTracking().then((cfg) => {
      if (cfg) setMarketingCfg(cfg);
    });

    const pathname = window.location.pathname.toLowerCase();
    const params = new URLSearchParams(window.location.search);
    const paginaParam = (params.get('pagina') || '').toLowerCase();
    if (pathname.includes('troca') || pathname.includes('devoluc') || paginaParam === 'trocas') {
      setLegalPage('trocas');
    } else if (pathname.includes('envio') || pathname.includes('frete') || paginaParam === 'envios') {
      setLegalPage('envios');
    } else if (pathname.includes('privacidade') || paginaParam === 'privacidade') {
      setLegalPage('privacidade');
    } else if (pathname.includes('termo') || paginaParam === 'termos') {
      setLegalPage('termos');
    }

    const statusParam = (params.get('status') || '').toLowerCase();
    const pedidoParam = params.get('pedido') || '';
    if (['sucesso', 'pendente', 'falha'].includes(statusParam)) {
      setOrderReturn({ numeroPedido: pedidoParam, status: statusParam });
      if (statusParam === 'sucesso') {
        trackPurchase({ orderNumber: pedidoParam });
      }
      if (statusParam === 'sucesso' || statusParam === 'pendente') {
        setCart([]);
      }
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [cats, prods] = await Promise.all([
          fetchLojaCategorias(),
          fetchLojaCatalogo(),
        ]);
        if (!active) return;
        setCategorias(cats);
        // Exibe todos os produtos cadastrados no site (disponíveis primeiro; sem estoque aparecem como "Esgotado")
        setProducts(prods);

        // Deep-link por categoria (?categoria=presentes ou ?categoria=todos) e por produto (?produto=FT-16&variacao=Preto)
        if (typeof window !== 'undefined') {
          const params = new URLSearchParams(window.location.search);
          const catParam = (params.get('categoria') || params.get('cat') || '').trim().toLowerCase();
          if (catParam === 'todos' || catParam === 'all') {
            setSelectedCategoria('all');
          } else if (catParam) {
            const matchedCat = cats.find(
              (c) =>
                String(c.slug || '').toLowerCase() === catParam ||
                String(c.id || '').toLowerCase() === catParam ||
                String(c.nome || '').toLowerCase() === catParam
            );
            if (matchedCat) {
              setSelectedCategoria(matchedCat.id);
            }
          }

          const prodParam = (params.get('produto') || params.get('p') || '').trim();
          const varParam = (params.get('variacao') || '').trim();
          if (prodParam) {
            const matchedProd = prods.find(
              (p) => String(p.ft_id || '').toLowerCase() === prodParam.toLowerCase()
            );
            if (matchedProd) {
              let matchedVar = null;
              if (varParam && Array.isArray(matchedProd.variacoes)) {
                matchedVar =
                  matchedProd.variacoes.find(
                    (v) => String(v.nome || '').toLowerCase() === varParam.toLowerCase()
                  ) || null;
              }
              setModalState({ product: matchedProd, variation: matchedVar });
              trackViewContent(matchedProd, matchedVar);
            }
          }
        }
      } catch (err) {
        if (!active) return;
        setError(err.message || 'Erro ao carregar o catálogo.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const destaques = useMemo(() => {
    const avail = products.filter(isProdutoDisponivel);
    const flagged = avail.filter((p) => p.destaque);
    if (flagged.length > 0) return flagged;
    if (avail.length > 0) return avail.slice(0, 12);
    return products.slice(0, 12);
  }, [products]);

  const handleSelectCategoria = (catId) => {
    setSelectedCategoria(catId);
    if (catId !== 'home') {
      setSearchTerm('');
    }
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (catId === 'home') {
        url.searchParams.delete('categoria');
      } else if (catId === 'all') {
        url.searchParams.set('categoria', 'todos');
      } else {
        const matched = categorias.find((c) => c.id === catId);
        url.searchParams.set('categoria', matched?.slug || catId);
      }
      window.history.replaceState({}, '', url.toString());
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const activeCategoryObj = useMemo(
    () => categorias.find((c) => c.id === selectedCategoria) || null,
    [categorias, selectedCategoria]
  );

  const isHomeView = selectedCategoria === 'home' && !searchTerm.trim();

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedCategoria !== 'all' && selectedCategoria !== 'home') {
        if (!Array.isArray(p.categorias) || !p.categorias.includes(selectedCategoria)) {
          return false;
        }
      }
      if (q) {
        const matchTitle = (p.titulo || '').toLowerCase().includes(q);
        const matchDesc = (p.descricao || '').toLowerCase().includes(q);
        const matchVar = (p.variacoes || []).some((v) =>
          (v.nome || '').toLowerCase().includes(q)
        );
        if (!matchTitle && !matchDesc && !matchVar) return false;
      }
      return true;
    });

    const sorted = [...list].sort((a, b) => {
      // Produtos disponíveis sempre vêm antes dos esgotados
      const availDiff = (isProdutoDisponivel(b) ? 1 : 0) - (isProdutoDisponivel(a) ? 1 : 0);
      if (availDiff !== 0) return availDiff;
      if (sortBy === 'menor_preco') return (a.preco || 999999) - (b.preco || 999999);
      if (sortBy === 'maior_preco') return (b.preco || 0) - (a.preco || 0);
      if (sortBy === 'az') return (a.titulo || '').localeCompare(b.titulo || '');
      return 0;
    });
    return sorted;
  }, [products, selectedCategoria, searchTerm, sortBy]);

  // Atualiza URL, título e dados estruturados JSON-LD (Google Shopping) quando abre/fecha produto
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const prevScript = document.getElementById('aem3d-product-jsonld');
    if (prevScript) prevScript.remove();

    const prod = modalState.product;
    const variation = modalState.variation;
    if (prod) {
      document.title = `${prod.titulo} | A&M 3D`;
      const url = new URL(window.location.href);
      url.searchParams.set('produto', prod.ft_id);
      if (variation?.nome) url.searchParams.set('variacao', variation.nome);
      else url.searchParams.delete('variacao');
      window.history.replaceState({}, '', url.toString());

      const price = Number(variation?.preco || prod.preco || 0);
      const image = variation?.foto || (Array.isArray(prod.fotos) && prod.fotos[0]) || 'https://aem3d.com.br/logo.png';
      const avail = isProdutoDisponivel(prod) ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock';
      const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'Product',
        sku: prod.ft_id,
        name: variation?.nome ? `${prod.titulo} - ${variation.nome}` : prod.titulo,
        image: [image],
        description: prod.descricao || `${prod.titulo} — Impressão 3D A&M 3D.`,
        brand: { '@type': 'Brand', name: 'A&M 3D' },
        offers: {
          '@type': 'Offer',
          url: url.toString(),
          priceCurrency: 'BRL',
          price: price.toFixed(2),
          availability: avail,
          itemCondition: 'https://schema.org/NewCondition',
        },
      };
      const script = document.createElement('script');
      script.id = 'aem3d-product-jsonld';
      script.type = 'application/ld+json';
      script.textContent = JSON.stringify(jsonLd);
      document.head.appendChild(script);
    } else {
      document.title = 'A&M 3D — Loja Oficial | Impressão 3D, Presentes e Decoração';
      const url = new URL(window.location.href);
      if (url.searchParams.has('produto') || url.searchParams.has('variacao')) {
        url.searchParams.delete('produto');
        url.searchParams.delete('variacao');
        window.history.replaceState({}, '', url.toString());
      }
    }
  }, [modalState.product, modalState.variation]);

  const handleOpenProduct = (product, variation = null) => {
    setModalState({ product, variation });
    trackViewContent(product, variation);
  };

  const handleAddToCart = (newItem) => {
    trackAddToCart(newItem);
    setCart((prev) => {
      const idx = prev.findIndex(
        (i) => i.ft_id === newItem.ft_id && i.variacaoId === newItem.variacaoId
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = {
          ...next[idx],
          qty: Math.min(newItem.maxStock, next[idx].qty + newItem.qty),
        };
        return next;
      }
      return [...prev, newItem];
    });
    setCartOpen(true);
  };

  const handleUpdateQty = (ftId, varId, nextQty) => {
    if (nextQty <= 0) {
      handleRemoveItem(ftId, varId);
      return;
    }
    setCart((prev) =>
      prev.map((i) =>
        i.ft_id === ftId && i.variacaoId === varId
          ? { ...i, qty: Math.min(i.maxStock || 99, nextQty) }
          : i
      )
    );
  };

  const handleRemoveItem = (ftId, varId) => {
    setCart((prev) =>
      prev.filter((i) => !(i.ft_id === ftId && i.variacaoId === varId))
    );
  };

  const cartCount = cart.reduce((acc, i) => acc + i.qty, 0);

  return (
    <div>
      <Header
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
        categorias={categorias}
        products={products}
        selectedCategoria={selectedCategoria}
        onSelectCategoria={handleSelectCategoria}
      />

      <main>
        {isHomeView && <HeroBanner />}

        {loading ? (
          <div className="container" style={{ padding: '72px 20px', textAlign: 'center', color: 'var(--text-secondary)' }}>
            Carregando catálogo A&amp;M 3D...
          </div>
        ) : error ? (
          <div className="container" style={{ padding: '72px 20px', textAlign: 'center', color: '#dc2626' }}>
            {error}
          </div>
        ) : isHomeView ? (
          <>
            <DestaquesCarousel
              products={destaques}
              onSelectProduct={handleOpenProduct}
            />

            <CategoryShowcase
              categorias={categorias}
              products={products}
              onSelectCategoria={handleSelectCategoria}
              onViewAllProducts={() => handleSelectCategoria('all')}
            />
          </>
        ) : (
          <section className="container category-view-section">
            {/* Banner / Cabeçalho da Categoria ou Busca */}
            <div className="category-view-header">
              <div className="category-view-left">
                <button
                  type="button"
                  className="back-home-btn"
                  onClick={() => {
                    setSearchTerm('');
                    handleSelectCategoria('home');
                  }}
                >
                  <ArrowLeft size={16} />
                  <span>Voltar às Categorias</span>
                </button>

                <div className="category-view-title-row">
                  {activeCategoryObj && (() => {
                    const vis = getCategoryVisual(activeCategoryObj, filteredProducts);
                    return vis.image ? (
                      <img
                        src={vis.image}
                        alt={activeCategoryObj.nome}
                        className="category-view-thumb"
                      />
                    ) : null;
                  })()}
                  <div>
                    <h1 className="category-view-title">
                      {searchTerm.trim()
                        ? `Resultados para "${searchTerm.trim()}"`
                        : activeCategoryObj
                        ? activeCategoryObj.nome
                        : 'Todos os Produtos'}
                    </h1>
                    <p className="category-view-sub">
                      {activeCategoryObj
                        ? getCategoryVisual(activeCategoryObj, filteredProducts).subtitle
                        : 'Explore todo o catálogo oficial A&M 3D em impressão 3D'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="catalog-toolbar">
              <div className="catalog-count">
                <strong>{filteredProducts.length}</strong>{' '}
                {filteredProducts.length === 1 ? 'produto encontrado' : 'produtos encontrados'}
              </div>

              <select
                className="sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Ordenar produtos"
              >
                <option value="destaque">Ordenar: Destaques</option>
                <option value="menor_preco">Menor preço</option>
                <option value="maior_preco">Maior preço</option>
                <option value="az">A – Z</option>
              </select>
            </div>

            {filteredProducts.length === 0 ? (
              <div style={{ padding: '64px 20px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                Nenhum produto encontrado com os filtros selecionados.
              </div>
            ) : (
              <div className="products-grid">
                {filteredProducts.map((prod) => (
                  <ProductCard
                    key={prod.ft_id}
                    product={prod}
                    onSelect={handleOpenProduct}
                  />
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      <footer className="site-footer">
        <div className="container" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '18px' }}>
            <div>
              <strong className="brand-font">A&amp;M 3D</strong> — Impressão 3D, Presentes &amp; Decoração
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                Responsável: {marketingCfg.storeResponsible || 'Amaro & Mateu 3D'} • {marketingCfg.storeCity || 'Interior de SP'}
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                ✉️ {marketingCfg.storeEmail || 'amaroemateu3d@gmail.com'} • 📸 Instagram:{' '}
                <a
                  href="https://instagram.com/aem3d_"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: 'inherit', fontWeight: 700 }}
                >
                  @aem3d_
                </a>{' '}
                •{' '}
                <a
                  href={`https://wa.me/${String(marketingCfg.storeWhatsapp || WHATSAPP_LOJA).replace(/\D/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: '#059669', fontWeight: 700 }}
                >
                  WhatsApp Atendimento
                </a>
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center', fontSize: '0.82rem' }}>
              {[
                { key: 'trocas', label: 'Trocas e Devoluções (7 dias)' },
                { key: 'envios', label: 'Envios e Prazos' },
                { key: 'privacidade', label: 'Política de Privacidade' },
                { key: 'termos', label: 'Termos de Uso' },
              ].map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setLegalPage(item.key)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    padding: 0,
                    color: 'var(--text-secondary)',
                    textDecoration: 'underline',
                    cursor: 'pointer',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '8px',
              paddingTop: '12px',
              borderTop: '1px solid var(--border-color)',
              fontSize: '0.78rem',
              color: 'var(--text-muted)',
            }}
          >
            <span>aem3d.com.br • Pagamento seguro via Mercado Pago • Envios via Melhor Envio</span>
            <span>© {new Date().getFullYear()} A&amp;M 3D. Todos os direitos reservados.</span>
          </div>
        </div>
      </footer>

      <LegalModal
        pageKey={legalPage}
        onClose={() => setLegalPage(null)}
        config={marketingCfg}
      />

      <ProductModal
        product={modalState.product}
        initialVariation={modalState.variation}
        onClose={() => setModalState({ product: null, variation: null })}
        onAddToCart={handleAddToCart}
      />

      <CartDrawer
        isOpen={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cart}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onClearCart={() => setCart([])}
      />

      {orderReturn && (
        <div
          className="drawer-backdrop"
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', zIndex: 1100 }}
          onClick={() => setOrderReturn(null)}
        >
          <div
            style={{
              background: '#fff',
              borderRadius: '16px',
              maxWidth: '460px',
              width: '100%',
              padding: '28px 24px',
              textAlign: 'center',
              boxShadow: '0 20px 50px rgba(15, 23, 42, 0.25)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ fontSize: '3rem', marginBottom: '8px' }}>
              {orderReturn.status === 'sucesso' ? '✅' : orderReturn.status === 'pendente' ? '⏳' : '⚠️'}
            </div>
            <h2 style={{ fontSize: '1.35rem', fontWeight: 800, marginBottom: '8px' }}>
              {orderReturn.status === 'sucesso' && `Pagamento aprovado! Pedido #${orderReturn.numeroPedido || ''}`}
              {orderReturn.status === 'pendente' && `Pedido #${orderReturn.numeroPedido || ''} aguardando pagamento`}
              {orderReturn.status === 'falha' && `Pagamento não concluído (#${orderReturn.numeroPedido || ''})`}
            </h2>
            <p style={{ fontSize: '0.92rem', color: 'var(--text-secondary)', lineHeight: 1.55, marginBottom: '20px' }}>
              {orderReturn.status === 'sucesso' &&
                'Recebemos a confirmação do seu pagamento! Já estamos preparando o envio das suas peças e enviaremos o código de rastreio pelo WhatsApp.'}
              {orderReturn.status === 'pendente' &&
                'Seu pedido foi registrado! Assim que o pagamento (Pix/boleto) for confirmado pelo Mercado Pago, iniciaremos o envio.'}
              {orderReturn.status === 'falha' &&
                'O pagamento foi recusado ou cancelado no Mercado Pago. Você pode tentar novamente ou falar conosco pelo WhatsApp.'}
            </p>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
              <a
                href={`https://wa.me/${WHATSAPP_LOJA}?text=${encodeURIComponent(
                  `Olá A&M 3D! Acabei de fazer o pedido #${orderReturn.numeroPedido || ''} no site (status: ${orderReturn.status}).`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  padding: '10px 18px',
                  borderRadius: '10px',
                  background: '#10b981',
                  color: '#fff',
                  fontWeight: 700,
                  fontSize: '0.88rem',
                  textDecoration: 'none',
                }}
              >
                Falar no WhatsApp
              </a>
              <button
                type="button"
                className="btn-primary-brand"
                onClick={() => setOrderReturn(null)}
              >
                Voltar para a loja
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
