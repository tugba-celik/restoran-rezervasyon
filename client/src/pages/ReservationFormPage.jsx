import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { apiRequest } from '../services/api';

const TIME_SLOTS = ['12:00', '13:30', '15:00', '16:30', '18:00', '19:30', '21:00'];

export default function ReservationFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [tables, setTables] = useState([]);
  const [occupiedIds, setOccupiedIds] = useState([]);
  const [form, setForm] = useState({
    table_id: '',
    reservation_date: '',
    time_slot: '',
    guest_count: '',
    notes: ''
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    apiRequest('/tables')
      .then((data) => {
        const activeTables = data.filter((t) => t.is_active);
        setTables(activeTables);
      })
      .catch((err) => setError(err.message));

    if (isEdit) {
      apiRequest(`/reservations/${id}`)
        .then((data) => {
          setForm({
            table_id: data.table_id,
            reservation_date: data.reservation_date,
            time_slot: data.time_slot,
            guest_count: data.guest_count,
            notes: data.notes || ''
          });
        })
        .catch((err) => setError(err.message));
    }
  }, [id, isEdit]);

  useEffect(() => {
    if (!form.reservation_date || !form.time_slot) {
      setOccupiedIds([]);
      return;
    }

    const params = new URLSearchParams({
      date: form.reservation_date,
      time_slot: form.time_slot
    });
    if (isEdit) params.append('excludeId', id);

    apiRequest(`/tables/occupied?${params.toString()}`)
      .then((ids) => {
        setOccupiedIds(ids);
        if (ids.includes(Number(form.table_id))) {
          setForm((prev) => ({ ...prev, table_id: '' }));
        }
      })
      .catch(() => setOccupiedIds([]));
  }, [form.reservation_date, form.time_slot, isEdit, id]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.table_id) {
      setError('Lütfen krokiden bir masa seçiniz');
      return;
    }

    setError('');
    setSubmitting(true);

    try {
      const payload = {
        ...form,
        table_id: parseInt(form.table_id, 10),
        guest_count: parseInt(form.guest_count, 10)
      };

      if (isEdit) {
        await apiRequest(`/reservations/${id}`, {
          method: 'PUT',
          body: JSON.stringify(payload)
        });
      } else {
        await apiRequest('/reservations', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
      }
      navigate('/reservations');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  const selectedTable = tables.find((t) => String(t.id) === String(form.table_id));

  return (
    <section className="card" style={{ maxWidth: '680px', margin: '0 auto' }}>
      <h1 style={{ marginBottom: '1rem' }}>
        {isEdit ? 'Rezervasyonu Düzenle' : 'Yeni Rezervasyon Oluştur'}
      </h1>
      {error && <div className="alert-error">{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="reservation_date">Tarih</label>
          <input
            id="reservation_date"
            type="date"
            value={form.reservation_date}
            onChange={(e) => setForm({ ...form, reservation_date: e.target.value })}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="time_slot">Saat</label>
          <select
            id="time_slot"
            value={form.time_slot}
            onChange={(e) => setForm({ ...form, time_slot: e.target.value })}
            required
          >
            <option value="">Saat Seçin</option>
            {TIME_SLOTS.map((slot) => (
              <option key={slot} value={slot}>{slot}</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label>Masa Seçimi (Restoran Krokisi)</label>
          {(() => {
            const sorted = [...tables].sort(
              (a, b) => Number(a.table_number) - Number(b.table_number)
            );
            const renderTable = (t) => {
              const isOccupied = occupiedIds.includes(t.id);
              const isSelected = String(form.table_id) === String(t.id);
              const sizeClass = t.capacity >= 6 ? 'table-lg' : t.capacity <= 2 ? 'table-sm' : 'table-md';
              return (
                <button
                  key={t.id}
                  type="button"
                  disabled={isOccupied}
                  className={`plan-table ${sizeClass} ${isSelected ? 'selected' : ''} ${isOccupied ? 'occupied' : ''}`}
                  onClick={() => setForm({ ...form, table_id: t.id })}
                >
                  <strong>M{t.table_number}</strong>
                  <span>{isOccupied ? 'Dolu' : `${t.capacity} kişi`}</span>
                </button>
              );
            };

            return (
              <div className="plan-wrapper">
                <div className="plan-window-wall">PENCERE CEPHESİ</div>
                <div className="plan-zone zone-window">
                  <span className="zone-tag">Pencere Kenarı</span>
                  <div className="zone-row">
                    {sorted.filter((t) => t.location === 'Pencere Kenarı').map(renderTable)}
                  </div>
                </div>

                <div className="plan-middle">
                  <div className="plan-zone zone-indoor">
                    <div className="zone-header">
                      <span className="zone-tag">İç Mekan</span>
                      <span className="plan-landmark">Mutfak &amp; Bar</span>
                    </div>
                    <div className="zone-grid">
                      {sorted.filter((t) => t.location === 'İç Mekan').map(renderTable)}
                    </div>
                    <div className="plan-entrance">GİRİŞ KAPISI</div>
                  </div>

                  <div className="plan-zone zone-terrace">
                    <span className="zone-tag">Teras</span>
                    <div className="zone-col">
                      {sorted.filter((t) => t.location === 'Teras').map(renderTable)}
                    </div>
                  </div>
                </div>

                <div className="plan-zone zone-garden">
                  <span className="zone-tag">Bahçe</span>
                  <div className="zone-row">
                    {sorted.filter((t) => t.location === 'Bahçe').map(renderTable)}
                  </div>
                </div>
              </div>
            );
          })()}
        </div>

        <div className="form-group">
          <label htmlFor="guest_count">Kişi Sayısı</label>
          <input
            id="guest_count"
            type="number"
            min="1"
            max={selectedTable ? selectedTable.capacity : 8}
            placeholder="Kişi sayısı girin"
            value={form.guest_count}
            onChange={(e) => setForm({ ...form, guest_count: e.target.value })}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="notes">Özel Notlar</label>
          <textarea
            id="notes"
            rows="3"
            placeholder="Pencere kenarı, doğum günü vb."
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
          />
        </div>

        <div className="actions-row">
          <button type="submit" className="btn" disabled={submitting}>
            {submitting ? 'Kaydediliyor...' : isEdit ? 'Güncelle' : 'Rezervasyon Yap'}
          </button>
          <Link to="/reservations" className="btn btn-secondary">Vazgeç</Link>
        </div>
      </form>
    </section>
  );
}