import { InvalidContentError } from '../../domain/errors/invalid-content.error';
import { InMemoryMessageRepository } from '../../infrastructure/repositories/in-memory-message.repository';
import { CreateMessageUseCase } from './create-message.use-case';

describe('CreateMessageUseCase', () => {
  let repository: InMemoryMessageRepository;
  let useCase: CreateMessageUseCase;

  beforeEach(() => {
    repository = new InMemoryMessageRepository();
    useCase = new CreateMessageUseCase(repository);
  });

  it('should create and save a valid message', async () => {
    const message = await useCase.execute({
      conversationId: 'conversation-1',
      senderId: 'user-1',
      content: '  Hello World  ',
    });

    const savedMessage = await repository.findById(message.id);

    expect(message.id).toBeTruthy();
    expect(message.content).toBe('Hello World');
    expect(message.conversationId).toBe('conversation-1');
    expect(message.senderId).toBe('user-1');
    expect(message.createdAt).toBeInstanceOf(Date);
    expect(message.updatedAt).toEqual(message.createdAt);

    expect(savedMessage).toBe(message);
  });

  it('should reject invalid content without saving a message', async () => {
    const saveSpy = jest.spyOn(repository, 'save');

    await expect(
      useCase.execute({
        conversationId: 'conversation-1',
        senderId: 'user-1',
        content: '   ',
      }),
    ).rejects.toThrow(InvalidContentError);

    expect(saveSpy).not.toHaveBeenCalled();
  });

  it('should propagate repository errors', async () => {
    const repositoryError = new Error('Database unavailable');

    const saveSpy = jest.spyOn(repository, 'save').mockRejectedValue(repositoryError);

    await expect(
      useCase.execute({
        conversationId: 'conversation-1',
        senderId: 'user-1',
        content: 'Hello',
      }),
    ).rejects.toThrow('Database unavailable');

    expect(saveSpy).toHaveBeenCalledTimes(1);
  });
});
