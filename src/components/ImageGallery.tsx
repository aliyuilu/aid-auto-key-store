import { useEffect, useState } from 'react';
import type { ProductImage } from '../types/db';
import { FallbackImage } from './FallbackImage';

export function ImageGallery({ images, productName }: { images: ProductImage[]; productName: string }) {
  const ordered = images.length
    ? [...images].sort((a, b) => Number(b.is_primary) - Number(a.is_primary))
    : [{ url: '', alt: productName, is_primary: true }];

  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    setActiveIdx(0);
  }, [productName, images.length]);

  const active = ordered[activeIdx] || ordered[0];

  return (
    <div>
      <div className="gallery-main">
        <FallbackImage
          src={active.url}
          alt={active.alt || productName}
          fallbackLabel={productName}
          loading="eager"
        />
      </div>
      {ordered.length > 1 && (
        <div className="gallery-thumbs" role="tablist" aria-label="Product images">
          {ordered.map((img, idx) => (
            <button
              key={`${img.url}-${idx}`}
              type="button"
              role="tab"
              aria-selected={idx === activeIdx}
              className={`gallery-thumb ${idx === activeIdx ? 'active' : ''}`}
              onClick={() => setActiveIdx(idx)}
              aria-label={`View image ${idx + 1} of ${productName}`}
            >
              <FallbackImage src={img.url} alt={img.alt || `${productName} view ${idx + 1}`} fallbackLabel={productName} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
