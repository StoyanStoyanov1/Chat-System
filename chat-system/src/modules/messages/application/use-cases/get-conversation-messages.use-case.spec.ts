import { Message } from '../../domain/entities/message.entity';
import { InMemoryMessageRepository } from '../../infrastructure/repositories/in-memory-message.repository';
import { GetConversationMessagesUseCase } from './get-conversation-messages.use-case';

describe('GetConversationMessagesUseCase', () => {
  let repository: InMemoryMessageRepository;
  let useCase: GetConversationMessagesUseCase;

  beforeEach(() => {
    repository = new InMemoryMessageRepository();
    useCase = new GetConversationMessagesUseCase(repository);
  });

  it('should return an empty array when the conversation has no messages', async () => {
    const result = await useCase.execute('conversation-1');

    expect(result).toEqual([]);
  });

  it('should return all messages from a conversation', async () => {
    const firstMessage = Message.create({
      id: 'message-1',
      conversationId: 'conversation-1',
      senderId: 'user-1',
      content: 'Hello',
      createdAt: new Date(),
    });

    const secondMessage = Message.create({
      id: 'message-2',
      conversationId: 'conversation-1',
      senderId: 'user-2',
      content: 'Hi',
      createdAt: new Date(),
    });

    await repository.save(firstMessage);
    await repository.save(secondMessage);

    const result = await useCase.execute('conversation-1');

    expect(result).toHaveLength(2);
    expect(result).toContain(firstMessage);
    expect(result).toContain(secondMessage);
  });

  it('should not return messages from other conversations', async () => {
    const firstMessage = Message.create({
      id: 'message-1',
      conversationId: 'conversation-1',
      senderId: 'user-1',
      content: 'Hello',
      createdAt: new Date(),
    });

    const secondMessage = Message.create({
      id: 'message-2',
      conversationId: 'conversation-2',
      senderId: 'user-2',
      content: 'Different conversation',
      createdAt: new Date(),
    });

    await repository.save(firstMessage);
    await repository.save(secondMessage);

    const result = await useCase.execute('conversation-1');

    expect(result).toEqual([firstMessage]);
  });
});
