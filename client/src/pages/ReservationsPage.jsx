import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../services/api';
import { useAuth } from '../context/AuthContext';

const STATUS_LABELS = {
  pending: 'Beklemede',
  confirmed: 'Onaylandı',
  cancelled: 'İptal Edildi'
};

export default function ReservationsPage() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [date, setDate] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadReservations() {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ page, limit: 8 });
      if (search.trim()) params.append('search', search.trim());
      if (status) params.append('status', status);
      if (date) params.append('date', date);

      const data = await apiRequest(`/reservations?${params.toString()}`);
      setItems(data.items);
      setTotalPages(data.totalPages || 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadReservations();
  }, [page, status, date]);

  function handleSearchSubmit(e) {
    e.preventDefault();
    setPage(1);
    loadReservations();
  }

  async function handleStatusChange(id, newStatus) {
    try {
      await apiRequest(`/reservations/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: newStatus })
      });
      loadReservations();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('Bu rezervasyonu silmek istiyor musunuz?')) return;
    try {
      await apiRequest(`/reservations/${id}`, { method: 'DELETE' });
      loadReservations();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section>
      <div className="page-header">
        <h1>Rezervasyonlar</h1>
      </div>
      <div className="new-reservation-bar">
        <Link to="/reservations/new" className="btn-new-reservation">
          + Yeni Rezervasyon Oluştur
        </Link>
      </div>


      {error && <div className="alert-error">{error}</div>}

      <form onSubmit={handleSearchSubmit} className="filter-bar">
        <input
          type="text"
          placeholder="Masa, müşteri veya not ara..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Tüm Durumlar</option>
          <option value="pending">Beklemede</option>
          <option value="confirmed">Onaylandı</option>
          <option value="cancelled">İptal Edildi</option>
        </select>
        <input
          type="date"
          value={date}
          onChange={(e) => {
            setDate(e.target.value);
            setPage(1);
          }}
        />
        <button type="submit" className="btn">Ara</button>
      </form>

      {loading ? (
        <p>Rezervasyonlar yükleniyor...</p>
      ) : items.length === 0 ? (
        <div className="card">
          <p>Henüz kayıtlı rezervasyon bulunamadı.</p>
        </div>
      ) : (
        <div className="card table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Tarih</th>
                <th>Saat</th>
                <th>Masa</th>
                {user?.role === 'admin' && <th>Müşteri</th>}
                <th>Kişi</th>
                <th>Durum</th>
                <th>İşlemler</th>
              </tr>
            </thead>
            <tbody>
              {items.map((r) => (
                <tr key={r.id}>
                  <td>{r.reservation_date?.split('-').reverse().join('.')}</td>
                  <td>{r.time_slot}</td>
                  <td>{r.Table ? `${r.Table.table_number} (${r.Table.location})` : '-'}</td>
                  {user?.role === 'admin' && <td>{r.User?.name || '-'}</td>}
                  <td>{r.guest_count}</td>
                  <td>
                    <span className={`status-badge status-${r.status}`}>
                      {STATUS_LABELS[r.status] || r.status}
                    </span>
                  </td>
                  <td>
                    <div className="actions-row">
                      <Link to={`/reservations/${r.id}`} className="btn btn-secondary btn-sm">
                        Detay
                      </Link>
                      <Link to={`/reservations/${r.id}/edit`} className="btn btn-sm">
                        Düzenle
                      </Link>
                      {user?.role === 'admin' && r.status === 'pending' && (
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => handleStatusChange(r.id, 'confirmed')}
                        >
                          Onayla
                        </button>
                      )}
                      {r.status !== 'cancelled' && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleStatusChange(r.id, 'cancelled')}
                        >
                          İptal Et
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDelete(r.id)}
                      >
                        Sil
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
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