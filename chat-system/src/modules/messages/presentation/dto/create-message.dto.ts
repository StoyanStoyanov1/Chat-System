import { IsNotEmpty, IsString, Matches, MaxLength } from 'class-validator';

export class CreateMessageDto {
  @IsString()
  @IsNotEmpty()
  @Matches(/\S/)
  conversationId!: string;

  @IsString()
  @IsNotEmpty()
  @Matches(/\S/)
  senderId!: string;

  @IsString()
  @IsNotEmpty()
  @Matches(/\S/)
  @MaxLength(2000)
  content!: string;
}
