import React from 'react';
import { Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { addToCart } from '../store/slices/cartSlice';

export default function ProductCard({ product }) {
  const dispatch = useDispatch();

  const handleAddToCart = (e) => {
    e.preventDefault();
    dispatch(addToCart({
      product_id: product.id,
      quantity: 1,
      product_data: { name: product.name, price: product.price, image: product.images?.[0] },
    }));
  };

  return (
    <Link to={`/products/${product.id}`} style={styles.card}>
      <img
        src={product.images?.[0] || 'https://via.placeholder.com/200x200'}
        alt={product.name}
        style={styles.img}
      />
      <div style={styles.info}>
        <p style={styles.name}>{product.name}</p>
        <p style={styles.category}>{product.category?.name}</p>
        <p style={styles.price}>${parseFloat(product.price).toFixed(2)}</p>
        <div style={styles.rating}>
          {'★'.repeat(Math.round(product.rating_avg || 0))}
          {'☆'.repeat(5 - Math.round(product.rating_avg || 0))}
          <span> ({product.rating_count})</span>
        </div>
        <button onClick={handleAddToCart} style={styles.btn}>Add to Cart</button>
      </div>
    </Link>
  );
}

const styles = {
  card:     { display: 'flex', flexDirection: 'column', background: '#fff', border: '1px solid #ddd', borderRadius: 8, overflow: 'hidden', transition: 'box-shadow 0.2s', cursor: 'pointer', textDecoration: 'none', color: '#333' },
  img:      { width: '100%', height: 200, objectFit: 'cover' },
  info:     { padding: '0.75rem', display: 'flex', flexDirection: 'column', gap: 4, flex: 1 },
  name:     { fontWeight: 600, fontSize: '0.95rem' },
  category: { color: '#666', fontSize: '0.8rem' },
  price:    { color: '#B12704', fontWeight: 'bold', fontSize: '1.1rem' },
  rating:   { color: '#f90', fontSize: '0.9rem' },
  btn:      { marginTop: 'auto', background: '#f90', border: 'none', padding: '8px', borderRadius: 4, fontWeight: 'bold', cursor: 'pointer' },
};
