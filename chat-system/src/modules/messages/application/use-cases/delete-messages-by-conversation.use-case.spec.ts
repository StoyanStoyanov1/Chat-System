import type { MessageRepository } from '../../domain/repositories/message.repository';
import { DeleteMessagesByConversationUseCase } from './delete-messages-by-conversation.use-case';

describe('DeleteMessagesByConversationUseCase', () => {
  let deleteByConversationId: jest.MockedFunction<MessageRepository['deleteByConversationId']>;

  let useCase: DeleteMessagesByConversationUseCase;

  beforeEach(() => {
    deleteByConversationId = jest.fn();

    const repository = {
      deleteByConversationId,
    } as unknown as MessageRepository;

    useCase = new DeleteMessagesByConversationUseCase(repository);
  });

  it('should return the number of deleted messages', async () => {
    deleteByConversationId.mockResolvedValue(2);

    const result = await useCase.execute('conversation-1');

    expect(result).toBe(2);
    expect(deleteByConversationId).toHaveBeenCalledWith('conversation-1');
    expect(deleteByConversationId).toHaveBeenCalledTimes(1);
  });

  it('should return zero when no messages exist', async () => {
    deleteByConversationId.mockResolvedValue(0);

    const result = await useCase.execute('conversation-1');

    expect(result).toBe(0);
    expect(deleteByConversationId).toHaveBeenCalledWith('conversation-1');
  });

  it('should propagate repository errors', async () => {
    deleteByConversationId.mockRejectedValue(new Error('Failed to delete messages'));

    await expect(useCase.execute('conversation-1')).rejects.toThrow('Failed to delete messages');
  });
});
