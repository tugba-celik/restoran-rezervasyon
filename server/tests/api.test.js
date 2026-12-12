require('dotenv').config();
const request = require('supertest');
const app = require('../src/index');
const { sequelize, User, Table, Reservation } = require('../src/models');

let customerToken;
let testUserId;
let testTableId;
let createdReservationId;
const testEmail = `test_${Date.now()}@ornek.com`;

beforeAll(async () => {
  await sequelize.authenticate();
  await sequelize.sync();

  // Test icin mevcut bir masa bul, yoksa gecici masa olustur
  let table = await Table.findOne({ where: { is_active: true } });
  if (!table) {
    table = await Table.create({
      table_number: 'T99',
      capacity: 4,
      location: 'Test'
    });
  }
  testTableId = table.id;
});

afterAll(async () => {
  if (createdReservationId) {
    await Reservation.destroy({ where: { id: createdReservationId } });
  }
  if (testUserId) {
    await User.destroy({ where: { id: testUserId } });
  }
  await sequelize.close();
});

describe('Restoran Rezervasyon API Testleri', () => {
  test('1. GET /api/health -> 200 donmeli', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  test('2. POST /api/auth/register ve /login -> kayit (201) ve JWT token (200)', async () => {
    const regRes = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Jest Test Kullanicisi',
        email: testEmail,
        password: 'password123'
      });

    expect(regRes.status).toBe(201);
    expect(regRes.body.email).toBe(testEmail);
    testUserId = regRes.body.id;

    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({
        email: testEmail,
        password: 'password123'
      });

    expect(loginRes.status).toBe(200);
    expect(loginRes.body.token).toBeDefined();
    customerToken = loginRes.body.token;
  });

  test('3. GET /api/reservations (tokensiz) -> 401 donmeli', async () => {
    const res = await request(app).get('/api/reservations');
    expect(res.status).toBe(401);
  });

  test('4. POST /api/tables (musteri roluyle) -> 403 donmeli', async () => {
    const res = await request(app)
      .post('/api/tables')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        table_number: 'M99',
        capacity: 4,
        location: 'Teras'
      });

    expect(res.status).toBe(403);
  });

  test('5. POST /api/reservations -> gecerli rezervasyon 201 donmeli', async () => {
    const res = await request(app)
      .post('/api/reservations')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        table_id: testTableId,
        reservation_date: '2027-05-15',
        time_slot: '19:00',
        guest_count: 2,
        notes: 'Otomatik test rezervasyonu'
      });

    expect(res.status).toBe(201);
    expect(res.body.id).toBeDefined();
    createdReservationId = res.body.id;
  });

  test('6. POST /api/reservations (ayni masa ve saat) -> cakisma 400 donmeli', async () => {
    const res = await request(app)
      .post('/api/reservations')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        table_id: testTableId,
        reservation_date: '2027-05-15',
        time_slot: '19:00',
        guest_count: 2
      });

    expect(res.status).toBe(400);
    expect(res.body.error).toContain('dolu');
  });
});