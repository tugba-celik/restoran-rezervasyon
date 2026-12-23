import { Link } from 'react-router-dom';

export default function HomePage() {
  return (
    <div className="home-page">
      <section className="hero-section">
        <div className="hero-overlay" />
        <div className="hero-content">
          <span className="hero-eyebrow">GELENEKSEL LEZZET</span>
          <h1 className="hero-title">Hayat Lokantası</h1>
          <div className="hero-divider" />
          <p className="hero-slogan">Hayatın tadı, zamanın yavaşladığı sofralarda..</p>

          <div className="hero-actions">
            <Link to="/reservations/new" className="hero-btn-primary">
              Masa Ayır
            </Link>
            <Link to="/sefin-onerisi" className="hero-btn-secondary">
              Bugün Ne Yesem?
            </Link>
          </div>
        </div>
      </section>

      <div className="home-highlights-band">
        <section className="home-highlights">
          <article className="highlight-card">
            <h3>Özenli Mutfak</h3>
            <p>
              Günlük taze malzemelerle hazırlanan seçkin tabaklar, geleneksel tariflerle modern sunumu buluşturur.
            </p>
          </article>

          <article className="highlight-card">
            <h3>Krokiden Masa Seçimi</h3>
            <p>
              Pencere kenarı, iç mekan, teras veya bahçe alanlarından dilediğiniz masayı canlı kroki üzerinden seçin.
            </p>
          </article>

          <article className="highlight-card">
            <h3>Şefin Tavsiyesi</h3>
            <p>
              Kararsız kaldığınız akşamlarda şefimizin menüden sizin için derlediği uyumlu lezzet kombinasyonlarını keşfedin.
            </p>
          </article>
        </section>
      </div>

    </div>
  );
}
