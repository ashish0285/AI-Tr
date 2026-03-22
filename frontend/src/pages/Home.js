import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { fetchProducts } from '../store/slices/productSlice';
import ProductCard from '../components/ProductCard';

export default function Home() {
  const dispatch = useDispatch();
  const { items: featured, loading } = useSelector((s) => s.products);

  useEffect(() => { dispatch(fetchProducts({ limit: 8, sort: 'rating_avg' })); }, [dispatch]);

  return (
    <div>
      {/* Hero */}
      <div style={styles.hero}>
        <h1>Welcome to ShopZone</h1>
        <p>Millions of products. Competitive prices. Fast delivery.</p>
        <Link to="/products" style={styles.shopBtn}>Shop Now</Link>
      </div>

      {/* Featured */}
      <div style={styles.section}>
        <h2>Top Rated Products</h2>
        {loading ? <p>Loading...</p> : (
          <div style={styles.grid}>
            {featured.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        )}
        <div style={{ textAlign: 'center', marginTop: '1.5rem' }}>
          <Link to="/products" style={styles.moreBtn}>See All Products</Link>
        </div>
      </div>
    </div>
  );
}

const styles = {
  hero:    { background: 'linear-gradient(135deg, #131921 0%, #232f3e 100%)', color: '#fff', padding: '4rem 2rem', textAlign: 'center', display: 'flex', flexDirection: 'column', gap: '1rem', alignItems: 'center' },
  shopBtn: { background: '#f90', color: '#000', padding: '12px 32px', borderRadius: 4, fontWeight: 'bold', fontSize: '1.1rem' },
  section: { padding: '2rem', maxWidth: 1200, margin: '0 auto' },
  grid:    { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem', marginTop: '1rem' },
  moreBtn: { background: '#f90', color: '#000', padding: '10px 24px', borderRadius: 4, fontWeight: 'bold' },
};
