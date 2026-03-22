import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { productApi } from '../services/api';
import { addToCart } from '../store/slices/cartSlice';

export default function ProductDetail() {
  const { id } = useParams();
  const dispatch = useDispatch();
  const [product, setProduct] = useState(null);
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    productApi.get(id).then(({ data }) => setProduct(data.data.product)).finally(() => setLoading(false));
  }, [id]);

  if (loading) return <p style={{ padding: '2rem' }}>Loading...</p>;
  if (!product) return <p style={{ padding: '2rem' }}>Product not found</p>;

  const handleAdd = () => {
    dispatch(addToCart({
      product_id: product.id,
      quantity: qty,
      product_data: { name: product.name, price: product.price, image: product.images?.[0] },
    }));
  };

  return (
    <div style={styles.page}>
      <img src={product.images?.[0] || 'https://via.placeholder.com/400x400'} alt={product.name} style={styles.img} />
      <div style={styles.info}>
        <p style={styles.cat}>{product.category?.name}</p>
        <h1>{product.name}</h1>
        <div style={styles.rating}>
          {'★'.repeat(Math.round(product.rating_avg || 0))}
          {'☆'.repeat(5 - Math.round(product.rating_avg || 0))}
          <span> {product.rating_count} reviews</span>
        </div>
        <p style={styles.price}>${parseFloat(product.price).toFixed(2)}</p>
        {product.compare_price && <p style={styles.compare}>Was: ${parseFloat(product.compare_price).toFixed(2)}</p>}
        <p>{product.description}</p>
        <p style={{ color: product.stock > 0 ? 'green' : 'red' }}>
          {product.stock > 0 ? `In Stock (${product.stock})` : 'Out of Stock'}
        </p>
        <div style={styles.qtyRow}>
          <label>Qty:</label>
          <select value={qty} onChange={(e) => setQty(Number(e.target.value))}>
            {[...Array(Math.min(product.stock, 10)).keys()].map((i) => (
              <option key={i + 1} value={i + 1}>{i + 1}</option>
            ))}
          </select>
        </div>
        <button onClick={handleAdd} disabled={product.stock === 0} style={styles.btn}>Add to Cart</button>
      </div>
    </div>
  );
}

const styles = {
  page:    { display: 'flex', gap: '2rem', padding: '2rem', maxWidth: 900, margin: '0 auto' },
  img:     { width: 350, height: 350, objectFit: 'cover', borderRadius: 8, border: '1px solid #ddd' },
  info:    { flex: 1, display: 'flex', flexDirection: 'column', gap: '0.75rem' },
  cat:     { color: '#0066c0', fontSize: '0.9rem' },
  price:   { fontSize: '1.8rem', color: '#B12704', fontWeight: 'bold' },
  compare: { color: '#666', textDecoration: 'line-through' },
  rating:  { color: '#f90' },
  qtyRow:  { display: 'flex', gap: '0.5rem', alignItems: 'center' },
  btn:     { background: '#f90', border: 'none', padding: '12px 24px', borderRadius: 4, fontWeight: 'bold', fontSize: '1rem', cursor: 'pointer', width: 'fit-content' },
};
