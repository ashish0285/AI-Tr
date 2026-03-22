import React, { useEffect, useState } from 'react';
import { productApi } from '../../services/api';
import { useSelector } from 'react-redux';

export default function SellerProducts() {
  const user = useSelector((s) => s.auth.user);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', price: '', stock: '', category_id: '', description: '' });

  const load = () => {
    productApi.list({ seller_id: user?.id, limit: 50 }).then(({ data }) => setProducts(data.data.products || []));
  };

  useEffect(() => {
    load();
    productApi.listCategories().then(({ data }) => setCategories(data.data.categories || []));
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    await productApi.create({ ...form, price: parseFloat(form.price), stock: parseInt(form.stock), category_id: parseInt(form.category_id) });
    setShowForm(false);
    setForm({ name: '', price: '', stock: '', category_id: '', description: '' });
    load();
  };

  const handleDelete = async (id) => {
    await productApi.delete(id);
    load();
  };

  return (
    <div style={{ padding: '2rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h2>My Products</h2>
        <button onClick={() => setShowForm(!showForm)} style={styles.btn}>+ Add Product</button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} style={styles.form}>
          <input placeholder="Product name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required style={styles.input} />
          <input placeholder="Price" type="number" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required style={styles.input} />
          <input placeholder="Stock" type="number" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} required style={styles.input} />
          <select value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })} required style={styles.input}>
            <option value="">Select category</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <textarea placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} style={styles.input} />
          <button type="submit" style={styles.btn}>Create Product</button>
        </form>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        {products.map((p) => (
          <div key={p.id} style={styles.row}>
            <span style={{ flex: 1, fontWeight: 600 }}>{p.name}</span>
            <span>${parseFloat(p.price).toFixed(2)}</span>
            <span>Stock: {p.stock}</span>
            <span style={{ color: p.is_active ? 'green' : 'red' }}>{p.is_active ? 'Active' : 'Inactive'}</span>
            <button onClick={() => handleDelete(p.id)} style={styles.delBtn}>Remove</button>
          </div>
        ))}
      </div>
    </div>
  );
}

const styles = {
  form:   { display: 'flex', flexDirection: 'column', gap: '0.5rem', background: '#fff', padding: '1rem', borderRadius: 8, border: '1px solid #ddd', marginBottom: '1rem' },
  input:  { padding: '8px', border: '1px solid #ccc', borderRadius: 4, fontSize: '1rem' },
  btn:    { background: '#f90', border: 'none', padding: '8px 16px', borderRadius: 4, fontWeight: 'bold', cursor: 'pointer' },
  delBtn: { background: '#dc3545', color: '#fff', border: 'none', padding: '4px 10px', borderRadius: 4, cursor: 'pointer' },
  row:    { display: 'flex', gap: '1rem', alignItems: 'center', background: '#fff', padding: '0.75rem 1rem', borderRadius: 4, border: '1px solid #eee' },
};
