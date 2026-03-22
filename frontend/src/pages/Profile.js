import React, { useEffect, useState } from 'react';
import { userApi } from '../services/api';

export default function Profile() {
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({ name: '', phone: '' });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    userApi.getProfile().then(({ data }) => {
      setProfile(data.data.user);
      setForm({ name: data.data.user.name, phone: data.data.user.phone || '' });
    });
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    await userApi.updateProfile(form);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  if (!profile) return <p style={{ padding: '2rem' }}>Loading...</p>;

  return (
    <div style={{ padding: '2rem', maxWidth: 500, margin: '0 auto' }}>
      <h2>My Profile</h2>
      <p style={{ color: '#666', marginBottom: '1rem' }}>{profile.email} · {profile.role}</p>
      <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', background: '#fff', padding: '1.5rem', borderRadius: 8, border: '1px solid #ddd' }}>
        <label>Name</label>
        <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} style={styles.input} />
        <label>Phone</label>
        <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} style={styles.input} />
        <button type="submit" style={styles.btn}>{saved ? 'Saved!' : 'Save Changes'}</button>
      </form>
    </div>
  );
}

const styles = {
  input: { padding: '8px', border: '1px solid #ccc', borderRadius: 4, fontSize: '1rem' },
  btn:   { background: '#f90', border: 'none', padding: '10px', borderRadius: 4, fontWeight: 'bold', cursor: 'pointer' },
};
