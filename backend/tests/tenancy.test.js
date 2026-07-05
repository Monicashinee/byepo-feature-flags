require('./env');
const request = require('supertest');
const createApp = require('../app');
const Organization = require('../models/Organization');
const { connect, closeDatabase, clearDatabase } = require('./testUtils');

const app = createApp();

beforeAll(async () => await connect());
afterEach(async () => await clearDatabase());
afterAll(async () => await closeDatabase());

async function createOrgAdmin(orgName, email) {
  const org = await Organization.create({ name: orgName });
  await request(app)
    .post('/api/orgadmin/signup')
    .send({ email, password: 'longenoughpassword', organizationId: org._id.toString() });

  const loginRes = await request(app)
    .post('/api/orgadmin/login')
    .send({ email, password: 'longenoughpassword' });

  return { org, token: loginRes.body.token };
}

describe('Multi-tenant isolation', () => {
  it('does not let Org B see Org A\'s feature flags', async () => {
    const orgA = await createOrgAdmin('Org A', 'admin@orga.com');
    const orgB = await createOrgAdmin('Org B', 'admin@orgb.com');

    await request(app)
      .post('/api/orgadmin/flags')
      .set('Authorization', `Bearer ${orgA.token}`)
      .send({ key: 'dark_mode', enabled: true });

    const orgBFlags = await request(app)
      .get('/api/orgadmin/flags')
      .set('Authorization', `Bearer ${orgB.token}`);

    expect(orgBFlags.status).toBe(200);
    expect(orgBFlags.body).toHaveLength(0);
  });

  it('does not let Org B update Org A\'s flag even with a guessed/known id', async () => {
    const orgA = await createOrgAdmin('Org A', 'admin@orga.com');
    const orgB = await createOrgAdmin('Org B', 'admin@orgb.com');

    const createRes = await request(app)
      .post('/api/orgadmin/flags')
      .set('Authorization', `Bearer ${orgA.token}`)
      .send({ key: 'dark_mode', enabled: false });

    const flagId = createRes.body._id;

    const tamperRes = await request(app)
      .put(`/api/orgadmin/flags/${flagId}`)
      .set('Authorization', `Bearer ${orgB.token}`)
      .send({ enabled: true });

    expect(tamperRes.status).toBe(404);

    // Confirm Org A's flag was untouched
    const orgAFlags = await request(app)
      .get('/api/orgadmin/flags')
      .set('Authorization', `Bearer ${orgA.token}`);
    expect(orgAFlags.body[0].enabled).toBe(false);
  });

  it('does not let Org B delete Org A\'s flag', async () => {
    const orgA = await createOrgAdmin('Org A', 'admin@orga.com');
    const orgB = await createOrgAdmin('Org B', 'admin@orgb.com');

    const createRes = await request(app)
      .post('/api/orgadmin/flags')
      .set('Authorization', `Bearer ${orgA.token}`)
      .send({ key: 'dark_mode', enabled: true });

    const deleteRes = await request(app)
      .delete(`/api/orgadmin/flags/${createRes.body._id}`)
      .set('Authorization', `Bearer ${orgB.token}`);

    expect(deleteRes.status).toBe(404);
  });

  it('allows the same feature key to exist independently in two different orgs', async () => {
    const orgA = await createOrgAdmin('Org A', 'admin@orga.com');
    const orgB = await createOrgAdmin('Org B', 'admin@orgb.com');

    const resA = await request(app)
      .post('/api/orgadmin/flags')
      .set('Authorization', `Bearer ${orgA.token}`)
      .send({ key: 'dark_mode', enabled: true });

    const resB = await request(app)
      .post('/api/orgadmin/flags')
      .set('Authorization', `Bearer ${orgB.token}`)
      .send({ key: 'dark_mode', enabled: false });

    expect(resA.status).toBe(201);
    expect(resB.status).toBe(201);
  });

  it('rejects a duplicate key within the same org', async () => {
    const orgA = await createOrgAdmin('Org A', 'admin@orga.com');

    await request(app)
      .post('/api/orgadmin/flags')
      .set('Authorization', `Bearer ${orgA.token}`)
      .send({ key: 'dark_mode', enabled: true });

    const dupe = await request(app)
      .post('/api/orgadmin/flags')
      .set('Authorization', `Bearer ${orgA.token}`)
      .send({ key: 'dark_mode', enabled: false });

    expect(dupe.status).toBe(409);
  });

  it('rejects a request with no auth token', async () => {
    const res = await request(app).get('/api/orgadmin/flags');
    expect(res.status).toBe(401);
  });

  it('rejects an org admin token trying to hit a superadmin-only route', async () => {
    const orgA = await createOrgAdmin('Org A', 'admin@orga.com');
    const res = await request(app)
      .get('/api/superadmin/organizations')
      .set('Authorization', `Bearer ${orgA.token}`);

    expect(res.status).toBe(403);
  });
});

describe('Public end-user flag check', () => {
  it('reports enabled=true for a flag that exists and is on', async () => {
    const orgA = await createOrgAdmin('Org A', 'admin@orga.com');
    await request(app)
      .post('/api/orgadmin/flags')
      .set('Authorization', `Bearer ${orgA.token}`)
      .send({ key: 'dark_mode', enabled: true });

    const res = await request(app)
      .post('/api/public/check-flag')
      .send({ organizationId: orgA.org._id.toString(), featureKey: 'dark_mode' });

    expect(res.status).toBe(200);
    expect(res.body.enabled).toBe(true);
    expect(res.body.found).toBe(true);
  });

  it('treats an undefined feature key as disabled rather than erroring', async () => {
    const orgA = await createOrgAdmin('Org A', 'admin@orga.com');

    const res = await request(app)
      .post('/api/public/check-flag')
      .send({ organizationId: orgA.org._id.toString(), featureKey: 'never_created' });

    expect(res.status).toBe(200);
    expect(res.body.enabled).toBe(false);
    expect(res.body.found).toBe(false);
  });
});
