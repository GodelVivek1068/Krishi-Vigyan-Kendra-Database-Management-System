// frontend/src/pages/Reports.js
import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import * as XLSX from 'xlsx';

const MODULE_LABELS = {
  visitor_farmers: 'Visitor Farmers',
  on_farm_testing: 'On Farm Testing (OFT)',
  front_line_demonstrations: 'Front Line Demonstrations (FLD)',
  training_programmes: 'Training Programmes',
  vocational_training: 'Vocational Training Programmes',
  extension_activities: 'Extension Activities',
  other_extension: 'Other Extension Activities'
};

export default function Reports() {
  const [records, setRecords] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [filters, setFilters] = useState({ dateFrom: '', dateTo: '', department: '', module: '' });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get('/departments').then(r => setDepartments(r.data.data)).catch(() => {});
    fetchReports(1);
  }, []);

  const fetchReports = async (page = 1) => {
    setLoading(true);
    try {
      const { data } = await api.get('/reports', { params: { ...filters, page, limit: 100 } });
      setRecords(data.data);
      setPagination(data.pagination);
    } catch {}
    setLoading(false);
  };

  const exportExcel = () => {
    if (!records.length) return alert('No records to export');
    const headers = ['ID','Module','Farmer','Village','Contact','Date','Department','Season','Activity','Description','Remarks'];
    const rows = records.map(r => [
      r.id, MODULE_LABELS[r.module] || r.module, r.farmer_name, r.village,
      r.contact_number, r.date, r.department, r.season, r.activity_type, r.description, r.remarks
    ]);
    const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Reports");
    XLSX.writeFile(wb, `KVK_Report_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const exportPDF = () => {
    window.print();
  };

  const f = k => e => setFilters(p => ({ ...p, [k]: e.target.value }));

  return (
    <div style={styles.page}>
      <h2 style={styles.title}>Reports</h2>

      <div style={styles.filterBar}>
        <label style={styles.fl}>From</label>
        <input type="date" style={styles.dateIn} value={filters.dateFrom} onChange={f('dateFrom')} />
        <label style={styles.fl}>To</label>
        <input type="date" style={styles.dateIn} value={filters.dateTo} onChange={f('dateTo')} />
        <label style={styles.fl}>Department</label>
        <select style={styles.sel} value={filters.department} onChange={f('department')}>
          <option value="">All</option>
          {departments.map(d => <option key={d.id} value={d.name}>{d.name}</option>)}
        </select>
        <label style={styles.fl}>Module</label>
        <select style={styles.sel} value={filters.module} onChange={f('module')}>
          <option value="">All</option>
          {Object.entries(MODULE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <button style={styles.btnApply} onClick={() => fetchReports(1)}>Apply Filters</button>
        <button style={styles.btnPDF} onClick={exportPDF}>Export PDF</button>
        <button style={styles.btnExcel} onClick={exportExcel}>Export Excel</button>
      </div>

      <div style={styles.tableWrap}>
        <table style={styles.table}>
          <thead>
            <tr style={styles.thead}>
              {['','ID','Module','Farmer','Village','Contact','Date','Department','Season','Activity'].map(h => (
                <th key={h} style={styles.th}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={10} style={{ textAlign: 'center', padding: 20 }}>Loading...</td></tr>
            ) : records.length === 0 ? (
              <tr><td colSpan={10} style={{ textAlign: 'center', padding: 20, color: '#888' }}>No records found</td></tr>
            ) : records.map((r, i) => (
              <tr key={r.id} style={{ background: i % 2 === 0 ? '#fff' : '#f9fbf9' }}>
                <td style={styles.td}>{i + 1}</td>
                <td style={styles.td}>{r.id}</td>
                <td style={styles.td}>{MODULE_LABELS[r.module] || r.module}</td>
                <td style={styles.td}>{r.farmer_name}</td>
                <td style={styles.td}>{r.village}</td>
                <td style={styles.td}>{r.contact_number}</td>
                <td style={styles.td}>{r.date}</td>
                <td style={styles.td}>{r.department}</td>
                <td style={styles.td}>{r.season}</td>
                <td style={styles.td}>{r.activity_type}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div style={styles.pag}>
        <button style={styles.pgBtn} onClick={() => fetchReports(pagination.page - 1)} disabled={pagination.page <= 1}>Previous</button>
        <button style={styles.pgBtn} onClick={() => fetchReports(pagination.page + 1)} disabled={pagination.page >= pagination.totalPages}>Next</button>
        <span style={{ fontSize: 13, color: '#555' }}>Page {pagination.page} of {pagination.totalPages} | Total records: {pagination.total}</span>
      </div>
    </div>
  );
}

const G = '#2d6a4f';
const styles = {
  page: { padding: '20px 28px', fontFamily: "'Segoe UI', sans-serif" },
  title: { margin: '0 0 16px', fontSize: 20, fontWeight: 700, color: '#1a3d2b' },
  filterBar: { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 14 },
  fl: { fontSize: 13, fontWeight: 600, color: '#333' },
  dateIn: { padding: '5px 8px', border: '1px solid #ccc', borderRadius: 4, fontSize: 13 },
  sel: { padding: '5px 8px', border: '1px solid #ccc', borderRadius: 4, fontSize: 13, background: '#fff' },
  btnApply: { padding: '6px 14px', background: G, color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer', fontWeight: 600, fontSize: 13 },
  btnPDF: { padding: '6px 14px', background: '#1565c0', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer', fontWeight: 600, fontSize: 13 },
  btnExcel: { padding: '6px 14px', background: '#2e7d32', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer', fontWeight: 600, fontSize: 13 },
  tableWrap: { overflowX: 'auto', border: '1px solid #ddd', borderRadius: 4, marginBottom: 8 },
  table: { width: '100%', borderCollapse: 'collapse', fontSize: 13 },
  thead: { background: '#e8f0e8' },
  th: { padding: '8px 10px', textAlign: 'left', fontWeight: 600, color: '#333', borderBottom: '1px solid #ccc', whiteSpace: 'nowrap' },
  td: { padding: '6px 10px', borderBottom: '1px solid #eee', whiteSpace: 'nowrap' },
  pag: { display: 'flex', gap: 8, alignItems: 'center' },
  pgBtn: { padding: '6px 16px', background: G, color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer', fontWeight: 600, fontSize: 13 }
};
