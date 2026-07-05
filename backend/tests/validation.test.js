require('./env');
const request = require('supertest');
const createApp = require('../app');
const Organization = require('../models/Organization');
const { connect, closeDatabase, clearDatabase } = require('./testUtils');

const app = createApp();

beforeAll(async () => await connect());
afterEach(async () => await clearDatabase());
afterAll(async () => await closeDatabase());

async function loggedInAdmin() {
  const org = await Organization.create({ name: 'Acme Corp' });
  await request(app)
    .post('/api/orgadmin/signup')
    .send({ email: 'admin@acme.com', password: 'longenoughpassword', organizationId: org._id.toString() });
  const loginRes = await request(app)
    .post('/api/orgadmin/login')
    .send({ email: 'admin@acme.com', password: 'longenoughpassword' });
  return loginRes.body.token;
}

describe('Feature key validation', () => {
  it('accepts lowercase letters, numbers, and underscores', async () => {
    const token = await loggedInAdmin();
    const res = await request(app)
      .post('/api/orgadmin/flags')
      .set('Authorization', `Bearer ${token}`)
      .send({ key: 'new_checkout_flow_v2', enabled: true });

    expect(res.status).toBe(201);
  });

  it('rejects keys with spaces', async () => {
    const token = await loggedInAdmin();
    const res = await request(app)
      .post('/api/orgadmin/flags')
      .set('Authorization', `Bearer ${token}`)
      .send({ key: 'dark mode', enabled: true });

    expect(res.status).toBe(400);
  });

  it('rejects keys with uppercase letters', async () => {
    const token = await loggedInAdmin();
    const res = await request(app)
      .post('/api/orgadmin/flags')
      .set('Authorization', `Bearer ${token}`)
      .send({ key: 'DarkMode', enabled: true });

    expect(res.status).toBe(400);
  });

  it('rejects an empty key', async () => {
    const token = await loggedInAdmin();
    const res = await request(app)
      .post('/api/orgadmin/flags')
      .set('Authorization', `Bearer ${token}`)
      .send({ key: '', enabled: true });

    expect(res.status).toBe(400);
  });
});
