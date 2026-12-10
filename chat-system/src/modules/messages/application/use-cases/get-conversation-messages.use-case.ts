import { Inject, Injectable } from '@nestjs/common';

import type { Message } from '../../domain/entities/message.entity';
import type { MessageRepository } from '../../domain/repositories/message.repository';
import { decodeMessageCursor, encodeMessageCursor } from '../message-cursor';
import { MESSAGE_REPOSITORY } from '../tokens/message-repository.token';

export const DEFAULT_MESSAGES_PAGE_SIZE = 50;
export const MAX_MESSAGES_PAGE_SIZE = 100;

export interface GetConversationMessagesQuery {
  readonly limit?: number;
  readonly before?: string;
}

export interface ConversationMessagesPage {
  readonly items: Message[];
  readonly nextCursor: string | null;
}

@Injectable()
export class GetConversationMessagesUseCase {
  constructor(
    @Inject(MESSAGE_REPOSITORY)
    private readonly messageRepository: MessageRepository,
  ) {}

  async execute(
    conversationId: string,
    query: GetConversationMessagesQuery = {},
  ): Promise<ConversationMessagesPage> {
    const limit = query.limit ?? DEFAULT_MESSAGES_PAGE_SIZE;
    const before = query.before === undefined ? null : decodeMessageCursor(query.before);

    const page = await this.messageRepository.findPageByConversationId(conversationId, {
      limit,
      before,
    });

    const lastItem = page.items.at(-1);

    return {
      items: page.items,
      nextCursor: page.hasMore && lastItem !== undefined ? encodeMessageCursor(lastItem) : null,
    };
  }
}
