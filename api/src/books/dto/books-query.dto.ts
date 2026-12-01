import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Min } from 'class-validator';

export class BooksQueryDto {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) genreId?: number;
  @IsOptional() @IsString() search?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page = 1;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) limit = 20;
  @IsOptional() @IsIn(['title', 'author']) sortBy: 'title' | 'author' = 'title';
}
