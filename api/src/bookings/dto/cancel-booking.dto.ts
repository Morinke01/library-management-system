import { IsIn } from 'class-validator';

export class CancelBookingDto {
  @IsIn(['CANCELLED'])
  status!: 'CANCELLED';
}
