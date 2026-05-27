import { IsString, IsUUID, MinLength } from 'class-validator';

export class CreateCommentDto {
  @IsUUID()
  ticketId!: string;

  @IsString()
  @MinLength(1)
  body!: string;
}

export class UpdateCommentDto {
  @IsString()
  @MinLength(1)
  body!: string;
}
