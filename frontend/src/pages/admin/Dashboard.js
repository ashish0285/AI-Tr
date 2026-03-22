import React, { useEffect, useState } from 'react';
import { userApi } from '../../services/api';

export default function AdminDashboard() {
  const [users, setUsers] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const load = () => {
    userApi.listUsers({ limit: 50 }).then(({ data }) => {
      setUsers(data.data.users);
      setTotal(data.data.total);
    }).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleRoleChange = async (id, role) => {
    await userApi.updateRole(id, role);
    load();
  };

  if (loading) return <p style={{ padding: '2rem' }}>Loading...</p>;

  return (
    <div style={{ padding: '2rem' }}>
      <h2>Admin Dashboard</h2>
      <p style={{ color: '#666', marginBottom: '1rem' }}>Total users: {total}</p>
      <table style={styles.table}>
        <thead>
          <tr>
            <th style={styles.th}>ID</th>
            <th style={styles.th}>Name</th>
            <th style={styles.th}>Email</th>
            <th style={styles.th}>Role</th>
            <th style={styles.th}>Active</th>
            <th style={styles.th}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id}>
              <td style={styles.td}>{u.id}</td>
              <td style={styles.td}>{u.name}</td>
              <td style={styles.td}>{u.email}</td>
              <td style={styles.td}><span style={{ color: u.role === 'admin' ? 'red' : u.role === 'seller' ? 'purple' : 'blue' }}>{u.role}</span></td>
              <td style={styles.td}>{u.is_active ? '✓' : '✗'}</td>
              <td style={styles.td}>
                <select value={u.role} onChange={(e) => handleRoleChange(u.id, e.target.value)} style={styles.select}>
                  <option value="buyer">buyer</option>
                  <option value="seller">seller</option>
                  <option value="admin">admin</option>
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const styles = {
  table:  { width: '100%', borderCollapse: 'collapse', background: '#fff', borderRadius: 8, overflow: 'hidden' },
  th:     { background: '#131921', color: '#fff', padding: '10px', textAlign: 'left' },
  td:     { padding: '10px', borderBottom: '1px solid #eee' },
  select: { padding: '4px', borderRadius: 4 },
};
