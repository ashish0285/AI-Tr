import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { fetchCart, removeFromCart, clearCart } from '../store/slices/cartSlice';

export default function Cart() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { items, total, loading } = useSelector((s) => s.cart);

  useEffect(() => { dispatch(fetchCart()); }, [dispatch]);

  if (loading) return <p style={{ padding: '2rem' }}>Loading cart...</p>;

  if (!items.length) return (
    <div style={{ padding: '2rem', textAlign: 'center' }}>
      <h2>Your cart is empty</h2>
      <button onClick={() => navigate('/products')} style={styles.btn}>Continue Shopping</button>
    </div>
  );

  return (
    <div style={styles.page}>
      <div style={styles.items}>
        <h2>Shopping Cart</h2>
        {items.map((item) => (
          <div key={item.product_id} style={styles.item}>
            <img src={item.image || 'https://via.placeholder.com/80'} alt={item.name} style={styles.img} />
            <div style={{ flex: 1 }}>
              <p style={{ fontWeight: 600 }}>{item.name}</p>
              <p style={{ color: '#B12704' }}>${parseFloat(item.price || 0).toFixed(2)}</p>
              <p>Qty: {item.quantity}</p>
            </div>
            <button onClick={() => dispatch(removeFromCart(item.product_id))} style={styles.removeBtn}>Remove</button>
          </div>
        ))}
        <button onClick={() => dispatch(clearCart())} style={{ ...styles.btn, background: '#ccc', color: '#333' }}>Clear Cart</button>
      </div>
      <div style={styles.summary}>
        <h3>Order Summary</h3>
        <p>Items: {items.reduce((n, i) => n + i.quantity, 0)}</p>
        <p style={styles.total}>Total: ${total}</p>
        <button onClick={() => navigate('/checkout')} style={styles.btn}>Proceed to Checkout</button>
      </div>
    </div>
  );
}

const styles = {
  page:      { display: 'flex', gap: '2rem', padding: '2rem', maxWidth: 1000, margin: '0 auto' },
  items:     { flex: 1, display: 'flex', flexDirection: 'column', gap: '1rem' },
  item:      { display: 'flex', gap: '1rem', alignItems: 'center', background: '#fff', padding: '1rem', borderRadius: 8, border: '1px solid #ddd' },
  img:       { width: 80, height: 80, objectFit: 'cover', borderRadius: 4 },
  removeBtn: { background: 'none', border: '1px solid #ccc', padding: '4px 8px', borderRadius: 4, cursor: 'pointer' },
  summary:   { width: 250, background: '#fff', padding: '1rem', borderRadius: 8, border: '1px solid #ddd', height: 'fit-content', display: 'flex', flexDirection: 'column', gap: '0.75rem' },
  total:     { fontSize: '1.25rem', fontWeight: 'bold' },
  btn:       { background: '#f90', border: 'none', padding: '10px', borderRadius: 4, fontWeight: 'bold', cursor: 'pointer', width: '100%' },
};
