import { randomUUID } from 'node:crypto';
import type { Server } from 'node:http';
import { Controller, ForbiddenException, Get, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';

import { AppModule } from '../src/app.module';
import { DuplicateUserError } from '../src/modules/users/domain/errors/duplicate-user.error';
import { InvalidContentError } from '../src/modules/messages/domain/errors/invalid-content.error';
import { exceptionFilterProviders } from '../src/shared/presentation/filters/exception-filter.providers';
import { createTestUser } from './helpers/create-test-user';
import { resetDatabase } from './helpers/reset-database';

@Controller('stub')
class StubController {
  @Get('duplicate')
  duplicate(): never {
    throw new DuplicateUserError();
  }

  @Get('invalid')
  invalid(): never {
    throw new InvalidContentError();
  }

  @Get('http')
  http(): never {
    throw new ForbiddenException('Not allowed');
  }

  @Get('boom')
  boom(): never {
    throw new Error('secret internal detail');
  }
}

describe('Exception filters (e2e)', () => {
  describe('with a stub controller', () => {
    let app: INestApplication;
    let httpServer: Server;

    beforeAll(async () => {
      const moduleFixture = await Test.createTestingModule({
        controllers: [StubController],
        providers: [...exceptionFilterProviders],
      }).compile();

      app = moduleFixture.createNestApplication();
      await app.init();

      httpServer = app.getHttpServer() as Server;
    });

    afterAll(async () => {
      await app.close();
    });

    it('should map a conflict domain error to 409', async () => {
      const response = await request(httpServer).get('/stub/duplicate').expect(409);

      expect(response.body).toEqual({
        statusCode: 409,
        error: 'DuplicateUserError',
        message: 'A user with this email or username already exists',
      });
    });

    it('should map an invalid domain error to 400', async () => {
      const response = await request(httpServer).get('/stub/invalid').expect(400);

      expect(response.body).toHaveProperty('error', 'InvalidContentError');
    });

    it('should keep the response of Nest HTTP exceptions', async () => {
      const response = await request(httpServer).get('/stub/http').expect(403);

      expect(response.body).toEqual({
        message: 'Not allowed',
        error: 'Forbidden',
        statusCode: 403,
      });
    });

    it('should hide the details of unexpected errors', async () => {
      const response = await request(httpServer).get('/stub/boom').expect(500);

      expect(response.body).toEqual({
        statusCode: 500,
        error: 'InternalServerError',
        message: 'Internal server error',
      });
      expect(JSON.stringify(response.body)).not.toContain('secret internal detail');
    });
  });

  describe('with the real application', () => {
    let app: INestApplication;
    let httpServer: Server;

    beforeAll(async () => {
      const moduleFixture = await Test.createTestingModule({
        imports: [AppModule],
      }).compile();

      app = moduleFixture.createNestApplication();
      await app.init();
      await resetDatabase(app);

      httpServer = app.getHttpServer() as Server;
    });

    afterAll(async () => {
      await app.close();
    });

    it('should return 404 when a conversation participant does not exist', async () => {
      const existingUser = await createTestUser(app);

      const response = await request(httpServer)
        .post('/conversations')
        .send({ participantIds: [existingUser.id, randomUUID()] })
        .expect(404);

      expect(response.body).toHaveProperty('error', 'ParticipantNotFoundError');
    });
  });
});
