require('./env');
const request = require('supertest');
const createApp = require('../app');
const Organization = require('../models/Organization');
const { connect, closeDatabase, clearDatabase } = require('./testUtils');

const app = createApp();

beforeAll(async () => await connect());
afterEach(async () => await clearDatabase());
afterAll(async () => await closeDatabase());

describe('Super Admin login', () => {
  it('logs in with correct static credentials', async () => {
    const res = await request(app)
      .post('/api/superadmin/login')
      .send({ email: 'superadmin@test.local', password: 'TestPass123!' });

    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
  });

  it('rejects incorrect password', async () => {
    const res = await request(app)
      .post('/api/superadmin/login')
      .send({ email: 'superadmin@test.local', password: 'wrong-password' });

    expect(res.status).toBe(401);
  });

  it('rejects a missing email/password', async () => {
    const res = await request(app).post('/api/superadmin/login').send({});
    expect(res.status).toBe(400);
  });
});

describe('Org Admin signup', () => {
  async function createOrg(name = 'Acme Corp') {
    return Organization.create({ name });
  }

  it('signs up successfully with a valid org, email, and password', async () => {
    const org = await createOrg();
    const res = await request(app)
      .post('/api/orgadmin/signup')
      .send({ email: 'admin@acme.com', password: 'longenoughpassword', organizationId: org._id.toString() });

    expect(res.status).toBe(201);
    expect(res.body.email).toBe('admin@acme.com');
  });

  it('rejects an invalid email format', async () => {
    const org = await createOrg();
    const res = await request(app)
      .post('/api/orgadmin/signup')
      .send({ email: 'not-an-email', password: 'longenoughpassword', organizationId: org._id.toString() });

    expect(res.status).toBe(400);
  });

  it('rejects a password under 8 characters', async () => {
    const org = await createOrg();
    const res = await request(app)
      .post('/api/orgadmin/signup')
      .send({ email: 'admin@acme.com', password: 'short', organizationId: org._id.toString() });

    expect(res.status).toBe(400);
  });

  it('rejects signup against a non-existent organization', async () => {
    const fakeId = '64a000000000000000000000';
    const res = await request(app)
      .post('/api/orgadmin/signup')
      .send({ email: 'admin@acme.com', password: 'longenoughpassword', organizationId: fakeId });

    expect(res.status).toBe(404);
  });

  it('rejects a duplicate email', async () => {
    const org = await createOrg();
    const payload = { email: 'admin@acme.com', password: 'longenoughpassword', organizationId: org._id.toString() };

    await request(app).post('/api/orgadmin/signup').send(payload);
    const res = await request(app).post('/api/orgadmin/signup').send(payload);

    expect(res.status).toBe(409);
  });
});

describe('Org Admin login', () => {
  it('rejects login for a user that does not exist', async () => {
    const res = await request(app)
      .post('/api/orgadmin/login')
      .send({ email: 'ghost@nowhere.com', password: 'whatever123' });

    expect(res.status).toBe(401);
  });
});
