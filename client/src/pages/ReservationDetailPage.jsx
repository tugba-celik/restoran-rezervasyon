import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiRequest } from '../services/api';

const STATUS_LABELS = {
  pending: 'Beklemede',
  confirmed: 'Onaylandı',
  cancelled: 'İptal Edildi'
};

export default function ReservationDetailPage() {
  const { id } = useParams();
  const [reservation, setReservation] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest(`/reservations/${id}`)
      .then((data) => setReservation(data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <p>Detay yükleniyor...</p>;
  if (error) return <div className="alert-error">{error}</div>;
  if (!reservation) return <p>Rezervasyon bulunamadı.</p>;

  return (
    <article className="card" style={{ maxWidth: '600px', margin: '0 auto' }}>
      <h1 style={{ marginBottom: '1rem' }}>Rezervasyon #{reservation.id}</h1>
      <p><strong>Müşteri:</strong> {reservation.User?.name} ({reservation.User?.email})</p>
      <p><strong>Masa:</strong> {reservation.Table?.table_number} - {reservation.Table?.location} ({reservation.Table?.capacity} kişilik)</p>
      <p><strong>Tarih:</strong> {reservation.reservation_date}</p>
      <p><strong>Saat:</strong> {reservation.time_slot}</p>
      <p><strong>Kişi Sayısı:</strong> {reservation.guest_count}</p>
      <p style={{ margin: '0.5rem 0' }}>
        <strong>Durum:</strong>{' '}
        <span className={`status-badge status-${reservation.status}`}>
          {STATUS_LABELS[reservation.status] || reservation.status}
        </span>
      </p>
      <p style={{ marginBottom: '1.2rem' }}>
        <strong>Notlar:</strong> {reservation.notes || 'Belirtilmedi'}
      </p>

      <div className="actions-row">
        <Link to={`/reservations/${reservation.id}/edit`} className="btn">Düzenle</Link>
        <Link to="/reservations" className="btn btn-secondary">Listeye Dön</Link>
      </div>
    </article>
  );
}