import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { userApi, orderApi } from '../services/api';
import { clearCart } from '../store/slices/cartSlice';

export default function Checkout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { items, total } = useSelector((s) => s.cart);
  const [addresses, setAddresses] = useState([]);
  const [selectedAddress, setSelectedAddress] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    userApi.getAddresses().then(({ data }) => {
      setAddresses(data.data.addresses);
      if (data.data.addresses.length) setSelectedAddress(String(data.data.addresses[0].id));
    });
  }, []);

  const handlePlaceOrder = async () => {
    if (!selectedAddress) return setError('Please select a shipping address');
    setLoading(true);
    setError('');
    try {
      const addr = addresses.find((a) => String(a.id) === selectedAddress);
      await orderApi.create({
        items: items.map((i) => ({
          product_id: i.product_id,
          seller_id: i.seller_id || 1,
          quantity: i.quantity,
          unit_price: i.price,
          product_snapshot: { name: i.name, price: i.price },
        })),
        shipping_address: addr,
      });
      dispatch(clearCart());
      navigate('/orders');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to place order');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: '2rem', maxWidth: 700, margin: '0 auto' }}>
      <h2>Checkout</h2>
      {error && <p style={{ color: 'red' }}>{error}</p>}

      <div style={styles.section}>
        <h3>Shipping Address</h3>
        {addresses.length === 0 ? (
          <p>No addresses saved. <a href="/profile">Add one in your profile.</a></p>
        ) : (
          addresses.map((a) => (
            <label key={a.id} style={styles.addrRow}>
              <input type="radio" name="address" value={String(a.id)} checked={selectedAddress === String(a.id)} onChange={(e) => setSelectedAddress(e.target.value)} />
              <span>{a.label}: {a.street}, {a.city}, {a.state} {a.zip_code}</span>
            </label>
          ))
        )}
      </div>

      <div style={styles.section}>
        <h3>Order Summary</h3>
        {items.map((i) => (
          <div key={i.product_id} style={styles.item}>
            <span>{i.name}</span>
            <span>x{i.quantity}</span>
            <span>${(parseFloat(i.price || 0) * i.quantity).toFixed(2)}</span>
          </div>
        ))}
        <p style={styles.total}>Total: ${total}</p>
      </div>

      <button onClick={handlePlaceOrder} disabled={loading} style={styles.btn}>
        {loading ? 'Placing Order...' : 'Place Order'}
      </button>
    </div>
  );
}

const styles = {
  section: { background: '#fff', border: '1px solid #ddd', borderRadius: 8, padding: '1rem', marginBottom: '1rem' },
  addrRow: { display: 'flex', gap: '0.5rem', alignItems: 'center', padding: '4px 0', cursor: 'pointer' },
  item:    { display: 'flex', gap: '1rem', justifyContent: 'space-between', padding: '4px 0', borderBottom: '1px solid #eee' },
  total:   { fontWeight: 'bold', fontSize: '1.2rem', marginTop: '0.75rem' },
  btn:     { background: '#f90', border: 'none', padding: '12px 24px', borderRadius: 4, fontWeight: 'bold', fontSize: '1.1rem', cursor: 'pointer', width: '100%' },
};
