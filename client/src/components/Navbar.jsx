import { Link, useNavigate } from 'react-router-dom';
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
      <nav className="nav-container" aria-label="Ana Menu">
        <Link to="/" className="brand">Hayat Lokantası</Link>
        <div className="nav-links">
          <Link to="/menu">Menü</Link>
          <Link to="/tables">Masalar</Link>
          {user ? (
            <>
              <Link to="/reservations">Rezervasyonlar</Link>
              <Link to="/reservations/new">Yeni Rezervasyon</Link>
              <span className="user-badge">
                {user.role === 'admin' && 'Yönetici'}
              </span>
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
                Çıkış Yap
              </button>
            </>
          ) : (
            <>
              <Link to="/login">Giriş Yap</Link>
              <Link to="/register">Kayıt Ol</Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}