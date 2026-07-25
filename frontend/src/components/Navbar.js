import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav style={styles.nav}>
      <div className="container" style={styles.inner}>
        <Link to="/" style={styles.logo}>TaskFlow</Link>
        <div style={styles.right}>
          {user && (
            <>
              <div style={styles.avatar(user.avatarColor)}>{user.name.charAt(0).toUpperCase()}</div>
              <span style={styles.name}>{user.name}</span>
              <button className="btn btn-secondary" onClick={handleLogout}>Log out</button>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}

const styles = {
  nav: { background: 'white', borderBottom: '1px solid #e2e8f0', padding: '14px 0' },
  inner: { display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
  logo: { fontSize: 20, fontWeight: 800, color: '#4f46e5' },
  right: { display: 'flex', alignItems: 'center', gap: 12 },
  name: { fontWeight: 600, fontSize: 14 },
  avatar: (color) => ({
    width: 32,
    height: 32,
    borderRadius: '50%',
    background: color || '#4f46e5',
    color: 'white',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: 700,
    fontSize: 13,
  }),
};
