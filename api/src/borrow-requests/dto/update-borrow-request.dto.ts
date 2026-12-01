import { IsEnum, IsOptional, IsDateString } from 'class-validator';
import { BorrowStatus } from '@prisma/client';

export class UpdateBorrowRequestDto {
  @IsEnum(BorrowStatus)
  status!: BorrowStatus;

  @IsOptional()
  @IsDateString()
  dueDate?: string;
}
