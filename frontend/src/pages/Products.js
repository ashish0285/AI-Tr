import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchProducts } from '../store/slices/productSlice';
import ProductCard from '../components/ProductCard';
import { productApi } from '../services/api';

export default function Products() {
  const dispatch = useDispatch();
  const { items, total, loading } = useSelector((s) => s.products);
  const [filters, setFilters] = useState({ page: 1, limit: 20, search: '', category: '' });
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    productApi.listCategories().then(({ data }) => setCategories(data.data.categories)).catch(() => {});
  }, []);

  useEffect(() => {
    dispatch(fetchProducts(filters));
  }, [dispatch, filters]);

  return (
    <div style={styles.page}>
      <aside style={styles.sidebar}>
        <h3>Categories</h3>
        <div style={styles.catList}>
          <button style={!filters.category ? styles.catActive : styles.catBtn} onClick={() => setFilters({ ...filters, category: '', page: 1 })}>All</button>
          {categories.map((c) => (
            <button key={c.id} style={filters.category === String(c.id) ? styles.catActive : styles.catBtn}
              onClick={() => setFilters({ ...filters, category: String(c.id), page: 1 })}>
              {c.name}
            </button>
          ))}
        </div>
      </aside>
      <div style={styles.content}>
        <input
          placeholder="Search products..."
          value={filters.search}
          onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })}
          style={styles.search}
        />
        <p style={{ color: '#666' }}>{total} results</p>
        {loading ? <p>Loading...</p> : (
          <div style={styles.grid}>
            {items.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        )}
        <div style={styles.pagination}>
          <button disabled={filters.page <= 1} onClick={() => setFilters({ ...filters, page: filters.page - 1 })}>Prev</button>
          <span>Page {filters.page}</span>
          <button disabled={items.length < filters.limit} onClick={() => setFilters({ ...filters, page: filters.page + 1 })}>Next</button>
        </div>
      </div>
    </div>
  );
}

const styles = {
  page:       { display: 'flex', gap: '1rem', padding: '1rem', maxWidth: 1200, margin: '0 auto' },
  sidebar:    { width: 200, background: '#fff', padding: '1rem', borderRadius: 8, border: '1px solid #ddd', height: 'fit-content' },
  catList:    { display: 'flex', flexDirection: 'column', gap: 4, marginTop: 8 },
  catBtn:     { background: 'none', border: 'none', textAlign: 'left', padding: '4px 8px', cursor: 'pointer', borderRadius: 4 },
  catActive:  { background: '#f90', border: 'none', textAlign: 'left', padding: '4px 8px', cursor: 'pointer', borderRadius: 4, fontWeight: 'bold' },
  content:    { flex: 1 },
  search:     { width: '100%', padding: '10px', border: '1px solid #ccc', borderRadius: 4, fontSize: '1rem', marginBottom: '1rem' },
  grid:       { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem' },
  pagination: { display: 'flex', gap: '1rem', alignItems: 'center', justifyContent: 'center', marginTop: '2rem' },
};
