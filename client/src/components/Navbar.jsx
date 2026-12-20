import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <header className="site-header">
      <div className="nav-container">
        <Link to="/" className="brand">Hayat Lokantası</Link>

        <nav className="nav-links" aria-label="Ana menü">
          <NavLink to="/" end>Ana Sayfa</NavLink>
          <NavLink to="/menu">Menü</NavLink>
          <NavLink to="/sefin-onerisi">Şefin Tavsiyesi</NavLink>

          {user && <NavLink to="/reservations">Rezervasyonlar</NavLink>}
          {user?.role === 'admin' && <NavLink to="/tables">Masa Yönetimi</NavLink>}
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
              <Link to="/login" className="nav-login-link">Giriş Yap</Link>
              <Link to="/register" className="nav-btn-gold">Kayıt Ol</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
