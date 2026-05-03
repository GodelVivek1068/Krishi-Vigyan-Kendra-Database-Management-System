// frontend/src/pages/BackupRestore.js
import React, { useState, useEffect } from 'react';
import api from '../utils/api';

export default function BackupRestore() {
  const [logText, setLogText] = useState('');
  const [logs, setLogs]       = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => { fetchLogs(); }, []);

  const fetchLogs = async () => {
    try {
      const { data } = await api.get('/backup/logs');
      setLogs(data.data || []);
    } catch {}
  };

  const handleBackup = async () => {
    setLoading(true);
    setLogText('⏳ Creating backup...');
    try {
      const res = await api.post('/backup/database', {}, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a   = document.createElement('a');
      a.href     = url;
      a.download = `kvk_backup_${new Date().toISOString().split('T')[0]}.db`;
      a.click();
      URL.revokeObjectURL(url);
      setLogText(`✅ Backup downloaded successfully.\n📅 ${new Date().toLocaleString()}`);
      fetchLogs();
    } catch (err) {
      setLogText('❌ Backup failed: ' + (err.response?.data?.message || err.message));
    }
    setLoading(false);
  };

  const handleRestore = () => {
    const input    = document.createElement('input');
    input.type     = 'file';
    input.accept   = '.db';
    input.onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      setLogText(
        `⚠️  File selected: ${file.name}\n\n` +
        `Restore requires placing the .db file on the server.\n` +
        `Steps:\n  1. Stop the backend server\n  2. Replace kvk_database.db with this file\n  3. Restart the server\n\n` +
        `📅 ${new Date().toLocaleString()}`
      );
    };
    input.click();
  };

  return (
    <div style={S.page}>
      <h2 style={S.title}>Backup and Restore</h2>

      <div style={S.btnRow}>
        <button style={S.btnBackup} onClick={handleBackup} disabled={loading}>
          {loading ? '⏳ Processing...' : '💾 Backup Database'}
        </button>
        <button style={S.btnRestore} onClick={handleRestore}>
          🔄 Restore Database
        </button>
      </div>

      <div style={S.logBox}>
        <div style={S.logHeader}>Backup and restore activity logs...</div>

        {logText && <pre style={S.logPre}>{logText}</pre>}

        {logs.length > 0 && (
          <div>
            {logs.map(log => (
              <div key={log.id} style={S.logRow}>
                <span style={S.logTime}>{log.created_at}</span>
                <span style={S.logUser}>{log.full_name || log.username || 'System'}</span>
                <span style={S.logAction}>{log.action}</span>
                <span style={S.logDetail}>{log.details}</span>
              </div>
            ))}
          </div>
        )}

        {!logText && logs.length === 0 && (
          <div style={{ color: '#aaa', fontSize: 13 }}>
            No backup activity yet. Click "Backup Database" to create a backup.
          </div>
        )}
      </div>
    </div>
  );
}

const S = {
  page:       { padding: '24px 32px', fontFamily: "'Segoe UI', sans-serif", maxWidth: 900 },
  title:      { margin: '0 0 20px', fontSize: 22, fontWeight: 700, color: '#1a3d2b' },
  btnRow:     { display: 'flex', gap: 12, marginBottom: 20 },
  btnBackup:  { padding: '10px 24px', background: '#2d6a4f', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer', fontWeight: 700, fontSize: 14, letterSpacing: 0.3 },
  btnRestore: { padding: '10px 24px', background: '#40916c', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer', fontWeight: 700, fontSize: 14, letterSpacing: 0.3 },
  logBox:     { border: '1px solid #d0ddd0', borderRadius: 8, padding: 18, minHeight: 220, background: '#f9fbf9' },
  logHeader:  { color: '#aaa', fontSize: 12, marginBottom: 12, fontStyle: 'italic' },
  logPre:     { background: '#f0f4f0', border: '1px solid #c8d8c8', borderRadius: 6, padding: '12px 14px', fontSize: 13, whiteSpace: 'pre-wrap', margin: '0 0 12px', lineHeight: 1.6 },
  logRow:     { display: 'flex', gap: 12, fontSize: 12, padding: '5px 0', borderBottom: '1px solid #eee', flexWrap: 'wrap', alignItems: 'center' },
  logTime:    { color: '#999', flexShrink: 0, minWidth: 140 },
  logUser:    { color: '#2d6a4f', fontWeight: 700, flexShrink: 0, minWidth: 100 },
  logAction:  { color: '#1565c0', fontWeight: 600, flexShrink: 0, minWidth: 80 },
  logDetail:  { color: '#444' },
};
