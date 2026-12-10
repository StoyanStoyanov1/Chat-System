import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';

import { AppModule } from '../src/app.module';
import { configureSecurity } from '../src/shared/presentation/http/configure-security';

const allowedOrigin = 'http://localhost:3000';
const foreignOrigin = 'https://evil.example.com';

describe('Security configuration (e2e)', () => {
  let app: INestApplication;
  let baseUrl: string;

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureSecurity(app, [allowedOrigin]);
    await app.listen(0, '127.0.0.1');

    baseUrl = await app.getUrl();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('helmet', () => {
    it('should add protective headers and hide X-Powered-By', async () => {
      const response = await request(baseUrl).get('/health').expect(200);

      expect(response.headers['x-content-type-options']).toBe('nosniff');
      expect(response.headers['x-powered-by']).toBeUndefined();
    });
  });

  describe('CORS for HTTP', () => {
    it('should answer the preflight for an allowed origin', async () => {
      const response = await request(baseUrl)
        .options('/messages')
        .set('Origin', allowedOrigin)
        .set('Access-Control-Request-Method', 'POST')
        .set('Access-Control-Request-Headers', 'Authorization,Content-Type');

      expect(response.status).toBe(204);
      expect(response.headers['access-control-allow-origin']).toBe(allowedOrigin);
      expect(response.headers['access-control-allow-headers']).toContain('Authorization');
      expect(response.headers['access-control-max-age']).toBe('600');
    });

    it('should not allow a foreign origin', async () => {
      const response = await request(baseUrl)
        .options('/messages')
        .set('Origin', foreignOrigin)
        .set('Access-Control-Request-Method', 'POST');

      expect(response.headers['access-control-allow-origin']).toBeUndefined();
    });

    it('should not add CORS headers to a request without an origin', async () => {
      const response = await request(baseUrl).get('/health').expect(200);

      expect(response.headers['access-control-allow-origin']).toBeUndefined();
    });
  });

  describe('CORS for Socket.IO', () => {
    it('should allow the handshake from an allowed origin', async () => {
      const response = await request(baseUrl)
        .get('/socket.io/')
        .query({ EIO: '4', transport: 'polling' })
        .set('Origin', allowedOrigin);

      expect(response.headers['access-control-allow-origin']).toBe(allowedOrigin);
    });

    it('should not allow the handshake from a foreign origin', async () => {
      const response = await request(baseUrl)
        .get('/socket.io/')
        .query({ EIO: '4', transport: 'polling' })
        .set('Origin', foreignOrigin);

      expect(response.headers['access-control-allow-origin']).toBeUndefined();
    });
  });
});
