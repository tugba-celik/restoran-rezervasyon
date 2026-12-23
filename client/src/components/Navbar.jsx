import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  function handleLogout() {
    setMenuOpen(false);
    logout();
    navigate('/login');
  }

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="site-header">
      <div className="nav-container">
        <div className="nav-top-row">
          <Link to="/" className="brand" onClick={closeMenu}>
            Hayat Lokantası
          </Link>

          <button
            type="button"
            className="nav-toggle"
            aria-label="Menüyü aç veya kapat"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? '✕' : '☰'}
          </button>
        </div>

        <div className={`nav-collapse ${menuOpen ? 'open' : ''}`}>
          <nav className="nav-links" aria-label="Ana menü">
            <NavLink to="/" end onClick={closeMenu}>Ana Sayfa</NavLink>
            <NavLink to="/menu" onClick={closeMenu}>Menü</NavLink>
            <NavLink to="/sefin-onerisi" onClick={closeMenu}>Şefin Tavsiyesi</NavLink>

            {user && <NavLink to="/reservations" onClick={closeMenu}>Rezervasyonlar</NavLink>}
            {user?.role === 'admin' && <NavLink to="/tables" onClick={closeMenu}>Masa Yönetimi</NavLink>}
          </nav>

          <div className="nav-auth">
            {user ? (
              <>
                <span className="user-badge">
                  {user.role === 'admin' ? 'Yönetici' : (user.name || user.full_name || user.email)}
                </span>
                <button type="button" onClick={handleLogout} className="nav-btn-outline">
                  Çıkış
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="nav-login-link" onClick={closeMenu}>Giriş Yap</Link>
                <Link to="/register" className="nav-btn-gold" onClick={closeMenu}>Kayıt Ol</Link>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
