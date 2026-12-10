import { NotFoundException } from '@nestjs/common';

import { GetConversationByIdUseCase } from '../../../conversations/application/use-cases/get-conversation-by-id.use-case';
import { Conversation } from '../../../conversations/domain/entities/conversation.entity';
import { InMemoryConversationRepository } from '../../../conversations/infrastructure/repositories/in-memory-conversation.repository';
import { InMemoryMessageRepository } from '../../infrastructure/repositories/in-memory-message.repository';
import { InMemoryEventPublisher } from '../../../../shared/infrastructure/events/in-memory-event-publisher';
import { MessageCreatedEvent } from '../../domain/events/message-created.event';
import { CreateMessageUseCase } from './create-message.use-case';

describe('CreateMessageUseCase', () => {
  let repository: InMemoryMessageRepository;
  let conversationRepository: InMemoryConversationRepository;
  let publisher: InMemoryEventPublisher;
  let useCase: CreateMessageUseCase;

  beforeEach(() => {
    repository = new InMemoryMessageRepository();
    conversationRepository = new InMemoryConversationRepository();

    const getConversationByIdUseCase = new GetConversationByIdUseCase(conversationRepository);

    publisher = new InMemoryEventPublisher();

    useCase = new CreateMessageUseCase(repository, getConversationByIdUseCase, publisher);
  });

  async function createConversation(conversationId: string): Promise<void> {
    const conversation = Conversation.create({
      id: conversationId,
      participantIds: ['user-1', 'user-2'],
      createdAt: new Date('2026-01-01T10:00:00.000Z'),
    });

    await conversationRepository.save(conversation);
  }

  it('should create and save a message for an existing conversation', async () => {
    await createConversation('conversation-1');

    const message = await useCase.execute({
      conversationId: 'conversation-1',
      senderId: 'user-1',
      content: 'Hello!',
    });

    expect(message.id).toBeTruthy();
    expect(message.conversationId).toBe('conversation-1');
    expect(message.senderId).toBe('user-1');
    expect(message.content).toBe('Hello!');
    expect(message.createdAt).toBeInstanceOf(Date);

    const savedMessage = await repository.findById(message.id);

    expect(savedMessage).not.toBeNull();
    expect(savedMessage?.id).toBe(message.id);
  });

  it('should publish a MessageCreatedEvent after saving', async () => {
    await createConversation('conversation-1');

    const message = await useCase.execute({
      conversationId: 'conversation-1',
      senderId: 'user-1',
      content: 'Hello!',
    });

    expect(publisher.published).toHaveLength(1);
    expect(publisher.published[0]).toBeInstanceOf(MessageCreatedEvent);
    expect(publisher.published[0]).toMatchObject({ name: 'message.created', message });
  });

  it('should not publish an event when the message is rejected', async () => {
    await expect(
      useCase.execute({
        conversationId: 'missing-conversation',
        senderId: 'user-1',
        content: 'Hello!',
      }),
    ).rejects.toThrow(NotFoundException);

    await createConversation('conversation-1');

    await expect(
      useCase.execute({ conversationId: 'conversation-1', senderId: 'user-1', content: '' }),
    ).rejects.toThrow();

    expect(publisher.published).toEqual([]);
  });

  it('should reject a message when the conversation does not exist', async () => {
    await expect(
      useCase.execute({
        conversationId: 'missing-conversation',
        senderId: 'user-1',
        content: 'Hello!',
      }),
    ).rejects.toThrow(NotFoundException);

    const messages = await repository.findByConversationId('missing-conversation');

    expect(messages).toEqual([]);
  });

  it('should reject empty message content', async () => {
    await createConversation('conversation-1');

    await expect(
      useCase.execute({
        conversationId: 'conversation-1',
        senderId: 'user-1',
        content: '',
      }),
    ).rejects.toThrow();
  });

  it('should reject message content longer than 2000 characters', async () => {
    await createConversation('conversation-1');

    await expect(
      useCase.execute({
        conversationId: 'conversation-1',
        senderId: 'user-1',
        content: 'a'.repeat(2001),
      }),
    ).rejects.toThrow();
  });

  it('should not save a message when validation fails', async () => {
    await createConversation('conversation-1');

    await expect(
      useCase.execute({
        conversationId: 'conversation-1',
        senderId: 'user-1',
        content: '',
      }),
    ).rejects.toThrow();

    const messages = await repository.findByConversationId('conversation-1');

    expect(messages).toEqual([]);
  });

  it('should propagate repository errors', async () => {
    await createConversation('conversation-1');

    jest.spyOn(repository, 'save').mockRejectedValueOnce(new Error('Failed to save message'));

    await expect(
      useCase.execute({
        conversationId: 'conversation-1',
        senderId: 'user-1',
        content: 'Hello!',
      }),
    ).rejects.toThrow('Failed to save message');
  });

  it('should reject a sender who is not a conversation participant', async () => {
    await createConversation('conversation-1');

    await expect(
      useCase.execute({
        conversationId: 'conversation-1',
        senderId: 'user-3',
        content: 'Unauthorized message',
      }),
    ).rejects.toThrow('Sender is not a participant in this conversation');

    const messages = await repository.findByConversationId('conversation-1');

    expect(messages).toEqual([]);
  });
});
