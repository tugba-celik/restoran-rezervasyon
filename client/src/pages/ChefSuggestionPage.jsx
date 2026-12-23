import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../services/api';

const STARTER_CATS = ['Başlangıçlar', 'Ara Sıcaklar', 'Mezeler', 'Salatalar'];
const MAIN_CATS = ['Ana Yemekler', 'Burgerler', 'Makarnalar', 'Pizza & Pideler'];
const EXTRA_CATS = ['Tatlılar', 'Soft İçecekler', 'İmza Kokteyller', 'Klasik Kokteyller'];

function pickRandom(pool, excludeIds = []) {
  const candidates = pool.filter((item) => !excludeIds.includes(item.id));
  const source = candidates.length > 0 ? candidates : pool;
  if (source.length === 0) return null;
  return source[Math.floor(Math.random() * source.length)];
}

function formatPrice(value) {
  return Number(value || 0).toLocaleString('tr-TR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

export default function ChefSuggestionPage() {
  const [allItems, setAllItems] = useState([]);
  const [suggestion, setSuggestion] = useState({ starter: null, main: null, extra: null });
  const [maxBudget, setMaxBudget] = useState('');
  const [budgetNote, setBudgetNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  function getPools(items) {
    const starters = items.filter((i) => STARTER_CATS.includes(i.category));
    const mains = items.filter((i) => MAIN_CATS.includes(i.category));
    const extras = items.filter((i) => EXTRA_CATS.includes(i.category));

    return {
      starter: starters.length > 0 ? starters : items,
      main: mains.length > 0 ? mains : items,
      extra: extras.length > 0 ? extras : items
    };
  }

  function generateFullMenu(items, budgetInput = maxBudget) {
    const pools = getPools(items);
    const limit = Number(budgetInput);

    if (!budgetInput || Number.isNaN(limit) || limit <= 0) {
      setBudgetNote('');
      const starter = pickRandom(pools.starter);
      const usedIds = starter ? [starter.id] : [];
      const main = pickRandom(pools.main, usedIds);
      if (main) usedIds.push(main.id);
      const extra = pickRandom(pools.extra, usedIds);
      setSuggestion({ starter, main, extra });
      return;
    }

    // Bütçeye uygun kombinasyon ara
    const validCombos = [];
    for (const s of pools.starter) {
      for (const m of pools.main) {
        if (m.id === s.id) continue;
        const sm = Number(s.price || 0) + Number(m.price || 0);
        if (sm > limit) continue;
        for (const e of pools.extra) {
          if (e.id === s.id || e.id === m.id) continue;
          if (sm + Number(e.price || 0) <= limit) {
            validCombos.push({ starter: s, main: m, extra: e });
          }
        }
      }
    }

    if (validCombos.length > 0) {
      setBudgetNote('');
      const chosen = validCombos[Math.floor(Math.random() * validCombos.length)];
      setSuggestion(chosen);
    } else {
      const minS = Math.min(...pools.starter.map((i) => Number(i.price || 0)));
      const minM = Math.min(...pools.main.map((i) => Number(i.price || 0)));
      const minE = Math.min(...pools.extra.map((i) => Number(i.price || 0)));
      setBudgetNote(`Bu bütçeye uygun 3'lü menü yok (en az ${formatPrice(minS + minM + minE)} ₺).`);
    }
  }

  function rerollOne(slot) {
    const pools = getPools(allItems);
    const currentIds = [suggestion.starter?.id, suggestion.main?.id, suggestion.extra?.id].filter(Boolean);
    const limit = Number(maxBudget);

    let pool = pools[slot];
    if (maxBudget && !Number.isNaN(limit) && limit > 0) {
      const otherTotal = ['starter', 'main', 'extra']
        .filter((k) => k !== slot)
        .reduce((sum, k) => sum + Number(suggestion[k]?.price || 0), 0);
      const affordable = pool.filter((item) => otherTotal + Number(item.price || 0) <= limit);
      if (affordable.length > 0) pool = affordable;
    }

    const nextItem = pickRandom(pool, currentIds);
    if (nextItem) {
      setSuggestion((prev) => ({ ...prev, [slot]: nextItem }));
    }
  }

  function handleBudgetSubmit(e) {
    e.preventDefault();
    generateFullMenu(allItems, maxBudget);
  }

  useEffect(() => {
    async function loadAllMenu() {
      try {
        const first = await apiRequest('/menu?page=1&limit=50');
        let list = Array.isArray(first) ? first : (first.items || []);
        const totalPages = first.totalPages || 1;

        for (let p = 2; p <= totalPages; p++) {
          const next = await apiRequest(`/menu?page=${p}&limit=50`);
          const nextItems = Array.isArray(next) ? next : (next.items || []);
          list = list.concat(nextItems);
        }

        setAllItems(list);
        generateFullMenu(list, '');
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadAllMenu();
  }, []);

  const courses = [
    { key: 'starter', step: '1. Başlangıç', item: suggestion.starter },
    { key: 'main', step: '2. Ana Yemek', item: suggestion.main },
    { key: 'extra', step: '3. Tatlı & İçecek', item: suggestion.extra }
  ];

  const totalPrice = courses.reduce(
    (sum, c) => sum + (c.item ? Number(c.item.price || 0) : 0),
    0
  );

  return (
    <section className="chef-page">
      <div className="chef-header card">
        <span className="chef-eyebrow">BUGÜN NE YESEM?</span>
        <h1>Şefin Tavsiyesi</h1>
        <p className="chef-subtitle">
          Sizin için özenle seçtiğimiz uyumlu sofra önerileri..
        </p>

        <div className="chef-header-actions">
          <button
            type="button"
            className="btn-new-reservation"
            onClick={() => generateFullMenu(allItems)}
            disabled={loading || allItems.length === 0}
          >
            Yeni Öneri Getir
          </button>
          <Link to="/menu" className="btn btn-secondary">
            Tüm Menüyü İncele
          </Link>
        </div>

        <form className="chef-budget-bar" onSubmit={handleBudgetSubmit}>
          <input
            type="number"
            min="0"
            step="50"
            placeholder="Max fiyat seç (₺)"
            value={maxBudget}
            onChange={(e) => setMaxBudget(e.target.value)}
          />
          <button type="submit" className="chef-budget-btn" disabled={loading || allItems.length === 0}>
            Menü Bul
          </button>
        </form>
        {budgetNote && <p className="chef-budget-warning">{budgetNote}</p>}
      </div>

      {error && <div className="alert-error">{error}</div>}
      {loading && <div className="card">Şefin önerisi hazırlanıyor...</div>}

      {!loading && !error && allItems.length > 0 && (
        <>
          <div className="chef-grid">
            {courses.map(({ key, step, item }) => (
              <article key={key} className="chef-card">
                <div className="chef-card-top">
                  <span className="chef-step-badge">{step}</span>
                  {item?.category && (
                    <span className="chef-category-tag">{item.category}</span>
                  )}
                </div>

                {item?.image_url && (
                  <img
                    src={item.image_url}
                    alt={item.name}
                    className="chef-card-img"
                  />
                )}

                <div className="chef-card-body">
                  <h3>{item ? item.name : 'Ürün bulunamadı'}</h3>
                  {item?.description && (
                    <p className="chef-card-desc">{item.description}</p>
                  )}
                </div>

                <div className="chef-card-footer">
                  <strong className="chef-price">
                    {item ? `${formatPrice(item.price)} ₺` : '-'}
                  </strong>
                  <button
                    type="button"
                    className="chef-reroll-btn"
                    onClick={() => rerollOne(key)}
                  >
                    Sadece Bunu Değiştir
                  </button>
                </div>
              </article>
            ))}
          </div>

          <div className="chef-summary card">
            <div>
              <span className="chef-summary-label">Sofra Tutarı (1 Kişilik)</span>
              <strong className="chef-summary-total">{formatPrice(totalPrice)} ₺</strong>
            </div>
            <Link to="/reservations/new" className="btn-new-reservation">
              Rezervasyon Oluştur
            </Link>
          </div>
        </>
      )}
    </section>
  );
}
