import { useEffect, useState } from 'react';
import { apiRequest } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function TablesPage() {
  const { user } = useAuth();
  const [tables, setTables] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [newTable, setNewTable] = useState({ table_number: '', capacity: '', location: '' });

  async function loadTables() {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/tables');
      setTables(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTables();
  }, []);

  async function handleAddTable(e) {
    e.preventDefault();
    setError('');
    try {
      await apiRequest('/tables', {
        method: 'POST',
        body: JSON.stringify({
          ...newTable,
          capacity: parseInt(newTable.capacity, 10)
        })
      });
      setNewTable({ table_number: '', capacity: '', location: '' });
      loadTables();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('Bu masayı silmek istiyor musunuz?')) return;
    try {
      await apiRequest(`/tables/${id}`, { method: 'DELETE' });
      loadTables();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section>
      <div className="page-header">
        <h1>Masalar</h1>
      </div>

      {error && <div className="alert-error">{error}</div>}

      {user?.role === 'admin' && (
        <article className="card">
          <h2 style={{ marginBottom: '0.8rem' }}>Yeni Masa Ekle</h2>
          <form onSubmit={handleAddTable} className="filter-bar">
            <input
              type="text"
              placeholder="Masa No (1, 2, 3...)"
              value={newTable.table_number}
              onChange={(e) => setNewTable({ ...newTable, table_number: e.target.value })}
              required
            />
            <input
              type="number"
              min="1"
              max="20"
              placeholder="Kapasite"
              value={newTable.capacity}
              onChange={(e) => setNewTable({ ...newTable, capacity: e.target.value })}
              required
            />
            <input
              type="text"
              placeholder="Konum (İç Mekan, Teras...)"
              value={newTable.location}
              onChange={(e) => setNewTable({ ...newTable, location: e.target.value })}
              required
            />
            <button type="submit" className="btn">Masa Ekle</button>
          </form>
        </article>
      )}

      {loading ? (
        <p>Masalar yükleniyor...</p>
      ) : (
        <div className="grid-cards">
          {[...tables].sort((a, b) => Number(a.table_number) - Number(b.table_number)).map((t) => (
            <article key={t.id} className="card">
              <h3>Masa {t.table_number}</h3>
              <p>Kapasite: {t.capacity} kişilik</p>
              <p>Konum: {t.location}</p>
              <p style={{ marginBottom: '0.6rem' }}>
                Durum: {t.is_active ? 'Aktif' : 'Pasif'}
              </p>
              {user?.role === 'admin' && (
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => handleDelete(t.id)}
                >
                  Sil
                </button>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}