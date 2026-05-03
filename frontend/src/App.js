// frontend/src/App.js
import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Sidebar from './components/Sidebar';
import Login from './pages/Login';
import ModulePage from './pages/ModulePage';
import Reports from './pages/Reports';
import BackupRestore from './pages/BackupRestore';
import UserManagement from './pages/UserManagement';

function Layout({ children }) {
  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar />
      <main style={{ flex: 1, overflowY: 'auto', background: '#fff' }}>
        {children}
      </main>
    </div>
  );
}

function ProtectedRoute({ children, adminOnly = false }) {
  const { user, loading, isAdmin } = useAuth();
  if (loading) return <div style={{ padding: 40, textAlign: 'center' }}>Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (adminOnly && !isAdmin) return <Navigate to="/" replace />;
  return children;
}

function AppRoutes() {
  const { user, loading } = useAuth();
  if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', fontFamily: 'sans-serif', color: '#666' }}>Loading KVK System...</div>;

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />

      <Route path="/" element={<ProtectedRoute><Layout><Navigate to="/visitor-farmers" replace /></Layout></ProtectedRoute>} />

      <Route path="/visitor-farmers" element={
        <ProtectedRoute><Layout>
          <ModulePage title="Visitor Farmers" module="visitor_farmers" showSeason={true} showActivityType={true} />
        </Layout></ProtectedRoute>
      } />

      <Route path="/on-farm-testing" element={<Navigate to="/on-farm-testing/agronomy" replace />} />

      <Route path="/on-farm-testing/agronomy" element={
        <ProtectedRoute><Layout>
          <ModulePage title="OFT - Agronomy" module="on_farm_testing" showSeason={true} showActivityType={true} fixedDepartment="Agronomy" />
        </Layout></ProtectedRoute>
      } />

      <Route path="/on-farm-testing/horticulture" element={
        <ProtectedRoute><Layout>
          <ModulePage title="OFT - Horticulture" module="on_farm_testing" showSeason={true} showActivityType={true} fixedDepartment="Horticulture" />
        </Layout></ProtectedRoute>
      } />

      <Route path="/front-line-demonstrations" element={
        <ProtectedRoute><Layout>
          <ModulePage title="Front Line Demonstrations (FLD)" module="front_line_demonstrations" showSeason={false} showActivityType={false} />
        </Layout></ProtectedRoute>
      } />

      <Route path="/training-programmes" element={
        <ProtectedRoute><Layout>
          <ModulePage title="Training Programmes" module="training_programmes" showSeason={false} showActivityType={false} />
        </Layout></ProtectedRoute>
      } />

      <Route path="/vocational-training" element={
        <ProtectedRoute><Layout>
          <ModulePage title="Vocational Training Programmes" module="vocational_training" showSeason={false} showActivityType={false} />
        </Layout></ProtectedRoute>
      } />

      <Route path="/extension-activities" element={
        <ProtectedRoute><Layout>
          <ModulePage title="Extension Activities" module="extension_activities" showSeason={false} showActivityType={true} />
        </Layout></ProtectedRoute>
      } />

      <Route path="/other-extension" element={
        <ProtectedRoute><Layout>
          <ModulePage title="Other Extension Activities" module="other_extension" showSeason={false} showActivityType={true} />
        </Layout></ProtectedRoute>
      } />

      <Route path="/reports" element={
        <ProtectedRoute><Layout><Reports /></Layout></ProtectedRoute>
      } />

      <Route path="/backup" element={
        <ProtectedRoute adminOnly><Layout><BackupRestore /></Layout></ProtectedRoute>
      } />

      <Route path="/users" element={
        <ProtectedRoute adminOnly><Layout><UserManagement /></Layout></ProtectedRoute>
      } />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
