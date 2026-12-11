import { useState, useEffect, useMemo } from 'react';
import Header from './components/Header';
import HeroBanner from './components/HeroBanner';
import DestaquesCarousel from './components/DestaquesCarousel';
import ProductCard from './components/ProductCard';
import ProductModal from './components/ProductModal';
import CartDrawer from './components/CartDrawer';
import {
  fetchLojaCatalogo,
  fetchLojaCategorias,
  isProdutoDisponivel,
} from './services/catalogo';
import { WHATSAPP_LOJA } from './supabaseClient';

export default function App() {
  const [products, setProducts] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedCategoria, setSelectedCategoria] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('destaque');

  const [modalState, setModalState] = useState({ product: null, variation: null });
  const [cartOpen, setCartOpen] = useState(false);
  const [orderReturn, setOrderReturn] = useState(null); // { numeroPedido, status: 'sucesso' | 'pendente' | 'falha' }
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

  // Captura retorno do Mercado Pago (?pedido=123&status=sucesso|pendente|falha)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const statusParam = (params.get('status') || '').toLowerCase();
    const pedidoParam = params.get('pedido') || '';
    if (['sucesso', 'pendente', 'falha'].includes(statusParam)) {
      setOrderReturn({ numeroPedido: pedidoParam, status: statusParam });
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
    if (flagged.length > 0) return flagged.slice(0, 10);
    if (avail.length > 0) return avail.slice(0, 10);
    return products.slice(0, 10);
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedCategoria !== 'all') {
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

  const handleAddToCart = (newItem) => {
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
        selectedCategoria={selectedCategoria}
        onSelectCategoria={setSelectedCategoria}
      />

      <main>
        {selectedCategoria === 'all' && !searchTerm.trim() && (
          <HeroBanner />
        )}

        {loading ? (
          <div className="container" style={{ padding: '72px 20px', textAlign: 'center', color: 'var(--text-secondary)' }}>
            Carregando catálogo A&amp;M 3D...
          </div>
        ) : error ? (
          <div className="container" style={{ padding: '72px 20px', textAlign: 'center', color: '#dc2626' }}>
            {error}
          </div>
        ) : (
          <>
            {selectedCategoria === 'all' && !searchTerm.trim() && (
              <DestaquesCarousel
                products={destaques}
                onSelectProduct={(product, variation) =>
                  setModalState({ product, variation })
                }
              />
            )}

            <section className="container">
              <div className="catalog-toolbar">
                <div className="catalog-count">
                  <strong>{filteredProducts.length}</strong>{' '}
                  {filteredProducts.length === 1 ? 'produto disponível' : 'produtos disponíveis'}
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
                      onSelect={(product, variation) =>
                        setModalState({ product, variation })
                      }
                    />
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>

      <footer className="site-footer">
        <div className="container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <strong className="brand-font">A&amp;M 3D</strong> — Impressão 3D, Presentes &amp; Decoração
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
              aem3d.com.br • Pagamento seguro via Mercado Pago • Envios via Melhor Envio
            </div>
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            © {new Date().getFullYear()} A&amp;M 3D. Todos os direitos reservados.
          </div>
        </div>
      </footer>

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
