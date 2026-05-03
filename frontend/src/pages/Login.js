// frontend/src/pages/Login.js
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const [form, setForm] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(form.username, form.password);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.wrapper}>
      <div style={styles.card}>
        <div style={styles.header}>
          <div style={styles.logo}>🌾</div>
          <h1 style={styles.title}>KVK System</h1>
          <p style={styles.subtitle}>Krishi Vigyan Kendra</p>
          <p style={styles.subtitle2}>Database Management System</p>
        </div>

        <form onSubmit={handleSubmit} style={styles.form}>
          {error && <div style={styles.errorBox}>{error}</div>}

          <div style={styles.field}>
            <label style={styles.label}>Username</label>
            <input
              style={styles.input}
              type="text"
              value={form.username}
              onChange={e => setForm({ ...form, username: e.target.value })}
              placeholder="Enter username"
              required
              autoFocus
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Password</label>
            <input
              style={styles.input}
              type="password"
              value={form.password}
              onChange={e => setForm({ ...form, password: e.target.value })}
              placeholder="Enter password"
              required
            />
          </div>

          <button type="submit" style={styles.btn} disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div style={styles.hint}>
          <p style={{ margin: 0, fontSize: 12, color: '#888' }}>Default: admin / Admin@123</p>
        </div>
      </div>
    </div>
  );
}

const styles = {
  wrapper: {
    minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
    background: 'linear-gradient(135deg, #1a3d2b 0%, #2d6a4f 50%, #52b788 100%)',
    fontFamily: "'Segoe UI', sans-serif"
  },
  card: {
    background: '#fff', borderRadius: 12, padding: '40px 36px', width: 380,
    boxShadow: '0 20px 60px rgba(0,0,0,0.3)'
  },
  header: { textAlign: 'center', marginBottom: 28 },
  logo: { fontSize: 48, marginBottom: 8 },
  title: { margin: '0 0 4px', fontSize: 26, fontWeight: 700, color: '#1a3d2b' },
  subtitle: { margin: '0 0 2px', fontSize: 13, color: '#2d6a4f', fontWeight: 600 },
  subtitle2: { margin: 0, fontSize: 12, color: '#888' },
  form: { display: 'flex', flexDirection: 'column', gap: 16 },
  field: { display: 'flex', flexDirection: 'column', gap: 6 },
  label: { fontSize: 13, fontWeight: 600, color: '#333' },
  input: {
    padding: '10px 14px', border: '1.5px solid #ddd', borderRadius: 8,
    fontSize: 14, outline: 'none', transition: 'border-color 0.2s',
    fontFamily: 'inherit'
  },
  btn: {
    padding: '12px', background: '#2d6a4f', color: '#fff', border: 'none',
    borderRadius: 8, fontSize: 15, fontWeight: 700, cursor: 'pointer',
    marginTop: 4, transition: 'background 0.2s'
  },
  errorBox: {
    background: '#fef0f0', border: '1px solid #f5c6cb', color: '#721c24',
    padding: '10px 14px', borderRadius: 8, fontSize: 13
  },
  hint: { marginTop: 20, textAlign: 'center' }
};
