import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { orderApi } from '../../services/api';

export default function SellerDashboard() {
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    orderApi.list({ limit: 20 }).then(({ data }) => setOrders(data.data.orders || [])).catch(() => {});
  }, []);

  return (
    <div style={{ padding: '2rem' }}>
      <h2>Seller Dashboard</h2>
      <div style={styles.cards}>
        <div style={styles.card}><h3>Products</h3><Link to="/seller/products">Manage Products</Link></div>
        <div style={styles.card}><h3>Orders</h3><p>{orders.length} recent orders</p></div>
      </div>
      <h3 style={{ marginTop: '2rem' }}>Recent Orders</h3>
      {orders.slice(0, 10).map((o) => (
        <div key={o.id} style={styles.orderRow}>
          <span>Order #{o.id}</span>
          <span>${parseFloat(o.total_amount).toFixed(2)}</span>
          <span>{o.status}</span>
          <select defaultValue={o.status} onChange={(e) => orderApi.updateStatus(o.id, { status: e.target.value })}>
            {['pending','confirmed','processing','shipped','delivered'].map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      ))}
    </div>
  );
}

const styles = {
  cards:    { display: 'flex', gap: '1rem', flexWrap: 'wrap', marginTop: '1rem' },
  card:     { background: '#fff', border: '1px solid #ddd', borderRadius: 8, padding: '1.5rem', minWidth: 200 },
  orderRow: { display: 'flex', gap: '1rem', alignItems: 'center', background: '#fff', border: '1px solid #eee', borderRadius: 4, padding: '0.75rem', marginTop: '0.5rem' },
};
