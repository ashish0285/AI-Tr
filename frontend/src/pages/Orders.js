import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { orderApi } from '../services/api';

const STATUS_COLORS = {
  pending: '#f90', confirmed: '#0070f3', processing: '#6f42c1',
  shipped: '#17a2b8', delivered: '#28a745', cancelled: '#dc3545', refunded: '#6c757d',
};

export default function Orders() {
  const user = useSelector((s) => s.auth.user);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    orderApi.list().then(({ data }) => setOrders(data.data.orders)).finally(() => setLoading(false));
  }, []);

  if (loading) return <p style={{ padding: '2rem' }}>Loading orders...</p>;
  if (!orders.length) return <p style={{ padding: '2rem' }}>No orders yet.</p>;

  return (
    <div style={{ padding: '2rem', maxWidth: 900, margin: '0 auto' }}>
      <h2>Your Orders</h2>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1rem' }}>
        {orders.map((order) => (
          <div key={order.id} style={styles.card}>
            <div style={styles.header}>
              <span>Order #{order.id}</span>
              <span style={{ color: STATUS_COLORS[order.status] || '#333', fontWeight: 'bold' }}>
                {order.status.toUpperCase()}
              </span>
              <span>${parseFloat(order.total_amount).toFixed(2)}</span>
              <span style={{ color: '#666', fontSize: '0.85rem' }}>{new Date(order.created_at).toLocaleDateString()}</span>
            </div>
            <div style={styles.items}>
              {(order.items || []).map((item) => (
                <div key={item.id} style={styles.item}>
                  <span>Product #{item.product_id}</span>
                  <span>x{item.quantity}</span>
                  <span>${parseFloat(item.unit_price).toFixed(2)}</span>
                </div>
              ))}
            </div>
            {order.status === 'pending' && (
              <button onClick={() => orderApi.cancel(order.id).then(() => window.location.reload())} style={styles.cancelBtn}>
                Cancel Order
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

const styles = {
  card:      { background: '#fff', border: '1px solid #ddd', borderRadius: 8, padding: '1rem' },
  header:    { display: 'flex', gap: '1rem', alignItems: 'center', marginBottom: '0.75rem', flexWrap: 'wrap' },
  items:     { borderTop: '1px solid #eee', paddingTop: '0.75rem', display: 'flex', flexDirection: 'column', gap: 4 },
  item:      { display: 'flex', gap: '1rem', fontSize: '0.9rem', color: '#555' },
  cancelBtn: { marginTop: '0.75rem', background: '#dc3545', color: '#fff', border: 'none', padding: '6px 14px', borderRadius: 4, cursor: 'pointer' },
};
