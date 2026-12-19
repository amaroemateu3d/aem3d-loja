import { ArrowRight, Grid2x2, Sparkles } from 'lucide-react';
import { isProdutoDisponivel } from '../services/catalogo';

const CATEGORY_VISUALS = {
  presentes: {
    image: '/categorias/presentes.jpg',
    subtitle: 'Ideias criativas para surpreender',
    badge: 'Presenteável',
    gradient: 'linear-gradient(135deg, #f472b6 0%, #a855f7 100%)',
  },
  religiosos: {
    image: '/categorias/religiosos.jpg',
    subtitle: 'Fé, paz e luz para o seu lar',
    badge: 'Fé & Paz',
    gradient: 'linear-gradient(135deg, #38bdf8 0%, #6366f1 100%)',
  },
  articulados: {
    image: '/categorias/articulados.jpg',
    subtitle: 'Peças flexíveis que se movem',
    badge: 'Interativos',
    gradient: 'linear-gradient(135deg, #10b981 0%, #0ea5e9 100%)',
  },
  chaveiros: {
    image: '/categorias/chaveiros.jpg',
    subtitle: 'Estilo e charme no dia a dia',
    badge: 'Colecionáveis',
    gradient: 'linear-gradient(135deg, #8b5cf6 0%, #ec4899 100%)',
  },
  decoracao: {
    image: '/categorias/decoracao.jpg',
    subtitle: 'Design 3D para casa e escritório',
    badge: 'Casa & Mesa',
    gradient: 'linear-gradient(135deg, #f59e0b 0%, #10b981 100%)',
  },
};

function normalizeSlug(str = '') {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '')
    .trim();
}

export function getCategoryVisual(cat, productsInCat = []) {
  const keySlug = normalizeSlug(cat?.slug);
  const keyName = normalizeSlug(cat?.nome);
  const preset = CATEGORY_VISUALS[keySlug] || CATEGORY_VISUALS[keyName];

  if (preset) {
    return preset;
  }

  // Fallback automático inteligente para qualquer categoria nova criada no futuro
  const samplePhoto = productsInCat
    .map((p) => (Array.isArray(p.fotos) && p.fotos[0]) || p.variacoes?.[0]?.foto || '')
    .find(Boolean);

  return {
    image: samplePhoto || '',
    subtitle: 'Peças exclusivas em impressão 3D',
    badge: 'Coleção A&M 3D',
    gradient: 'linear-gradient(135deg, #34d399 0%, #38bdf8 50%, #8b5cf6 100%)',
  };
}

export default function CategoryShowcase({
  categorias = [],
  products = [],
  onSelectCategoria,
  onViewAllProducts,
}) {
  if (!categorias.length) return null;

  const totalProducts = products.length;
  const isFiveLayout = categorias.length === 5;

  return (
    <section className="container category-showcase-section" aria-label="Categorias da Loja">
      <div className="category-showcase-header">
        <div>
          <span className="category-showcase-eyebrow">
            <Sparkles size={14} />
            Navegue por estilo
          </span>
          <h2 className="category-showcase-title">Explore por Categoria</h2>
          <p className="category-showcase-subtitle">
            Escolha o que você procura e descubra nossas peças exclusivas em impressão 3D
          </p>
        </div>
      </div>

      <div className={`category-art-grid ${isFiveLayout ? 'layout-five' : ''}`}>
        {categorias.map((cat, idx) => {
          const prodsInCat = products.filter(
            (p) => Array.isArray(p.categorias) && p.categorias.includes(cat.id)
          );
          const availCount = prodsInCat.filter(isProdutoDisponivel).length;
          const displayCount = availCount > 0 ? availCount : prodsInCat.length;
          const visual = getCategoryVisual(cat, prodsInCat);

          return (
            <button
              key={cat.id}
              type="button"
              className={`category-art-card ${isFiveLayout && idx >= 3 ? 'wide-card' : ''}`}
              onClick={() => onSelectCategoria(cat.id)}
              aria-label={`Ver categoria ${cat.nome}`}
            >
              <div
                className="category-art-media"
                style={{ background: visual.gradient }}
              >
                {visual.image && (
                  <img
                    src={visual.image}
                    alt={cat.nome}
                    className="category-art-img"
                    loading="lazy"
                  />
                )}
                <div className="category-art-scrim" />
              </div>

              <div className="category-art-top-badge">
                {displayCount > 0
                  ? `${displayCount} ${displayCount === 1 ? 'peça' : 'peças'}`
                  : visual.badge}
              </div>

              <div className="category-art-content">
                <div className="category-art-text">
                  <h3 className="category-art-name">{cat.nome}</h3>
                  <p className="category-art-sub">{visual.subtitle}</p>
                </div>
                <span className="category-art-cta">
                  Explorar
                  <ArrowRight size={15} />
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {totalProducts > 0 && (
        <div className="category-showcase-footer">
          <button
            type="button"
            className="view-all-catalog-btn"
            onClick={onViewAllProducts}
          >
            <Grid2x2 size={17} />
            <span>Ver catálogo completo ({totalProducts} produtos)</span>
            <ArrowRight size={16} />
          </button>
        </div>
      )}
    </section>
  );
}
