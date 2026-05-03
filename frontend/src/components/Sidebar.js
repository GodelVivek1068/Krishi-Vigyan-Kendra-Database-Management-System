// frontend/src/components/Sidebar.js
import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { path: '/visitor-farmers',           label: 'Visitor Farmers',                icon: '👤' },
  { path: '/on-farm-testing',           label: 'On Farm Testing (OFT)',           icon: '🌱',
    subItems: [
      { path: '/on-farm-testing/agronomy', label: 'Agronomy' },
      { path: '/on-farm-testing/horticulture', label: 'Horticulture' },
    ]
  },
  { path: '/front-line-demonstrations', label: 'Front Line Demonstrations (FLD)', icon: '🌾' },
  { path: '/training-programmes',       label: 'Training Programmes',             icon: '📋' },
  { path: '/vocational-training',       label: 'Vocational Training Programmes',  icon: '📋' },
  { path: '/extension-activities',      label: 'Extension Activities',            icon: '📋' },
  { path: '/other-extension',           label: 'Other Extension Activities',      icon: '📋' },
  { path: '/reports',                   label: 'Reports',                         icon: '📊' },
  { path: '/backup',                    label: 'Backup  Restore',                 icon: '💾', adminOnly: true },
  { path: '/users',                     label: 'User Management',                 icon: '👥', adminOnly: true },
];

export default function Sidebar({ activePath }) {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [expandedItems, setExpandedItems] = useState({ '/on-farm-testing': false });

  const toggleExpand = (path) => setExpandedItems(p => ({ ...p, [path]: !p[path] }));

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const visibleItems = NAV_ITEMS.filter(item => !item.adminOnly || isAdmin);

  return (
    <div style={styles.sidebar}>
      <div style={styles.brand}>
        <div style={styles.brandTitle}>KVK System</div>
        <div style={styles.brandUser}>Signed in: {user?.fullName} ({user?.role?.toUpperCase()})</div>
      </div>

      <nav style={styles.nav}>
        {visibleItems.map(item => {
          const hasSub = !!item.subItems;
          const isExpanded = !!expandedItems[item.path];
          
          return (
            <React.Fragment key={item.path}>
              {hasSub ? (
                <div
                  style={{ ...styles.navItem, cursor: 'pointer', ...(isExpanded ? styles.navItemExpanded : {}) }}
                  onClick={() => toggleExpand(item.path)}
                >
                  <span style={styles.navIcon}>{item.icon}</span>
                  <span style={{ flex: 1 }}>{item.label}</span>
                  <span style={{ fontSize: 10, color: '#888' }}>{isExpanded ? '▼' : '▶'}</span>
                </div>
              ) : (
                <NavLink
                  to={item.path}
                  style={({ isActive }) => ({
                    ...styles.navItem,
                    ...(isActive ? styles.navItemActive : {})
                  })}
                >
                  <span style={styles.navIcon}>{item.icon}</span>
                  <span>{item.label}</span>
                </NavLink>
              )}

              {hasSub && isExpanded && (
                <div style={styles.subMenu}>
                  {item.subItems.map(sub => (
                    <NavLink
                      key={sub.path}
                      to={sub.path}
                      style={({ isActive }) => ({
                        ...styles.subNavItem,
                        ...(isActive ? styles.navItemActive : {})
                      })}
                    >
                      <span style={styles.navIcon}></span>
                      <span>{sub.label}</span>
                    </NavLink>
                  ))}
                </div>
              )}
            </React.Fragment>
          );
        })}

        <button style={styles.exitBtn} onClick={handleLogout}>
          <span>✕</span>
          <span>Exit</span>
        </button>
      </nav>
    </div>
  );
}

const styles = {
  sidebar: {
    width: 230, minHeight: '100vh', background: '#f0f4f0',
    borderRight: '1px solid #d0ddd0', display: 'flex', flexDirection: 'column',
    flexShrink: 0, fontFamily: "'Segoe UI', sans-serif"
  },
  brand: {
    padding: '16px 14px 12px', borderBottom: '1px solid #d0ddd0',
    background: '#e8f0e8'
  },
  brandTitle: { fontSize: 18, fontWeight: 700, color: '#1a3d2b', marginBottom: 2 },
  brandUser: { fontSize: 11, color: '#555' },
  nav: { display: 'flex', flexDirection: 'column', padding: '6px 0', flex: 1 },
  navItem: {
    display: 'flex', alignItems: 'center', gap: 8, padding: '9px 14px',
    textDecoration: 'none', color: '#2c2c2c', fontSize: 13,
    borderRadius: 6, margin: '1px 6px', transition: 'background 0.15s',
    cursor: 'pointer'
  },
  navItemActive: {
    background: '#c8e6c9', color: '#1a3d2b', fontWeight: 600
  },
  navItemExpanded: {
    background: '#e8ece8'
  },
  subMenu: { display: 'flex', flexDirection: 'column', gap: 2, paddingLeft: 12, marginBottom: 4 },
  subNavItem: {
    display: 'flex', alignItems: 'center', gap: 8, padding: '7px 14px',
    textDecoration: 'none', color: '#555', fontSize: 13,
    borderRadius: 6, margin: '1px 6px', transition: 'background 0.15s',
    cursor: 'pointer'
  },
  navIcon: { fontSize: 14, width: 18, flexShrink: 0 },
  exitBtn: {
    display: 'flex', alignItems: 'center', gap: 8, padding: '9px 14px',
    background: 'none', border: 'none', color: '#c0392b', fontSize: 13,
    cursor: 'pointer', margin: '1px 6px', borderRadius: 6, marginTop: 'auto',
    fontFamily: 'inherit', fontWeight: 600
  }
};
