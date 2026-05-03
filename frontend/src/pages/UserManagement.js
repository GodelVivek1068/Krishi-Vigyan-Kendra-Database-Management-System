// frontend/src/pages/UserManagement.js
import React, { useState, useEffect } from 'react';
import api from '../utils/api';

const ROLES = ['admin', 'operator', 'viewer'];

const EMPTY = { username: '', password: '', fullName: '', role: 'viewer', department: '' };

export default function UserManagement() {
  const [users, setUsers] = useState([]);
  const [depts, setDepts] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editId, setEditId] = useState(null);
  const [msg, setMsg] = useState({ text: '', type: '' });

  useEffect(() => {
    fetchUsers();
    api.get('/departments').then(r => setDepts(r.data.data)).catch(() => {});
  }, []);

  const fetchUsers = async () => {
    try {
      const { data } = await api.get('/auth/users');
      setUsers(data.data);
    } catch {}
  };

  const showMsg = (text, type = 'success') => {
    setMsg({ text, type });
    setTimeout(() => setMsg({ text: '', type: '' }), 3000);
  };

  const handleSave = async () => {
    if (!form.fullName || !form.role) return showMsg('Full name and role are required', 'error');
    if (!editId && (!form.username || !form.password)) return showMsg('Username and password required for new user', 'error');
    try {
      if (editId) {
        await api.put(`/auth/users/${editId}`, { fullName: form.fullName, role: form.role, department: form.department });
        showMsg('User updated');
      } else {
        await api.post('/auth/users', form);
        showMsg('User created');
      }
      setForm(EMPTY); setEditId(null);
      fetchUsers();
    } catch (err) {
      showMsg(err.response?.data?.message || 'Failed', 'error');
    }
  };

  const handleEdit = (u) => {
    setEditId(u.id);
    setForm({ username: u.username, password: '', fullName: u.full_name, role: u.role, department: u.department || '' });
  };

  const handleToggle = async (u) => {
    try {
      await api.put(`/auth/users/${u.id}`, { isActive: !u.is_active });
      showMsg(`User ${u.is_active ? 'deactivated' : 'activated'}`);
      fetchUsers();
    } catch (err) {
      showMsg(err.response?.data?.message || 'Failed', 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this user?')) return;
    try {
      await api.delete(`/auth/users/${id}`);
      showMsg('User deleted');
      fetchUsers();
    } catch (err) {
      showMsg(err.response?.data?.message || 'Failed', 'error');
    }
  };

  const f = k => e => setForm(p => ({ ...p, [k]: e.target.value }));

  return (
    <div style={styles.page}>
      <h2 style={styles.title}>User Management</h2>

      {msg.text && (
        <div style={{ ...styles.msg, background: msg.type === 'error' ? '#fef0f0' : '#f0fef4', borderColor: msg.type === 'error' ? '#f5c6cb' : '#a8d5b5', color: msg.type === 'error' ? '#721c24' : '#155724' }}>
          {msg.text}
        </div>
      )}

      {/* ── Form ── */}
      <div style={styles.formCard}>
        <h3 style={styles.formTitle}>{editId ? 'Edit User' : 'Create New User'}</h3>
        <div style={styles.formGrid}>
          {!editId && (
            <div style={styles.field}>
              <label style={styles.label}>Username*</label>
              <input style={styles.input} value={form.username} onChange={f('username')} placeholder="e.g. john_doe" />
            </div>
          )}
          {!editId && (
            <div style={styles.field}>
              <label style={styles.label}>Password*</label>
              <input style={styles.input} type="password" value={form.password} onChange={f('password')} placeholder="Min 6 characters" />
            </div>
          )}
          <div style={styles.field}>
            <label style={styles.label}>Full Name*</label>
            <input style={styles.input} value={form.fullName} onChange={f('fullName')} placeholder="Full name" />
          </div>
          <div style={styles.field}>
            <label style={styles.label}>Role*</label>
            <select style={styles.select} value={form.role} onChange={f('role')}>
              {ROLES.map(r => <option key={r} value={r}>{r.charAt(0).toUpperCase() + r.slice(1)}</option>)}
            </select>
          </div>
          <div style={styles.field}>
            <label style={styles.label}>Department</label>
            <select style={styles.select} value={form.department} onChange={f('department')}>
              <option value="">All Departments</option>
              {depts.map(d => <option key={d.id} value={d.name}>{d.name}</option>)}
            </select>
          </div>
        </div>
        <div style={styles.btnRow}>
          <button style={styles.btnSave} onClick={handleSave}>{editId ? 'Update User' : 'Create User'}</button>
          <button style={styles.btnCancel} onClick={() => { setForm(EMPTY); setEditId(null); }}>Cancel</button>
        </div>
      </div>

      {/* ── Table ── */}
      <div style={styles.tableWrap}>
        <table style={styles.table}>
          <thead>
            <tr style={styles.thead}>
              {['ID','Username','Full Name','Role','Department','Status','Last Login','Actions'].map(h => (
                <th key={h} style={styles.th}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {users.map((u, i) => (
              <tr key={u.id} style={{ background: i % 2 === 0 ? '#fff' : '#f9fbf9' }}>
                <td style={styles.td}>{u.id}</td>
                <td style={styles.td}><strong>{u.username}</strong></td>
                <td style={styles.td}>{u.full_name}</td>
                <td style={styles.td}>
                  <span style={{ ...styles.roleBadge, background: u.role === 'admin' ? '#1565c0' : u.role === 'operator' ? '#2e7d32' : '#888' }}>
                    {u.role}
                  </span>
                </td>
                <td style={styles.td}>{u.department || '—'}</td>
                <td style={styles.td}>
                  <span style={{ color: u.is_active ? '#2e7d32' : '#c62828', fontWeight: 600 }}>
                    {u.is_active ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td style={styles.td}>{u.last_login ? new Date(u.last_login).toLocaleString() : '—'}</td>
                <td style={styles.td}>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button style={styles.actBtn} onClick={() => handleEdit(u)}>Edit</button>
                    <button style={{ ...styles.actBtn, background: u.is_active ? '#f57c00' : '#2e7d32' }} onClick={() => handleToggle(u)}>
                      {u.is_active ? 'Deactivate' : 'Activate'}
                    </button>
                    <button style={{ ...styles.actBtn, background: '#c62828' }} onClick={() => handleDelete(u.id)}>Delete</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Role Legend */}
      <div style={styles.legend}>
        <strong>Roles:</strong>
        <span style={{ ...styles.roleBadge, background: '#1565c0' }}>admin</span> — Full access + user management &nbsp;
        <span style={{ ...styles.roleBadge, background: '#2e7d32' }}>operator</span> — Data entry + edit &nbsp;
        <span style={{ ...styles.roleBadge, background: '#888' }}>viewer</span> — Read-only
      </div>
    </div>
  );
}

const G = '#2d6a4f';
const styles = {
  page: { padding: '20px 28px', fontFamily: "'Segoe UI', sans-serif" },
  title: { margin: '0 0 16px', fontSize: 20, fontWeight: 700, color: '#1a3d2b' },
  msg: { padding: '8px 14px', borderRadius: 6, border: '1px solid', marginBottom: 12, fontSize: 13 },
  formCard: { background: '#f8faf8', border: '1px solid #d0ddd0', borderRadius: 8, padding: 20, marginBottom: 20 },
  formTitle: { margin: '0 0 14px', fontSize: 15, fontWeight: 700, color: '#1a3d2b' },
  formGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 12, marginBottom: 14 },
  field: { display: 'flex', flexDirection: 'column', gap: 4 },
  label: { fontSize: 12, fontWeight: 600, color: '#555' },
  input: { padding: '7px 10px', border: '1px solid #ccc', borderRadius: 4, fontSize: 13, fontFamily: 'inherit', outline: 'none' },
  select: { padding: '7px 10px', border: '1px solid #ccc', borderRadius: 4, fontSize: 13, fontFamily: 'inherit', background: '#fff' },
  btnRow: { display: 'flex', gap: 10 },
  btnSave: { padding: '8px 20px', background: G, color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer', fontWeight: 700, fontSize: 13 },
  btnCancel: { padding: '8px 20px', background: '#888', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer', fontWeight: 700, fontSize: 13 },
  tableWrap: { overflowX: 'auto', border: '1px solid #ddd', borderRadius: 4, marginBottom: 12 },
  table: { width: '100%', borderCollapse: 'collapse', fontSize: 13 },
  thead: { background: '#e8f0e8' },
  th: { padding: '9px 12px', textAlign: 'left', fontWeight: 600, color: '#333', borderBottom: '1px solid #ccc', whiteSpace: 'nowrap' },
  td: { padding: '7px 12px', borderBottom: '1px solid #eee' },
  roleBadge: { color: '#fff', padding: '2px 8px', borderRadius: 10, fontSize: 11, fontWeight: 700 },
  actBtn: { padding: '4px 10px', background: '#2d6a4f', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer', fontSize: 12, fontWeight: 600 },
  legend: { display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, flexWrap: 'wrap' }
};
