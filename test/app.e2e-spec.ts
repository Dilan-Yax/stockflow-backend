import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';

describe('Auth & Products CRUD (e2e)', () => {
  let app: INestApplication<App>;
  let accessToken: string;

  beforeAll(async () => {
    process.env.DATABASE_PATH = ':memory:';
    process.env.JWT_SECRET = 'test-secret-key';

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/health returns ok', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/health')
      .expect(200);
    expect(res.body.status).toBe('ok');
  });

  it('blocks private routes without JWT', async () => {
    await request(app.getHttpServer()).get('/api/products').expect(401);
    await request(app.getHttpServer()).get('/api/auth/profile').expect(401);
  });

  it('registers, prevents duplicate email, and logs in', async () => {
    const registerRes = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        name: 'Usuario Demo',
        email: 'demo@example.com',
        password: 'password123',
      })
      .expect(201);

    expect(registerRes.body.user.email).toBe('demo@example.com');
    expect(registerRes.body.accessToken).toBeDefined();

    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        name: 'Usuario Duplicado',
        email: 'demo@example.com',
        password: 'password123',
      })
      .expect(409);

    await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({
        email: 'demo@example.com',
        password: 'wrong-password',
      })
      .expect(401);

    const loginRes = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({
        email: 'demo@example.com',
        password: 'password123',
      })
      .expect(200);

    accessToken = loginRes.body.accessToken;
    expect(accessToken).toBeDefined();

    const profileRes = await request(app.getHttpServer())
      .get('/api/auth/profile')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(profileRes.body.user.email).toBe('demo@example.com');
  });

  it('performs full CRUD on /api/products and isolates by user', async () => {
    const createRes = await request(app.getHttpServer())
      .post('/api/products')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        sku: 'lap-001',
        name: 'Laptop Pro 14',
        category: 'Electrónica',
        price: 1299.99,
        stock: 10,
        status: 'active',
        description: 'Equipo portátil profesional',
      })
      .expect(201);

    const productId = createRes.body.id;
    expect(createRes.body.sku).toBe('LAP-001');

    const listRes = await request(app.getHttpServer())
      .get('/api/products?search=Laptop')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(listRes.body.items).toHaveLength(1);
    expect(listRes.body.summary.totalProducts).toBe(1);
    expect(listRes.body.summary.totalUnits).toBe(10);

    const oneRes = await request(app.getHttpServer())
      .get(`/api/products/${productId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    expect(oneRes.body.name).toBe('Laptop Pro 14');

    const updateRes = await request(app.getHttpServer())
      .patch(`/api/products/${productId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ price: 1199.5, stock: 4 })
      .expect(200);
    expect(updateRes.body.price).toBe(1199.5);
    expect(updateRes.body.stock).toBe(4);

    // Another user cannot see or edit the first user's product
    const otherUserRes = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        name: 'Otro Usuario',
        email: 'other@example.com',
        password: 'password123',
      })
      .expect(201);

    await request(app.getHttpServer())
      .get(`/api/products/${productId}`)
      .set('Authorization', `Bearer ${otherUserRes.body.accessToken}`)
      .expect(404);

    await request(app.getHttpServer())
      .delete(`/api/products/${productId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .get(`/api/products/${productId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(404);
  });
});
