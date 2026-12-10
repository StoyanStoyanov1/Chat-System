import { HttpException, HttpStatus, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { JwtService } from '@nestjs/jwt';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';

import type { JwtPayload } from '../../../auth/presentation/guards/jwt-auth.guard';
import { GetUserConversationsUseCase } from '../../../conversations/application/use-cases/get-user-conversations.use-case';
import { ConversationCreatedEvent } from '../../../conversations/domain/events/conversation-created.event';
import { CreateMessageUseCase } from '../../../messages/application/use-cases/create-message.use-case';
import { MessageCreatedEvent } from '../../../messages/domain/events/message-created.event';
import { CreateMessageDto } from '../../../messages/presentation/dto/create-message.dto';
import { DomainError } from '../../../../shared/domain/errors/domain.error';
import { conversationRoom } from '../../application/conversation-room';
import { userRoom } from '../../application/user-room';
import type { AckError, SendMessageAck } from '../payloads/ack';
import { toMessagePayload } from '../payloads/message-payload';
import { parsePayload } from '../payloads/parse-payload';

class SocketUnauthorizedError extends Error {}

@WebSocketGateway()
export class ChatGateway implements OnGatewayInit {
  private readonly logger = new Logger(ChatGateway.name);

  @WebSocketServer()
  server: Server;

  constructor(
    private readonly jwtService: JwtService,
    private readonly getUserConversationsUseCase: GetUserConversationsUseCase,
    private readonly createMessageUseCase: CreateMessageUseCase,
  ) {}

  afterInit(server: Server): void {
    server.use((socket, next) => {
      this.authenticate(socket).then(
        () => next(),
        (error: unknown) => next(this.toConnectError(error)),
      );
    });
  }

  @SubscribeMessage('message:send')
  async handleSendMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: unknown,
  ): Promise<SendMessageAck> {
    try {
      const dto = await parsePayload(CreateMessageDto, payload);

      const message = await this.createMessageUseCase.execute({
        conversationId: dto.conversationId,
        senderId: this.getUserId(client),
        content: dto.content,
      });

      return { ok: true, message: toMessagePayload(message) };
    } catch (error) {
      return { ok: false, error: this.toAckError(error) };
    }
  }

  @OnEvent(MessageCreatedEvent.eventName)
  handleMessageCreated(event: MessageCreatedEvent): void {
    this.server
      .to(conversationRoom(event.message.conversationId))
      .emit('message:new', toMessagePayload(event.message));
  }

  @OnEvent(ConversationCreatedEvent.eventName)
  handleConversationCreated(event: ConversationCreatedEvent): void {
    this.server
      .in(event.participantIds.map((participantId) => userRoom(participantId)))
      .socketsJoin(conversationRoom(event.conversationId));
  }

  private async authenticate(socket: Socket): Promise<void> {
    const userId = await this.verifyToken(socket);
    const conversations = await this.getUserConversationsUseCase.execute(userId);

    socket.data.userId = userId;

    await socket.join([
      userRoom(userId),
      ...conversations.map((conversation) => conversationRoom(conversation.id)),
    ]);
  }

  private async verifyToken(socket: Socket): Promise<string> {
    const token: unknown = socket.handshake.auth.token;

    if (typeof token !== 'string' || token.length === 0) {
      throw new SocketUnauthorizedError();
    }

    try {
      const payload = await this.jwtService.verifyAsync<JwtPayload>(token);

      if (typeof payload.sub !== 'string' || payload.sub.length === 0) {
        throw new SocketUnauthorizedError();
      }

      return payload.sub;
    } catch {
      throw new SocketUnauthorizedError();
    }
  }

  private getUserId(client: Socket): string {
    const userId: unknown = client.data.userId;

    if (typeof userId !== 'string' || userId.length === 0) {
      throw new SocketUnauthorizedError();
    }

    return userId;
  }

  private toConnectError(error: unknown): Error {
    if (error instanceof SocketUnauthorizedError) {
      return new Error('Unauthorized');
    }

    this.logger.error(this.describe(error));

    return new Error('Internal server error');
  }

  private toAckError(error: unknown): AckError {
    if (error instanceof DomainError) {
      return { code: error.name, message: error.message };
    }

    if (error instanceof HttpException) {
      const code = HttpStatus[error.getStatus()] as string | undefined;

      return { code: code ?? 'ERROR', message: error.message };
    }

    if (error instanceof SocketUnauthorizedError) {
      return { code: 'UNAUTHORIZED', message: 'Unauthorized' };
    }

    this.logger.error(this.describe(error));

    return { code: 'INTERNAL_SERVER_ERROR', message: 'Internal server error' };
  }

  private describe(error: unknown): string {
    return error instanceof Error ? (error.stack ?? error.message) : String(error);
  }
}
