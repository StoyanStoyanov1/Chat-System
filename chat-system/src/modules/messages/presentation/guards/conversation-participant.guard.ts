import { Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import type { CanActivate, ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';

import { ConversationAccessPolicy } from '../../../conversations/application/policies/conversation-access.policy';

type AuthenticatedRequest = Request & {
  user?: {
    sub?: string;
  };
};

@Injectable()
export class ConversationParticipantGuard implements CanActivate {
  constructor(private readonly conversationAccessPolicy: ConversationAccessPolicy) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();

    const userId = request.user?.sub;
    const conversationId = request.params.conversationId;

    if (typeof userId !== 'string' || userId.length === 0) {
      throw new UnauthorizedException('Authentication required');
    }

    if (typeof conversationId !== 'string' || conversationId.length === 0) {
      throw new NotFoundException('Conversation not found');
    }

    await this.conversationAccessPolicy.assertParticipant(conversationId, userId);

    return true;
  }
}
