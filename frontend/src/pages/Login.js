import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import { login, clearError } from '../store/slices/authSlice';

export default function Login() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading, error, user } = useSelector((s) => s.auth);
  const [form, setForm] = useState({ email: '', password: '' });

  useEffect(() => {
    if (user) navigate('/');
    return () => { dispatch(clearError()); };
  }, [user, navigate, dispatch]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const res = await dispatch(login(form));
    if (res.meta.requestStatus === 'fulfilled') navigate('/');
  };

  return (
    <div style={styles.wrapper}>
      <form onSubmit={handleSubmit} style={styles.form}>
        <h2>Sign In</h2>
        {error && <p style={styles.error}>{error}</p>}
        <label>Email</label>
        <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required style={styles.input} />
        <label>Password</label>
        <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required style={styles.input} />
        <button type="submit" disabled={loading} style={styles.btn}>{loading ? 'Signing in...' : 'Sign In'}</button>
        <p>New user? <Link to="/register">Create account</Link></p>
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
