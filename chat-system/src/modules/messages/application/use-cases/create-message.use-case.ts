import {randomUUID} from "node:crypto";

import {Message} from '../../domain/entities/message.entity';
import type {MessageRepository} from '../../domain/repositories/message.repository';

export interface CreateMessageInput {
  readonly conversationId: string;
  readonly content: string;
  readonly senderId: string;
}

export class CreateMessageUseCase {
    constructor(private readonly messageRepository: MessageRepository) {};

    async execute(input: CreateMessageInput): Promise<Message> {
        const message = Message.create({
            id: randomUUID(),
            conversationId: input.conversationId,
            senderId: input.senderId,
            content: input.content,
            createdAt: new Date(),
        });

        await this.messageRepository.save(message);

        return message;
    }
}