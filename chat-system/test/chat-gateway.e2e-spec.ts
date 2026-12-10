import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import type { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { io, type Socket as ClientSocket } from 'socket.io-client';
import request from 'supertest';

import { AppModule } from '../src/app.module';
import { conversationRoom } from '../src/modules/realtime/application/conversation-room';
import type { SendMessageAck } from '../src/modules/realtime/presentation/payloads/ack';
import { ChatGateway } from '../src/modules/realtime/presentation/gateways/chat.gateway';
import { createTestUser } from './helpers/create-test-user';
import { resetDatabase } from './helpers/reset-database';

describe('Chat gateway (e2e)', () => {
  let app: INestApplication;
  let httpServer: Server;
  let jwtService: JwtService;
  let gateway: ChatGateway;
  let baseUrl: string;
  let firstUserId: string;
  let secondUserId: string;
  let outsiderId: string;
  let sockets: ClientSocket[];

  const accessToken = (userId: string): string => jwtService.sign({ sub: userId });

  function connect(token?: string): Promise<ClientSocket> {
    return new Promise((resolve, reject) => {
      const socket = io(baseUrl, {
        auth: token === undefined ? {} : { token },
        reconnection: false,
        transports: ['websocket'],
      });

      sockets.push(socket);

      socket.once('connect', () => resolve(socket));
      socket.once('connect_error', (error) => reject(error));
    });
  }

  async function createConversation(participantIds: string[]): Promise<string> {
    const response = await request(httpServer)
      .post('/conversations')
      .send({ participantIds })
      .expect(201);

    return (response.body as { id: string }).id;
  }

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.listen(0, '127.0.0.1');

    httpServer = app.getHttpServer() as Server;
    jwtService = app.get(JwtService);
    gateway = app.get(ChatGateway);

    const { port } = httpServer.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${port}`;
  });

  beforeEach(async () => {
    sockets = [];

    await resetDatabase(app);

    firstUserId = (await createTestUser(app)).id;
    secondUserId = (await createTestUser(app)).id;
    outsiderId = (await createTestUser(app)).id;
  });

  afterEach(() => {
    sockets.forEach((socket) => socket.disconnect());
  });

  afterAll(async () => {
    await app.close();
  });

  it('should accept a connection with a valid token', async () => {
    const socket = await connect(accessToken(firstUserId));

    expect(socket.connected).toBe(true);
  });

  it('should refuse a connection without a token', async () => {
    await expect(connect()).rejects.toThrow('Unauthorized');
  });

  it('should refuse a connection with an invalid token', async () => {
    await expect(connect('invalid-token')).rejects.toThrow('Unauthorized');
  });

  it('should refuse a connection with an expired token', async () => {
    const expiredToken = jwtService.sign({ sub: firstUserId }, { expiresIn: -10 });

    await expect(connect(expiredToken)).rejects.toThrow('Unauthorized');
  });

  it('should join the user to the rooms of their conversations only', async () => {
    const conversationId = await createConversation([firstUserId, secondUserId]);

    await connect(accessToken(firstUserId));
    await connect(accessToken(outsiderId));

    const members = await gateway.server.in(conversationRoom(conversationId)).fetchSockets();

    expect(members).toHaveLength(1);
    expect((members[0].data as { userId: string }).userId).toBe(firstUserId);
  });

  it('should join both participants to the same room', async () => {
    const conversationId = await createConversation([firstUserId, secondUserId]);

    await connect(accessToken(firstUserId));
    await connect(accessToken(secondUserId));

    const members = await gateway.server.in(conversationRoom(conversationId)).fetchSockets();

    expect(members.map((member) => (member.data as { userId: string }).userId).sort()).toEqual(
      [firstUserId, secondUserId].sort(),
    );
  });

  describe('message:send', () => {
    interface ReceivedMessage {
      id: string;
      conversationId: string;
      senderId: string;
      content: string;
    }

    function waitForMessage(socket: ClientSocket): Promise<ReceivedMessage> {
      return new Promise((resolve) => {
        socket.once('message:new', (payload: ReceivedMessage) => resolve(payload));
      });
    }

    async function send(socket: ClientSocket, payload: unknown): Promise<SendMessageAck> {
      return (await socket.emitWithAck('message:send', payload)) as SendMessageAck;
    }

    it('should acknowledge the sender and deliver message:new to every participant', async () => {
      const conversationId = await createConversation([firstUserId, secondUserId]);
      const sender = await connect(accessToken(firstUserId));
      const receiver = await connect(accessToken(secondUserId));

      const senderEvents: unknown[] = [];
      sender.on('message:new', (payload: unknown) => senderEvents.push(payload));
      const received = waitForMessage(receiver);

      const ack = await send(sender, { conversationId, content: 'Hello' });

      expect(ack.ok).toBe(true);

      if (!ack.ok) {
        throw new Error('Expected a successful acknowledgement');
      }

      expect(ack.message).toMatchObject({
        conversationId,
        senderId: firstUserId,
        content: 'Hello',
        editedAt: null,
      });

      const message = await received;

      expect(message.id).toBe(ack.message.id);
      expect(message.senderId).toBe(firstUserId);
      expect(message.content).toBe('Hello');
      expect(senderEvents).toHaveLength(1);
      expect(senderEvents[0]).toMatchObject({ id: ack.message.id });
    });

    it('should deliver message:new to every device of the sender', async () => {
      const conversationId = await createConversation([firstUserId, secondUserId]);
      const phone = await connect(accessToken(firstUserId));
      const laptop = await connect(accessToken(firstUserId));

      const onLaptop = waitForMessage(laptop);

      const ack = await send(phone, { conversationId, content: 'From the phone' });

      expect(ack.ok).toBe(true);
      expect((await onLaptop).content).toBe('From the phone');
    });

    it('should deliver message:new for a message created over REST', async () => {
      const conversationId = await createConversation([firstUserId, secondUserId]);
      const receiver = await connect(accessToken(secondUserId));

      const received = waitForMessage(receiver);

      await request(httpServer)
        .post('/messages')
        .set('Authorization', `Bearer ${accessToken(firstUserId)}`)
        .send({ conversationId, content: 'Sent over REST' })
        .expect(201);

      expect(await received).toMatchObject({
        conversationId,
        senderId: firstUserId,
        content: 'Sent over REST',
      });
    });

    it('should store the message so it is available over HTTP', async () => {
      const conversationId = await createConversation([firstUserId, secondUserId]);
      const sender = await connect(accessToken(firstUserId));

      const ack = await send(sender, { conversationId, content: 'Stored message' });

      if (!ack.ok) {
        throw new Error('Expected a successful acknowledgement');
      }

      const response = await request(httpServer)
        .get(`/conversations/${conversationId}/messages`)
        .set('Authorization', `Bearer ${accessToken(secondUserId)}`)
        .expect(200);

      const items = (response.body as { items: { id: string; content: string }[] }).items;

      expect(items).toHaveLength(1);
      expect(items[0]).toMatchObject({ id: ack.message.id, content: 'Stored message' });
    });

    it('should reject a sender who is not a participant and notify nobody', async () => {
      const conversationId = await createConversation([firstUserId, secondUserId]);
      const outsider = await connect(accessToken(outsiderId));
      const participant = await connect(accessToken(firstUserId));
      const receiver = await connect(accessToken(secondUserId));

      const received: ReceivedMessage[] = [];
      receiver.on('message:new', (payload: ReceivedMessage) => received.push(payload));

      const rejected = await send(outsider, { conversationId, content: 'Intruder' });

      expect(rejected).toMatchObject({ ok: false, error: { code: 'FORBIDDEN' } });

      const accepted = await send(participant, { conversationId, content: 'Legit' });

      expect(accepted.ok).toBe(true);

      await waitForMessage(receiver);

      expect(received.map((message) => message.content)).toEqual(['Legit']);
    });

    it('should return NOT_FOUND for a missing conversation', async () => {
      const sender = await connect(accessToken(firstUserId));

      const ack = await send(sender, {
        conversationId: '00000000-0000-4000-8000-000000000000',
        content: 'Hello',
      });

      expect(ack).toMatchObject({ ok: false, error: { code: 'NOT_FOUND' } });
    });

    it.each([
      ['empty content', { content: '' }],
      ['content over 2000 characters', { content: 'x'.repeat(2001) }],
      ['missing content', {}],
      ['unknown property', { content: 'Hello', extra: true }],
    ])('should reject a payload with %s', async (_name, fields) => {
      const conversationId = await createConversation([firstUserId, secondUserId]);
      const sender = await connect(accessToken(firstUserId));

      const ack = await send(sender, { conversationId, ...fields });

      expect(ack).toMatchObject({ ok: false, error: { code: 'InvalidPayloadError' } });
    });

    it('should reject a payload that is not an object', async () => {
      const sender = await connect(accessToken(firstUserId));

      const ack = await send(sender, 'not an object');

      expect(ack).toMatchObject({ ok: false, error: { code: 'InvalidPayloadError' } });
    });
  });

  describe('conversation created after connecting', () => {
    it('should join already connected participants to the new room', async () => {
      await connect(accessToken(firstUserId));
      await connect(accessToken(secondUserId));
      await connect(accessToken(outsiderId));

      const conversationId = await createConversation([firstUserId, secondUserId]);

      const members = await gateway.server.in(conversationRoom(conversationId)).fetchSockets();

      expect(members.map((member) => (member.data as { userId: string }).userId).sort()).toEqual(
        [firstUserId, secondUserId].sort(),
      );
    });

    it('should deliver messages of the new conversation without reconnecting', async () => {
      const sender = await connect(accessToken(firstUserId));
      const receiver = await connect(accessToken(secondUserId));

      const conversationId = await createConversation([firstUserId, secondUserId]);

      const received = new Promise<{ content: string }>((resolve) => {
        receiver.once('message:new', (payload: { content: string }) => resolve(payload));
      });

      const ack = await sender.emitWithAck('message:send', {
        conversationId,
        content: 'First message of a new conversation',
      });

      expect((ack as SendMessageAck).ok).toBe(true);
      expect((await received).content).toBe('First message of a new conversation');
    });
  });
});
