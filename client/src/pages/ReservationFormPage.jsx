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

  const byNumbers = (nums) =>
    nums
      .map((n) => tables.find((t) => String(t.table_number) === String(n)))
      .filter(Boolean);

  const PLANNED_NUMBERS = new Set([
    '1', '2', '3', '4', '5', '6', '7', '8', '9', '10',
    '11', '12', '13', '14', '15', '16', '17', '18', '19', '20',
    '21', '22', '23', '24', '25', '26', '27', '28'
  ]);

  const extraInZone = (location) =>
    tables
      .filter((t) => t.location === location && !PLANNED_NUMBERS.has(String(t.table_number)))
      .sort((a, b) => Number(a.table_number) - Number(b.table_number));

  const indoorExtras = extraInZone('İç Mekan');

  const renderChairs = (capacity, isVertical) => {
    const perSide = capacity <= 2 ? 1 : Math.min(Math.floor(capacity / 2), 5);
    const dots = Array.from({ length: perSide }, (_, idx) => <i key={idx} />);
    if (isVertical) {
      return (
        <>
          <span className="chair-col chair-left">{dots}</span>
          <span className="chair-col chair-right">{dots}</span>
        </>
      );
    }
    return (
      <>
        <span className="chair-row chair-top">{dots}</span>
        <span className="chair-row chair-bottom">{dots}</span>
      </>
    );
  };

  const renderTable = (t, extraClass = '') => {
    const isOccupied = occupiedIds.includes(t.id);
    const isSelected = String(form.table_id) === String(t.id);
    const isVertical = extraClass.includes('table-vertical');
    const sizeClass =
      t.capacity >= 10
        ? 'table-xl'
        : t.capacity >= 8
          ? 'table-lg'
          : t.capacity >= 6
            ? 'table-md'
            : t.capacity <= 2
              ? 'table-xsm'
              : 'table-sm';

    return (
      <button
        key={t.id}
        type="button"
        disabled={isOccupied}
        className={`plan-table ${sizeClass} ${extraClass} ${isSelected ? 'selected' : ''} ${isOccupied ? 'occupied' : ''}`}
        onClick={() =>
          setForm((prev) => ({
            ...prev,
            table_id: String(prev.table_id) === String(t.id) ? '' : t.id
          }))
        }
      >
        {renderChairs(t.capacity, isVertical)}
        <strong>M{t.table_number}</strong>
        <span>{isOccupied ? 'Dolu' : `${t.capacity} kişi`}</span>
      </button>
    );
  };

  const gardenLeft = tables.find((t) => String(t.table_number) === '20');
  const gardenLeftSecond = tables.find((t) => String(t.table_number) === '28');

  return (
    <section className="card reservation-form-card">
      <div className="page-header">
        <h1>{isEdit ? 'Rezervasyonu Düzenle' : 'Yeni Rezervasyon Oluştur'}</h1>
      </div>

      {error && <div className="alert-error">{error}</div>}

      <form onSubmit={handleSubmit} className="reservation-split">
        <div className="reservation-left">
          <div className="plan-top-bar">
            <label style={{ fontWeight: 600, fontSize: '0.92rem' }}>Masa Seçimi (Restoran Krokisi)</label>
            <div className="plan-legend">
              <span><i className="legend-dot dot-available" />Müsait</span>
              <span><i className="legend-dot dot-selected" />Seçili</span>
              <span><i className="legend-dot dot-occupied" />Dolu</span>
            </div>
          </div>

          <p className="plan-scroll-hint">← Krokiyi sağa-sola kaydırabilirsiniz →</p>
          <div className="plan-scroll-box">
            <div className="plan-wrapper">
              <div className="plan-kitchen">
                <span>MUTFAK</span>
              </div>

              <div className="plan-window-wall">PENCERE CEPHESİ</div>

              <div className="plan-zone zone-window">
                <span className="zone-tag">Pencere Kenarı</span>
                <div className="zone-window-row">
                  {byNumbers(['7', '3', '24', '4', '8']).concat(extraInZone('Pencere Kenarı')).map((t) => renderTable(t))}
                </div>
              </div>

              <div className="plan-zone zone-indoor">
                <span className="zone-tag">İç Mekan</span>

                <div className="indoor-columns">
                  <div className="indoor-col indoor-col-left">
                    <div className="indoor-group">
                      {byNumbers(['18', '26']).map((t) => renderTable(t))}
                    </div>
                    <div className="indoor-group">
                      {byNumbers(['21', '23']).map((t) => renderTable(t))}
                    </div>
                  </div>

                  <div className="indoor-col indoor-col-center">
                    {byNumbers(['1', '2', '14', '25']).map((t) => renderTable(t))}
                  </div>

                  <div className="indoor-col indoor-col-right">
                    <div className="indoor-group">
                      {byNumbers(['13', '22']).map((t) => renderTable(t))}
                    </div>
                    <div className="indoor-group">
                      {byNumbers(['5', '6']).map((t) => renderTable(t))}
                    </div>
                  </div>
                </div>

                {indoorExtras.length > 0 && (
                  <div className="indoor-extra">
                    {indoorExtras.map((t) => renderTable(t))}
                  </div>
                )}

                <div className="plan-entrance">GİRİŞ</div>
                <div className="plan-door door-left" title="Mutfak Geçişi" />
                <div className="plan-door door-right" title="Teras Geçişi" />
              </div>

              <div className="plan-zone zone-terrace">
                <span className="zone-tag">Teras</span>
                <div className="zone-terrace-col">
                  {byNumbers(['9', '10', '15', '16', '19']).concat(extraInZone('Teras')).map((t) => renderTable(t))}
                </div>
              </div>

              <div className="plan-zone zone-garden">
                <span className="zone-tag">Bahçe</span>
                <div className="zone-garden-row">
                  <div className="garden-left-group">
                    {gardenLeft && renderTable(gardenLeft, 'table-vertical')}
                    {gardenLeftSecond && renderTable(gardenLeftSecond, 'table-vertical-md')}
                  </div>

                  <div className="garden-walkway" aria-hidden="true">
                    <div className="plant-col">
                      <span className="plant-2" />
                      <span className="plant-2" />
                      <span className="plant-1" />
                    </div>
                    <div className="plant-col">
                      <span className="plant-2" />
                      <span className="plant-2" />
                      <span className="plant-1" />
                    </div>
                  </div>

                  <div className="garden-right">
                    {byNumbers(['11', '17', '12', '27']).concat(extraInZone('Bahçe')).map((t) => renderTable(t))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="reservation-right">
          <div className="form-row-2">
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
          </div>

          <div className={`selected-table-box ${selectedTable ? 'has-selection' : ''}`}>
            {selectedTable ? (
              <>
                <strong>Seçili Masa: M{selectedTable.table_number}</strong>
                <span>{selectedTable.location} · En fazla {selectedTable.capacity} kişi</span>
              </>
            ) : (
              <span>Sağdaki krokiden dilediğiniz masayı seçin.</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="guest_count">Kişi Sayısı</label>
            <input
              id="guest_count"
              type="number"
              min="1"
              max={selectedTable ? selectedTable.capacity : 10}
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
              rows="4"
              placeholder="Doğum günü, çocuk sandalyesi, alerji vb."
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </div>

          <div className="reservation-actions">
            <button type="submit" className="btn-new-reservation" disabled={submitting}>
              {submitting ? 'Kaydediliyor...' : isEdit ? 'Güncelle' : 'Rezervasyon Yap'}
            </button>
            <Link to="/reservations" className="btn btn-secondary">Vazgeç</Link>
          </div>
        </div>
      </form>
    </section>
  );
}
