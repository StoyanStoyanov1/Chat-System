import { ForbiddenException, NotFoundException } from '@nestjs/common';
import type { Conversation } from '../../domain/entities/conversation.entity';
import type { GetConversationByIdUseCase } from '../use-cases/get-conversation-by-id.use-case';
import { ConversationAccessPolicy } from './conversation-access.policy';

describe('ConversationAccessPolicy', () => {
  const findConversation = jest.fn<Promise<Conversation | null>, [string]>();

  const getConversationByIdUseCase = {
    execute: findConversation,
  } as unknown as GetConversationByIdUseCase;

  const policy = new ConversationAccessPolicy(getConversationByIdUseCase);

  const conversation = {
    participantIds: ['user-1', 'user-2'],
  } as Conversation;

  beforeEach(() => {
    findConversation.mockReset();
  });

  it('should allow a conversation participant', async () => {
    findConversation.mockResolvedValue(conversation);

    await expect(policy.assertParticipant('conversation-1', 'user-1')).resolves.toBeUndefined();
  });

  it('should reject a user who is not a participant', async () => {
    findConversation.mockResolvedValue(conversation);

    await expect(policy.assertParticipant('conversation-1', 'user-3')).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('should reject access when conversation does not exist', async () => {
    findConversation.mockResolvedValue(null);

    await expect(policy.assertParticipant('missing-conversation', 'user-1')).rejects.toThrow(
      NotFoundException,
    );
  });
});
