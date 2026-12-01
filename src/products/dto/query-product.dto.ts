import { IsIn, IsOptional, IsString } from 'class-validator';
import type { ProductStatus } from '../product.interface.js';

export class QueryProductDto {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsIn(['active', 'inactive'])
  status?: ProductStatus;
}
