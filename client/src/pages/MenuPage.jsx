import { useEffect, useState } from 'react';
import { apiRequest } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function MenuPage() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  // Admin yeni yemek ekleme formu
  const [newItem, setNewItem] = useState({ name: '', category: '', price: '', description: '' });

  async function loadCategories() {
    try {
      const data = await apiRequest('/menu/categories');
      setCategories(data);
    } catch {
    }
  }

  async function loadMenu() {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ page, limit: 12 });
      if (search.trim()) params.append('search', search.trim());
      if (category) params.append('category', category);

      const data = await apiRequest(`/menu?${params.toString()}`);
      setItems(data.items);
      setTotalPages(data.totalPages || 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCategories();
  }, []);

  useEffect(() => {
    loadMenu();
  }, [page, category]);

  function handleSearchSubmit(e) {
    e.preventDefault();
    setPage(1);
    loadMenu();
  }

  async function handleAddItem(e) {
    e.preventDefault();
    setError('');
    try {
      await apiRequest('/menu', {
        method: 'POST',
        body: JSON.stringify({
          ...newItem,
          price: parseFloat(newItem.price)
        })
      });
      setNewItem({ name: '', category: '', price: '', description: '' });
      loadCategories();
      loadMenu();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('Bu menü öğesini silmek istiyor musunuz?')) return;
    try {
      await apiRequest(`/menu/${id}`, { method: 'DELETE' });
      loadMenu();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section>
      <div className="page-header">
        <h1>Menü</h1>
      </div>

      {error && <div className="alert-error">{error}</div>}

      {user?.role === 'admin' && (
        <article className="card">
          <h2 style={{ marginBottom: '0.8rem' }}>Yeni Menü Öğesi Ekle</h2>
          <form onSubmit={handleAddItem} className="filter-bar">
            <input
              type="text"
              placeholder="Yemek adı"
              value={newItem.name}
              onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
              required
            />
            <input
              type="text"
              placeholder="Kategori"
              value={newItem.category}
              onChange={(e) => setNewItem({ ...newItem, category: e.target.value })}
              required
            />
            <input
              type="number"
              step="0.01"
              placeholder="Fiyat (TL)"
              value={newItem.price}
              onChange={(e) => setNewItem({ ...newItem, price: e.target.value })}
              required
            />
            <input
              type="text"
              placeholder="Açıklama (isteğe bağlı)"
              value={newItem.description}
              onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
            />
            <button type="submit" className="btn">Ekle</button>
          </form>
        </article>
      )}

      <form onSubmit={handleSearchSubmit} className="filter-bar">
        <input
          type="text"
          placeholder="Yemek ara..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Tüm Kategoriler</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>
        <button type="submit" className="btn">Ara</button>
      </form>

      {loading ? (
        <p>Menü yükleniyor...</p>
      ) : items.length === 0 ? (
        <p>Aramanıza uygun yemek bulunamadı.</p>
      ) : (
        <div className="grid-cards">
          {items.map((item) => (
            <article key={item.id} className="card">
                {item.image_url && (
                 <img
                 src={item.image_url}
                 alt={item.name}
                 className="menu-card-img"
                 loading="lazy"
                 />
                )}
              <small style={{ color: '#8c3b2b', fontWeight: 600 }}>{item.category}</small>
              <h3 style={{ margin: '0.25rem 0' }}>{item.name}</h3>
              {item.description && (
                <p style={{ fontSize: '0.88rem', color: '#555', marginBottom: '0.6rem' }}>
                  {item.description}
                </p>
              )}
              <div className="actions-row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                <strong>{Number(item.price).toFixed(2)} TL</strong>
                {user?.role === 'admin' && (
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => handleDelete(item.id)}
                  >
                    Sil
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      <div className="pagination">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          disabled={page <= 1}
          onClick={() => setPage((p) => p - 1)}
        >
          Önceki
        </button>
        <span>Sayfa {page} / {totalPages}</span>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          disabled={page >= totalPages}
          onClick={() => setPage((p) => p + 1)}
        >
          Sonraki
        </button>
      </div>
    </section>
  );
}