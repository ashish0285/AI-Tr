import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authApi } from '../services/api';

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'buyer' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await authApi.register(form);
      navigate('/login');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.wrapper}>
      <form onSubmit={handleSubmit} style={styles.form}>
        <h2>Create Account</h2>
        {error && <p style={styles.error}>{error}</p>}
        <label>Full Name</label>
        <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required style={styles.input} />
        <label>Email</label>
        <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required style={styles.input} />
        <label>Password</label>
        <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required minLength={8} style={styles.input} />
        <label>Account Type</label>
        <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} style={styles.input}>
          <option value="buyer">Buyer</option>
          <option value="seller">Seller</option>
        </select>
        <button type="submit" disabled={loading} style={styles.btn}>{loading ? 'Creating...' : 'Create Account'}</button>
        <p>Already have an account? <Link to="/login">Sign in</Link></p>
      </form>
    </div>
  );
}

const styles = {
  wrapper: { display: 'flex', justifyContent: 'center', padding: '2rem' },
  form:    { display: 'flex', flexDirection: 'column', gap: '0.75rem', width: 360, background: '#fff', padding: '2rem', borderRadius: 8, border: '1px solid #ddd' },
  input:   { padding: '8px', border: '1px solid #ccc', borderRadius: 4, fontSize: '1rem' },
  btn:     { background: '#f90', border: 'none', padding: '10px', borderRadius: 4, fontWeight: 'bold', fontSize: '1rem' },
  error:   { color: 'red', fontSize: '0.9rem' },
};
