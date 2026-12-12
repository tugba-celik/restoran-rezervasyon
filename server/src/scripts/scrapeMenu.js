require('dotenv').config();
const cheerio = require('cheerio');
const robotsParser = require('robots-parser');
const { sequelize, MenuItem } = require('../models');

const BASE_URL = 'https://zest1881.com';
const ROBOTS_URL = `${BASE_URL}/robots.txt`;
const MENU_URL = `${BASE_URL}/menu`;
const USER_AGENT = 'RestoranProjeBot/1.0';

async function checkRobotsPermission() {
  const response = await fetch(ROBOTS_URL, {
    headers: { 'User-Agent': USER_AGENT }
  });

  if (!response.ok) {
    throw new Error(`robots.txt okunamadi (Durum: ${response.status})`);
  }

  const robotsTxt = await response.text();
  const robots = robotsParser(ROBOTS_URL, robotsTxt);
  return robots.isAllowed(MENU_URL, USER_AGENT);
}

async function scrapeAndSaveMenu() {
  try {
    console.log('1. robots.txt kontrol ediliyor...');
    const allowed = await checkRobotsPermission();

    if (!allowed) {
      console.log('robots.txt bu sayfadan veri cekmeye izin vermiyor. Islem durduruldu.');
      return;
    }
    console.log('robots.txt izni onaylandi.');

    console.log('2. Menu sayfasi indiriliyor...');
    const pageRes = await fetch(MENU_URL, {
      headers: { 'User-Agent': USER_AGENT }
    });

    if (!pageRes.ok) {
      throw new Error(`Sayfa indirilemedi (Durum: ${pageRes.status})`);
    }

    const html = await pageRes.text();
    const $ = cheerio.load(html);

    let menuData = null;

    // HTML icindeki JSON-LD script etiketlerini tara ve @type: "Menu" blogunu bul
    $('script[type="application/ld+json"]').each((_, el) => {
      try {
        const parsed = JSON.parse($(el).html());
        const nodes = Array.isArray(parsed['@graph']) ? parsed['@graph'] : [parsed];
        const found = nodes.find((item) => item && item['@type'] === 'Menu');
        if (found) menuData = found;
      } catch (err) {
        // Baska bir JSON blogu hataliysa atla
      }
    });

    if (!menuData || !Array.isArray(menuData.hasMenuSection)) {
      throw new Error('Sayfada uygun menu verisi bulunamadi.');
    }

    await sequelize.authenticate();
    await sequelize.sync();

    let addedCount = 0;
    let skippedCount = 0;

    for (const section of menuData.hasMenuSection) {
      const category = section.name || 'Diger';
      const items = section.hasMenuItem || [];

      for (const item of items) {
        const name = item.name ? item.name.trim() : null;
        const rawPrice = item.offers && item.offers.price ? parseFloat(item.offers.price) : 0;

        if (!name || Number.isNaN(rawPrice)) continue;

        const [, created] = await MenuItem.findOrCreate({
          where: { name },
          defaults: {
            category,
            price: rawPrice,
            description: item.description ? item.description.trim() : null,
            image_url: item.image || null
          }
        });

        if (created) addedCount++;
        else skippedCount++;
      }
    }

    console.log(`Islem tamamlandi. Eklenen: ${addedCount}, Zaten var olan: ${skippedCount}`);
  } catch (error) {
    console.error('Scraping hatasi:', error.message);
  } finally {
    await sequelize.close();
  }
}

scrapeAndSaveMenu();