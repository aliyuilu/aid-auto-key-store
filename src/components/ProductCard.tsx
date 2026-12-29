import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { formatMoney, getDiscountPercent, getPrimaryImage, getStockLabel, isProductAvailable } from '../lib/utils';
import type { Product } from '../types/db';
import { FallbackImage } from './FallbackImage';

export function ProductCard({ product }: { product: Product }) {
  const { settings, getCategoryName, addToCart } = useStore();
  const currency = settings?.currency_symbol || '₦';
  const primaryImg = getPrimaryImage(product.images, product.name);
  const discountPct = getDiscountPercent(product.price, product.previous_price);
  const available = isProductAvailable(product);
  const stock = getStockLabel(product);

  return (
    <article className="card">
      <Link className="card-media" to={`/product/${encodeURIComponent(product.id)}`}>
        {(product.tag || discountPct !== null) && (
          <div className="badge-stack">
            {product.tag && <span className="badge">{product.tag}</span>}
            {discountPct !== null && <span className="badge badge-discount">-{discountPct}%</span>}
          </div>
        )}
        <FallbackImage src={primaryImg.url} alt={primaryImg.alt || product.name} fallbackLabel={product.name} />
      </Link>

      <div className="card-body">
        <span className="card-cat">{getCategoryName(product.category_id)}</span>
        <h3>
          <Link to={`/product/${encodeURIComponent(product.id)}`}>{product.name}</Link>
        </h3>
        <div className="card-meta">
          <div className="price-group">
            <span className="price">{formatMoney(product.price, currency)}</span>
            {discountPct !== null && product.previous_price !== null && (
              <span className="price-was">{formatMoney(product.previous_price, currency)}</span>
            )}
          </div>
          <span className={`stock-tag ${stock.tone}`}>{stock.text}</span>
        </div>
        <div className="card-actions">
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => addToCart(product.id, 1)}
            disabled={!available}
          >
            {available ? 'Add to Cart' : 'Unavailable'}
          </button>
          <Link className="btn btn-sm btn-outline" to={`/product/${encodeURIComponent(product.id)}`}>
            View Product
          </Link>
        </div>
      </div>
    </article>
  );
}
