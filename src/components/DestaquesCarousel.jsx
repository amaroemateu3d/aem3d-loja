import { useRef, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Heart } from 'lucide-react';
import ProductCard from './ProductCard';

export default function DestaquesCarousel({ products = [], onSelectProduct }) {
  const trackRef = useRef(null);
  const [paused, setPaused] = useState(false);

  const items = products;

  useEffect(() => {
    if (items.length <= 1 || paused) return;
    const timer = setInterval(() => {
      const el = trackRef.current;
      if (!el) return;
      const nearEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 16;
      if (nearEnd) {
        el.scrollTo({ left: 0, behavior: 'smooth' });
      } else {
        el.scrollBy({ left: 260, behavior: 'smooth' });
      }
    }, 3400);
    return () => clearInterval(timer);
  }, [items.length, paused]);

  if (items.length === 0) return null;

  const scrollByAmount = (delta) => {
    if (!trackRef.current) return;
    trackRef.current.scrollBy({ left: delta, behavior: 'smooth' });
  };

  return (
    <section
      className="container destaques-section"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
    >
      <div className="section-header-row">
        <div>
          <h2 className="section-title">
            <Heart size={19} color="#ec4899" fill="#ec4899" />
            Favoritos A&amp;M 3D
          </h2>
          <p className="section-subtitle">
            Peças selecionadas com carinho — passando para você se inspirar
          </p>
        </div>
        <div className="carousel-controls">
          <button
            type="button"
            className="carousel-arrow-btn"
            onClick={() => scrollByAmount(-320)}
            aria-label="Anterior"
          >
            <ChevronLeft size={18} />
          </button>
          <button
            type="button"
            className="carousel-arrow-btn"
            onClick={() => scrollByAmount(320)}
            aria-label="Próximo"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      <div className="carousel-track" ref={trackRef}>
        {items.map((prod) => (
          <div key={prod.ft_id} className="carousel-item">
            <ProductCard product={prod} onSelect={onSelectProduct} />
          </div>
        ))}
      </div>
    </section>
  );
}
