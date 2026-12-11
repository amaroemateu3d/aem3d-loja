import { useState } from 'react';
import { formatBRL, calcPixPrice, isProdutoDisponivel } from '../services/catalogo';

export default function ProductCard({ product, onSelect }) {
  const esgotado = !isProdutoDisponivel(product);
  const variacoesAtivas = esgotado
    ? product.variacoes || []
    : (product.variacoes || []).filter((v) => Number(v.estoque || 0) > 0);
  const [selectedVarIdx, setSelectedVarIdx] = useState(0);

  const activeVar = variacoesAtivas[selectedVarIdx] || null;
  const mainPhoto =
    activeVar?.foto ||
    product.fotos?.[0] ||
    '/logo.png';

  const hasPrice = Number(product.preco || 0) > 0;
  const pixPrice = calcPixPrice(product.preco);
  const installment = Number(product.preco || 0) / 12;

  return (
    <article
      className="product-card"
      role="button"
      tabIndex={0}
      style={{
        cursor: 'pointer',
        touchAction: 'manipulation',
        WebkitTapHighlightColor: 'transparent',
        ...(esgotado ? { opacity: 0.85 } : {}),
      }}
      onClick={() => onSelect(product, activeVar)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(product, activeVar);
        }
      }}
    >
      <div className="product-img-wrap">
        <img
          src={mainPhoto}
          alt={product.titulo}
          loading="lazy"
          style={esgotado ? { filter: 'grayscale(35%)', opacity: 0.78 } : undefined}
        />
        {esgotado ? (
          <span
            className="product-badge-pix"
            style={{ background: '#475569', color: '#fff' }}
          >
            ESGOTADO
          </span>
        ) : (
          hasPrice && <span className="product-badge-pix">5% OFF PIX</span>
        )}
      </div>

      {variacoesAtivas.length > 0 && (
        <div
          className="swatch-row"
          onClick={(e) => e.stopPropagation()}
        >
          {variacoesAtivas.slice(0, 6).map((v, idx) =>
            v.foto ? (
              <button
                key={v.id || idx}
                type="button"
                className={`swatch-btn ${idx === selectedVarIdx ? 'active' : ''}`}
                title={v.nome}
                onClick={() => setSelectedVarIdx(idx)}
              >
                <img src={v.foto} alt={v.nome} />
              </button>
            ) : (
              <button
                key={v.id || idx}
                type="button"
                className={`swatch-text-pill ${idx === selectedVarIdx ? 'active' : ''}`}
                title={v.nome}
                onClick={() => setSelectedVarIdx(idx)}
              >
                {v.nome}
              </button>
            )
          )}
          {variacoesAtivas.length > 6 && (
            <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
              +{variacoesAtivas.length - 6}
            </span>
          )}
        </div>
      )}

      <h3 className="product-title">{product.titulo}</h3>

      {esgotado ? (
        <>
          {hasPrice && (
            <div className="product-price-main" style={{ color: 'var(--text-secondary)' }}>
              {formatBRL(product.preco)}
            </div>
          )}
          <div style={{ fontSize: '0.8rem', fontWeight: 800, color: '#DC2626', marginTop: '4px' }}>
            Produto esgotado
          </div>
        </>
      ) : hasPrice ? (
        <>
          <div className="product-price-main">{formatBRL(product.preco)}</div>
          <div className="product-price-pix">
            {formatBRL(pixPrice)} no Pix
          </div>
          <div className="product-price-installments">
            ou 12x de {formatBRL(installment)}
          </div>
        </>
      ) : (
        <div style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-secondary)', marginTop: '2px' }}>
          Consulte o valor
        </div>
      )}
    </article>
  );
}
