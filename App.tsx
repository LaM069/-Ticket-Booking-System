import React from 'react';
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { AdminPage } from './pages/AdminPage';
import { ShowListPage } from './pages/ShowListPage';
import { BookingPage } from './pages/BookingPage';

const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { role, setRole } = useApp();

  return (
    <div style={{ padding: '16px', fontFamily: 'sans-serif' }}>
      <header style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
        <Link to="/">User View</Link>
        <Link to="/admin">Admin</Link>
        <span>
          Role:{' '}
          <select value={role} onChange={(e) => setRole(e.target.value as any)}>
            <option value="user">User</option>
            <option value="admin">Admin</option>
          </select>
        </span>
      </header>
      {children}
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <AppProvider>
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<ShowListPage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="/booking/:id" element={<BookingPage />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </AppProvider>
  );
};
