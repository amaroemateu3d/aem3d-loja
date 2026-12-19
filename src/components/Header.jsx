import { Search, ShoppingBag, Home, Grid2x2 } from 'lucide-react';
import { MODO_VITRINE } from '../supabaseClient';
import { getCategoryVisual } from './CategoryShowcase';

export default function Header({
  searchTerm,
  onSearchChange,
  cartCount,
  onOpenCart,
  categorias = [],
  products = [],
  selectedCategoria,
  onSelectCategoria,
}) {
  return (
    <>
      <div className="top-banner">
        {MODO_VITRINE
          ? '🚧 Site em fase de lançamento • Catálogo aberto para consulta — compras online em breve!'
          : '✨ 5% OFF no Pix em toda a loja • Peças exclusivas em Impressão 3D • Enviamos para todo o Brasil 🇧🇷'}
      </div>

      <header className="site-header">
        <div className="container header-bar-single">
          {/* Navegação Visual de Categorias (mini-cards com arte no topo fixo) */}
          <nav className="header-category-nav header-art-nav" aria-label="Categorias da loja">
            <button
              type="button"
              className={`header-art-btn header-art-utility ${selectedCategoria === 'home' ? 'active' : ''}`}
              onClick={() => onSelectCategoria('home')}
              title="Voltar para a página inicial"
            >
              <Home size={15} />
              <span>Início</span>
            </button>

            {categorias.map((cat) => {
              const prodsInCat = products.filter(
                (p) => Array.isArray(p.categorias) && p.categorias.includes(cat.id)
              );
              const visual = getCategoryVisual(cat, prodsInCat);
              const isActive = selectedCategoria === cat.id;

              return (
                <button
                  key={cat.id}
                  type="button"
                  className={`header-art-btn header-art-cat ${isActive ? 'active' : ''}`}
                  onClick={() => onSelectCategoria(cat.id)}
                  title={`Ver categoria ${cat.nome}`}
                  style={{ background: visual.gradient }}
                >
                  {visual.image && (
                    <img
                      src={visual.image}
                      alt=""
                      aria-hidden="true"
                      className="header-art-bg"
                    />
                  )}
                  <span className="header-art-scrim" />
                  <span className="header-art-label">{cat.nome}</span>
                </button>
              );
            })}

            <button
              type="button"
              className={`header-art-btn header-art-utility ${selectedCategoria === 'all' ? 'active' : ''}`}
              onClick={() => onSelectCategoria('all')}
              title="Ver todos os produtos da loja"
            >
              <Grid2x2 size={15} />
              <span>Todos</span>
            </button>
          </nav>

          {/* Busca + Carrinho na mesma linha */}
          <div className="header-right-tools">
            <div className="header-search">
              <Search size={16} className="header-search-icon" />
              <input
                type="text"
                placeholder="Buscar produtos (ex: chaveiro, batom...)"
                value={searchTerm}
                onChange={(e) => onSearchChange(e.target.value)}
              />
            </div>

            <button type="button" className="cart-btn" onClick={onOpenCart}>
              <ShoppingBag size={17} />
              <span>Carrinho</span>
              {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
            </button>
          </div>
        </div>
      </header>
    </>
  );
}
