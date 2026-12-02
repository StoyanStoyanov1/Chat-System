import { Message } from '../../domain/entities/message.entity';
import { InMemoryMessageRepository } from '../../infrastructure/repositories/in-memory-message.repository';
import { GetMessageByIdUseCase } from './get-message-by-id.use-case';

describe('GetMessageByIdUseCase', () => {
  let repository: InMemoryMessageRepository;
  let useCase: GetMessageByIdUseCase;

  beforeEach(() => {
    repository = new InMemoryMessageRepository();
    useCase = new GetMessageByIdUseCase(repository);
  });

  it('should return an existing message by id', async () => {
    const message = Message.create({
      id: 'message-1',
      conversationId: 'conversation-1',
      senderId: 'user-1',
      content: 'Hello ChatSystem!',
      createdAt: new Date(),
    });

    await repository.save(message);

    const result = await useCase.execute('message-1');

    expect(result).toBe(message);
  });

  it('should return null when the message does not exist', async () => {
    const result = await useCase.execute('non-existing-id');

    expect(result).toBeNull();
  });
});
