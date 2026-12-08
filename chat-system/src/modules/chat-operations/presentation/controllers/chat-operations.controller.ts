import { Controller, Delete, HttpCode, Param } from '@nestjs/common';

import { DeleteConversationWithMessagesUseCase } from '../../application/use-cases/delete-conversation-with-messages.use-case';

@Controller('conversations')
export class ChatOperationsController {
  constructor(
    private readonly deleteConversationWithMessagesUseCase: DeleteConversationWithMessagesUseCase,
  ) {}

  @Delete(':id')
  @HttpCode(204)
  async deleteConversation(@Param('id') id: string): Promise<void> {
    await this.deleteConversationWithMessagesUseCase.execute(id);
  }
}
