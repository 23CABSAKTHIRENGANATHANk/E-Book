import React from 'react';
import { BrowserRouter as Router, Routes, Route, NavLink, useNavigate } from 'react-router-dom';
import Library from './Library';
import AdminPanel from './AdminPanel';
import LoginPage from './LoginPage';
import Scan from './Scan';
import Records from './Records';
import { ShieldCheck, BookOpen, Shield, ScanFace, LogOut, Camera, ClipboardList } from 'lucide-react';

function Nav() {
  const navigate = useNavigate();
  const user = sessionStorage.getItem('lexivault_user');

  const logout = () => {
    sessionStorage.removeItem('lexivault_user');
    navigate('/login');
  };

  return (
    <nav>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginRight: 'auto', fontWeight: '900', fontSize: '1.4rem', color: '#fff' }}>
        <div style={{ background: 'linear-gradient(135deg, #f59e0b, #d97706)', padding: '8px', borderRadius: '12px', display: 'flex' }}>
          <ScanFace color="#fff" size={22} strokeWidth={2.5} />
        </div>
        LexiVault
      </div>

      {user && <>
        <NavLink to="/library" className={({ isActive }) => isActive ? 'active' : ''}>
          <BookOpen size={16} /> Library
        </NavLink>
        <NavLink to="/scan" className={({ isActive }) => isActive ? 'active' : ''}>
          <Camera size={16} /> Scanner
        </NavLink>
        <NavLink to="/records" className={({ isActive }) => isActive ? 'active' : ''}>
          <ClipboardList size={16} /> Records
        </NavLink>
        <NavLink to="/admin" className={({ isActive }) => isActive ? 'active' : ''}>
          <Shield size={16} /> Admin
        </NavLink>
        <div style={{
          display: 'flex', alignItems: 'center', gap: '8px', padding: '6px 14px',
          borderRadius: '20px', background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.2)'
        }}>
          <ShieldCheck size={16} color="#f59e0b" />
          <span style={{ fontSize: '0.85rem', fontWeight: '700', color: '#f59e0b' }}>{user}</span>
          <button onClick={logout} title="Logout" style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '2px', color: 'var(--text-muted)', display: 'flex' }}>
            <LogOut size={15} />
          </button>
        </div>
      </>}

      {!user && (
        <NavLink to="/login" className={({ isActive }) => isActive ? 'active' : ''}>
          Login
        </NavLink>
      )}
    </nav>
  );
}

function App() {
  return (
    <Router>
      <Nav />
      <div className="container">
        <Routes>
          <Route path="/" element={<LoginPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/library" element={<Library />} />
          <Route path="/scan" element={<Scan />} />
          <Route path="/records" element={<Records />} />
          <Route path="/admin" element={<AdminPanel />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
