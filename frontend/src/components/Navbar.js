import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../store/slices/authSlice';

export default function Navbar() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((s) => s.auth);
  const cartCount = useSelector((s) => s.cart.items.reduce((n, i) => n + i.quantity, 0));

  const handleLogout = async () => {
    await dispatch(logout());
    navigate('/login');
  };

  return (
    <nav style={styles.nav}>
      <Link to="/" style={styles.brand}>ShopZone</Link>
      <div style={styles.links}>
        <Link to="/products">Products</Link>
        {user ? (
          <>
            <Link to="/cart">Cart ({cartCount})</Link>
            <Link to="/orders">Orders</Link>
            {user.role === 'admin'  && <Link to="/admin">Admin</Link>}
            {user.role === 'seller' && <Link to="/seller">Dashboard</Link>}
            <Link to="/profile">{user.name}</Link>
            <button onClick={handleLogout} style={styles.logoutBtn}>Logout</button>
          </>
        ) : (
          <>
            <Link to="/login">Login</Link>
            <Link to="/register" style={styles.registerBtn}>Register</Link>
          </>
        )}
      </div>
    </nav>
  );
}

const styles = {
  nav:         { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem 1.5rem', background: '#131921', color: '#fff' },
  brand:       { fontSize: '1.5rem', fontWeight: 'bold', color: '#f90' },
  links:       { display: 'flex', gap: '1rem', alignItems: 'center', color: '#fff' },
  logoutBtn:   { background: 'transparent', border: '1px solid #fff', color: '#fff', padding: '4px 10px', borderRadius: 4 },
  registerBtn: { background: '#f90', color: '#000', padding: '4px 12px', borderRadius: 4, fontWeight: 'bold' },
};
