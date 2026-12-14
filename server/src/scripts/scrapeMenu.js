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

    const cards = $('.product-card');
    if (cards.length === 0) {
      throw new Error('Sayfada menu karti (.product-card) bulunamadi.');
    }

    await sequelize.authenticate();
    await sequelize.sync();

    let addedCount = 0;
    let updatedCount = 0;

    for (const el of cards.toArray()) {
      const card = $(el);
      const name = (card.attr('data-name') || '').trim();
      const category = (card.attr('data-category') || 'Diğer').trim();
      const rawPriceText = (card.attr('data-price') || '0')
        .replace(/[^\d.,]/g, '')
        .replace(/\.(?=\d{3}(?:$|,))/g, '') 
        .replace(',', '.');
      const price = parseFloat(rawPriceText);
      const description = (card.attr('data-desc') || '').trim() || null;
      const image_url = (card.attr('data-image') || '').trim() || null;

      if (!name || Number.isNaN(price)) continue;

      const [record, created] = await MenuItem.findOrCreate({
        where: { name },
        defaults: { category, price, description, image_url }
      });

      if (created) {
        addedCount++;
      } else if ((image_url && !record.image_url) || Number(record.price) < 10) {
        await record.update({ price, image_url: image_url || record.image_url });
        updatedCount++;
      }
    }

    console.log(`Islem tamamlandi. Eklenen: ${addedCount}, Fotografi guncellenen: ${updatedCount}`);
  } catch (error) {
    console.error('Scraping hatasi:', error.message);
  } finally {
    await sequelize.close();
  }
}

scrapeAndSaveMenu();