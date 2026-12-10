import { Type } from 'class-transformer';
import { IsInt, IsNotEmpty, IsOptional, IsString, Max, Min } from 'class-validator';

import { MAX_MESSAGES_PAGE_SIZE } from '../../application/use-cases/get-conversation-messages.use-case';

export class GetMessagesQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_MESSAGES_PAGE_SIZE)
  limit?: number;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  before?: string;
}
