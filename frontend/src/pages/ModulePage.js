// frontend/src/pages/ModulePage.js
import React, { useState, useEffect, useCallback } from 'react';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';

const SEASONS_BY_MODULE = {
  visitor_farmers: ['Kharif', 'Rabi', 'Zaid', 'N/A'],
  on_farm_testing: ['Kharif', 'Rabi'],
  front_line_demonstrations: ['Kharif', 'Rabi', 'Zaid', 'N/A'],
  training_programmes: ['Kharif', 'Rabi', 'Zaid', 'N/A'],
  vocational_training: ['Kharif', 'Rabi', 'Zaid', 'N/A'],
  extension_activities: ['Kharif', 'Rabi', 'Zaid', 'N/A'],
  other_extension: ['N/A'],
};

const ACTIVITY_TYPES = {
  visitor_farmers: ['Visitor Entry', 'Consultation', 'Inquiry', 'Complaint', 'Other'],
  on_farm_testing: ['General OFT', 'Assessment', 'Refinement', 'Not Applicable'],
  front_line_demonstrations: ['FLD Entry', 'Not Applicable'],
  training_programmes: ['Training Entry', 'Not Applicable'],
  vocational_training: ['Vocational Entry', 'Not Applicable'],
  extension_activities: [
    'Scientists Visit To Farmers Field', 'Group Meeting', 'Diagnostic Visit',
    'Lecture Delivered As Resource Person', 'Field Day', 'Method Demonstration',
    'Participated In Meeting', 'Exposure Visit', 'Kisan Mela', 'Mahila Melava'
  ],
  other_extension: ['Radio Talk', 'News Paper Coverage', 'Popular Article', 'Extension Literature', 'TV Shows']
};

const SHOW_SEASON = ['visitor_farmers', 'front_line_demonstrations', 'training_programmes', 'vocational_training', 'extension_activities'];
const SHOW_DEPT_SEASON = ['on_farm_testing']; // has season but as "Not Required"

const today = () => new Date().toISOString().split('T')[0].split('-').reverse().join('-');

const EMPTY_FORM = {
  farmerName: '', village: '', contactNumber: '',
  date: today(), department: '', season: '', activityType: '',
  description: '', remarks: ''
};

export default function ModulePage({ title, module: moduleName, showSeason = true, showActivityType = true, showDeptField = true, fixedDepartment = '' }) {
  const { canWrite } = useAuth();

  const [form, setForm] = useState({ ...EMPTY_FORM, department: fixedDepartment || '' });
  const [selectedId, setSelectedId] = useState(null);
  const [records, setRecords] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [filters, setFilters] = useState({ search: '', department: fixedDepartment || '', season: '', dateFrom: '', dateTo: '' });
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState({ text: '', type: '' });

  const seasons = SEASONS_BY_MODULE[moduleName] || [];
  const activityTypes = ACTIVITY_TYPES[moduleName] || [];
  const hasSeason = SHOW_SEASON.includes(moduleName) || SHOW_DEPT_SEASON.includes(moduleName);

  const showMsg = (text, type = 'success') => {
    setMsg({ text, type });
    setTimeout(() => setMsg({ text: '', type: '' }), 3000);
  };

  const fetchDepts = useCallback(async () => {
    try {
      const { data } = await api.get('/departments');
      setDepartments(data.data);
    } catch {}
  }, []);

  const fetchRecords = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params = { page, limit: 50, ...filters };
      const { data } = await api.get(`/records/${moduleName}`, { params });
      setRecords(data.data);
      setPagination(data.pagination);
    } catch (err) {
      showMsg(err.response?.data?.message || 'Failed to load records', 'error');
    } finally {
      setLoading(false);
    }
  }, [moduleName, filters]);

  useEffect(() => { fetchDepts(); }, [fetchDepts]);
  useEffect(() => { fetchRecords(1); }, [fetchRecords]);

  // When department changes on OFT, reset season and activity
  const handleDeptChange = (dept) => {
    setForm(f => ({ ...f, department: dept, season: '', activityType: '' }));
  };

  const handleSave = async () => {
    if (!form.farmerName || !form.village || !form.contactNumber || !form.date || !form.department) {
      return showMsg('Please fill all required fields (*)', 'error');
    }
    try {
      if (selectedId) {
        await api.put(`/records/${moduleName}/${selectedId}`, form);
        showMsg('Record updated successfully');
      } else {
        await api.post(`/records/${moduleName}`, form);
        showMsg('Record saved successfully');
      }
      handleReset();
      fetchRecords(1);
    } catch (err) {
      showMsg(err.response?.data?.message || 'Save failed', 'error');
    }
  };

  const handleReset = () => {
    setForm({ ...EMPTY_FORM, department: fixedDepartment || '' });
    setSelectedId(null);
  };

  const handleEdit = (record) => {
    setSelectedId(record.id);
    setForm({
      farmerName: record.farmer_name,
      village: record.village,
      contactNumber: record.contact_number,
      date: record.date.split('-').reverse().join('-'),
      department: record.department,
      season: record.season || '',
      activityType: record.activity_type || '',
      description: record.description || '',
      remarks: record.remarks || ''
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async () => {
    if (!selectedId) return showMsg('Select a record first by clicking Edit', 'error');
    if (!window.confirm('Delete this record?')) return;
    try {
      await api.delete(`/records/${moduleName}/${selectedId}`);
      showMsg('Record deleted');
      handleReset();
      fetchRecords(1);
    } catch (err) {
      showMsg(err.response?.data?.message || 'Delete failed', 'error');
    }
  };

  const applyFilter = () => fetchRecords(1);
  const clearFilter = () => {
    setFilters({ search: '', department: fixedDepartment || '', season: '', dateFrom: '', dateTo: '' });
  };

  const f = (k) => (e) => setForm(p => ({ ...p, [k]: e.target.value }));

  const modeLabel = canWrite ? 'Full access' : 'View only';
  const apiDate = (d) => d ? d.split('-').reverse().join('-') : '';

  return (
    <div style={styles.page}>
      <div style={styles.pageHeader}>
        <h2 style={styles.pageTitle}>{title}</h2>
        <div style={styles.modeTag}>Mode: {modeLabel}</div>
      </div>

      {msg.text && (
        <div style={{ ...styles.msgBanner, background: msg.type === 'error' ? '#fef0f0' : '#f0fef4', borderColor: msg.type === 'error' ? '#f5c6cb' : '#a8d5b5', color: msg.type === 'error' ? '#721c24' : '#155724' }}>
          {msg.text}
        </div>
      )}

      {/* ── Form ── */}
      <div style={styles.formGrid}>
        {/* Left column */}
        <div style={styles.formLeft}>
          <div style={styles.fieldRow}>
            <label style={styles.label}>Farmer Name*</label>
            <input style={styles.input} value={form.farmerName} onChange={f('farmerName')} disabled={!canWrite} />
          </div>
          <div style={styles.fieldRow}>
            <label style={styles.label}>Village*</label>
            <input style={styles.input} value={form.village} onChange={f('village')} disabled={!canWrite} />
          </div>
          <div style={styles.fieldRow}>
            <label style={styles.label}>Contact Number*</label>
            <input style={styles.input} value={form.contactNumber} onChange={f('contactNumber')} disabled={!canWrite} />
          </div>
          <div style={styles.fieldRow}>
            <label style={styles.label}>Date*</label>
            <input style={{ ...styles.input, width: '60%' }} value={form.date} onChange={f('date')} disabled={!canWrite} placeholder="DD-MM-YYYY" />
          </div>
        </div>

        {/* Right column */}
        <div style={styles.formRight}>
          {showDeptField && (
            <div style={styles.fieldRow}>
              <label style={styles.label}>Department*</label>
              {fixedDepartment ? (
                <input style={{ ...styles.input, background: '#f5f5f5', color: '#666' }} value={fixedDepartment} disabled />
              ) : (
                <select style={styles.select} value={form.department} onChange={e => handleDeptChange(e.target.value)} disabled={!canWrite}>
                  <option value="">Select Department</option>
                  {departments.map(d => <option key={d.id} value={d.name}>{d.name}</option>)}
                </select>
              )}
            </div>
          )}

          {hasSeason && (
            <div style={styles.fieldRow}>
              <label style={styles.label}>Season*</label>
              <select style={styles.select} value={form.season} onChange={f('season')} disabled={!canWrite}>
                <option value="">-- Select --</option>
                {seasons.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          )}

          {showActivityType && (
            <div style={styles.fieldRow}>
              <label style={styles.label}>Activity Type*</label>
              <select style={styles.select} value={form.activityType} onChange={f('activityType')} disabled={!canWrite || (moduleName === 'on_farm_testing' && !form.department)}>
                <option value="">{moduleName === 'on_farm_testing' && !form.department ? 'Select Department First' : '-- Select --'}</option>
                {activityTypes.map(a => <option key={a} value={a}>{a}</option>)}
              </select>
            </div>
          )}

          <div style={styles.fieldRow}>
            <label style={styles.label}>Description</label>
            <textarea style={styles.textarea} value={form.description} onChange={f('description')} rows={2} disabled={!canWrite} />
          </div>
          <div style={styles.fieldRow}>
            <label style={styles.label}>Remarks</label>
            <textarea style={styles.textarea} value={form.remarks} onChange={f('remarks')} rows={2} disabled={!canWrite} />
          </div>
        </div>
      </div>

      {/* ── Action Buttons ── */}
      {canWrite && (
        <div style={styles.actionRow}>
          <button style={styles.btnSave} onClick={handleSave}>Save</button>
          <button style={styles.btnReset} onClick={handleReset}>Reset</button>
          <button style={styles.btnEdit} onClick={() => showMsg('Click a row in the table then it loads above for editing', 'error')}>Edit</button>
          <button style={styles.btnDelete} onClick={handleDelete}>Delete</button>
        </div>
      )}

      {/* ── Filter Bar ── */}
      <div style={styles.filterBar}>
        <input
          style={{ ...styles.input, flex: 1, minWidth: 200 }}
          placeholder="Search farmer, village, contact, activity..."
          value={filters.search}
          onChange={e => setFilters(p => ({ ...p, search: e.target.value }))}
        />
        <select style={styles.filterSelect} value={filters.department} onChange={e => setFilters(p => ({ ...p, department: e.target.value }))} disabled={!!fixedDepartment}>
          <option value="">All Departments</option>
          {departments.map(d => <option key={d.id} value={d.name}>{d.name}</option>)}
        </select>
        <select style={styles.filterSelect} value={filters.season} onChange={e => setFilters(p => ({ ...p, season: e.target.value }))}>
          <option value="">All</option>
          {['Kharif','Rabi','Zaid','N/A','Not Required'].map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <input type="date" style={styles.filterSelect} value={apiDate(filters.dateFrom)} onChange={e => setFilters(p => ({ ...p, dateFrom: e.target.value.split('-').reverse().join('-') }))} title="From date" />
        <button style={styles.btnApply} onClick={applyFilter}>Apply Filter</button>
        <button style={styles.btnClear} onClick={clearFilter}>Clear</button>
      </div>

      {/* ── Table ── */}
      <div style={styles.tableWrap}>
        <table style={styles.table}>
          <thead>
            <tr style={styles.thead}>
              {['', 'ID','Farmer','Village','Contact','Date','Department','Season','Activity','Description','Remarks'].map(h => (
                <th key={h} style={styles.th}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={11} style={{ textAlign: 'center', padding: 20, color: '#888' }}>Loading...</td></tr>
            ) : records.length === 0 ? (
              <tr><td colSpan={11} style={{ textAlign: 'center', padding: 20, color: '#888' }}>No records found</td></tr>
            ) : records.map((r, i) => (
              <tr
                key={r.id}
                style={{ ...styles.tr, background: selectedId === r.id ? '#c8e6c9' : i % 2 === 0 ? '#fff' : '#f9fbf9', cursor: 'pointer' }}
                onClick={() => handleEdit(r)}
              >
                <td style={styles.td}>{i + 1}</td>
                <td style={styles.td}>{r.id}</td>
                <td style={styles.td}>{r.farmer_name}</td>
                <td style={styles.td}>{r.village}</td>
                <td style={styles.td}>{r.contact_number}</td>
                <td style={styles.td}>{r.date}</td>
                <td style={styles.td}>{r.department}</td>
                <td style={styles.td}>{r.season}</td>
                <td style={styles.td}>{r.activity_type}</td>
                <td style={styles.td}>{r.description}</td>
                <td style={styles.td}>{r.remarks}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ── Pagination ── */}
      <div style={styles.pagination}>
        <button style={styles.pgBtn} onClick={() => fetchRecords(pagination.page - 1)} disabled={pagination.page <= 1}>Previous</button>
        <button style={styles.pgBtn} onClick={() => fetchRecords(pagination.page + 1)} disabled={pagination.page >= pagination.totalPages}>Next</button>
        <span style={styles.pgInfo}>Page {pagination.page} of {pagination.totalPages} | Total records: {pagination.total}</span>
      </div>
    </div>
  );
}

const G = '#2d6a4f';
const styles = {
  page: { padding: '20px 28px', fontFamily: "'Segoe UI', sans-serif", maxWidth: '100%' },
  pageHeader: { display: 'flex', alignItems: 'center', gap: 14, marginBottom: 6 },
  pageTitle: { margin: 0, fontSize: 20, fontWeight: 700, color: '#1a3d2b' },
  modeTag: { fontSize: 12, color: '#666' },
  msgBanner: { padding: '8px 14px', borderRadius: 6, border: '1px solid', marginBottom: 10, fontSize: 13 },
  formGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 32px', marginBottom: 14 },
  formLeft: { display: 'flex', flexDirection: 'column', gap: 8 },
  formRight: { display: 'flex', flexDirection: 'column', gap: 8 },
  fieldRow: { display: 'flex', alignItems: 'flex-start', gap: 8 },
  label: { width: 120, fontSize: 13, paddingTop: 8, color: '#333', flexShrink: 0 },
  input: { flex: 1, padding: '6px 10px', border: '1px solid #ccc', borderRadius: 4, fontSize: 13, fontFamily: 'inherit', outline: 'none' },
  select: { flex: 1, padding: '6px 10px', border: '1px solid #ccc', borderRadius: 4, fontSize: 13, fontFamily: 'inherit', background: '#fff' },
  textarea: { flex: 1, padding: '6px 10px', border: '1px solid #ccc', borderRadius: 4, fontSize: 13, fontFamily: 'inherit', resize: 'vertical' },
  actionRow: { display: 'flex', gap: 8, marginBottom: 14 },
  btnSave:   { padding: '7px 20px', background: G,       color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer', fontWeight: 600, fontSize: 13 },
  btnReset:  { padding: '7px 20px', background: '#52b788', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer', fontWeight: 600, fontSize: 13 },
  btnEdit:   { padding: '7px 20px', background: '#40916c', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer', fontWeight: 600, fontSize: 13 },
  btnDelete: { padding: '7px 20px', background: '#c0392b', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer', fontWeight: 600, fontSize: 13 },
  filterBar: { display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8, alignItems: 'center' },
  filterSelect: { padding: '5px 8px', border: '1px solid #ccc', borderRadius: 4, fontSize: 13, background: '#fff' },
  btnApply: { padding: '6px 14px', background: G, color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer', fontWeight: 600, fontSize: 13 },
  btnClear: { padding: '6px 14px', background: '#888', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer', fontWeight: 600, fontSize: 13 },
  tableWrap: { overflowX: 'auto', border: '1px solid #ddd', borderRadius: 4, marginBottom: 8 },
  table: { width: '100%', borderCollapse: 'collapse', fontSize: 13 },
  thead: { background: '#e8f0e8' },
  th: { padding: '8px 10px', textAlign: 'left', fontWeight: 600, color: '#333', borderBottom: '1px solid #ccc', whiteSpace: 'nowrap' },
  tr: { transition: 'background 0.1s' },
  td: { padding: '6px 10px', borderBottom: '1px solid #eee', whiteSpace: 'nowrap', maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis' },
  pagination: { display: 'flex', gap: 8, alignItems: 'center' },
  pgBtn: { padding: '6px 16px', background: G, color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer', fontWeight: 600, fontSize: 13, disabled: { opacity: 0.5 } },
  pgInfo: { fontSize: 13, color: '#555' }
};
