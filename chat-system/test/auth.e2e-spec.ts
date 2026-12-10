import type { Server } from 'node:http';
import type { INestApplication } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { resetDatabase } from './helpers/reset-database';

describe('Auth API (e2e)', () => {
  let app: INestApplication;
  let server: Server;

  const password = 'SecurePassword123!';

  async function register(username: string, email: string): Promise<void> {
    await request(server).post('/auth/register').send({ username, email, password }).expect(201);
  }

  beforeAll(async () => {
    process.env.JWT_SECRET = 'e2e-test-secret-with-at-least-32-characters';

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
    await resetDatabase(app);

    server = app.getHttpServer() as Server;
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it('should register a user without exposing password data', async () => {
    const response = await request(server)
      .post('/auth/register')
      .send({
        username: 'register_example',
        email: 'register@example.com',
        password,
      })
      .expect(201);

    const body = response.body as Record<string, unknown>;

    expect(body.username).toBe('register_example');
    expect(body.email).toBe('register@example.com');
    expect(body).not.toHaveProperty('password');
    expect(body).not.toHaveProperty('passwordHash');
  });

  it('should reject invalid registration data', async () => {
    await request(server)
      .post('/auth/register')
      .send({
        username: 'ab',
        email: 'invalid-email',
        password: 'short',
      })
      .expect(400);
  });

  it('should reject duplicate email registration', async () => {
    await register('duplicate_one', 'duplicate@example.com');

    await request(server)
      .post('/auth/register')
      .send({
        username: 'duplicate_two',
        email: 'duplicate@example.com',
        password,
      })
      .expect(409);
  });

  it('should return an access token after login', async () => {
    await register('login_example', 'login@example.com');

    const response = await request(server)
      .post('/auth/login')
      .send({
        email: 'login@example.com',
        password,
      })
      .expect(201);

    const body = response.body as {
      accessToken: string;
      tokenType: string;
    };

    expect(body.tokenType).toBe('Bearer');
    expect(body.accessToken).toEqual(expect.any(String));
  });

  it('should return the current user with a valid token', async () => {
    await register('profile_example', 'profile@example.com');

    const loginResponse = await request(server)
      .post('/auth/login')
      .send({
        email: 'profile@example.com',
        password,
      })
      .expect(201);

    const loginBody = loginResponse.body as {
      accessToken: string;
    };

    const response = await request(server)
      .get('/auth/me')
      .set('Authorization', `Bearer ${loginBody.accessToken}`)
      .expect(200);

    const body = response.body as Record<string, unknown>;

    expect(body.username).toBe('profile_example');
    expect(body.email).toBe('profile@example.com');
    expect(body).not.toHaveProperty('passwordHash');
  });

  it('should reject login with an incorrect password', async () => {
    await register('wrong_password', 'wrong@example.com');

    await request(server)
      .post('/auth/login')
      .send({
        email: 'wrong@example.com',
        password: 'InvalidPassword123!',
      })
      .expect(401);
  });

  it('should reject login with an unknown email', async () => {
    await request(server)
      .post('/auth/login')
      .send({
        email: 'unknown@example.com',
        password,
      })
      .expect(401);
  });

  it('should reject access without an access token', async () => {
    await request(server).get('/auth/me').expect(401);
  });

  it('should reject an invalid access token', async () => {
    await request(server).get('/auth/me').set('Authorization', 'Bearer invalid-token').expect(401);
  });
});
