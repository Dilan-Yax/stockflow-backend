import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import type { ProductStatus } from '../product.interface.js';

export class UpdateProductDto {
  @IsOptional()
  @IsString({ message: 'El SKU debe ser un texto válido' })
  @MinLength(2, { message: 'El SKU debe tener al menos 2 caracteres' })
  @MaxLength(40, { message: 'El SKU no puede superar los 40 caracteres' })
  sku?: string;

  @IsOptional()
  @IsString({ message: 'El nombre debe ser un texto válido' })
  @MinLength(2, { message: 'El nombre debe tener al menos 2 caracteres' })
  @MaxLength(120, { message: 'El nombre no puede superar los 120 caracteres' })
  name?: string;

  @IsOptional()
  @IsString({ message: 'La categoría debe ser un texto válido' })
  @MinLength(2, { message: 'La categoría debe tener al menos 2 caracteres' })
  @MaxLength(60, { message: 'La categoría no puede superar los 60 caracteres' })
  category?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: 'El precio debe ser un número válido (máximo 2 decimales)' },
  )
  @Min(0, { message: 'El precio no puede ser negativo' })
  price?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'El stock debe ser un número entero' })
  @Min(0, { message: 'El stock no puede ser negativo' })
  stock?: number;

  @IsOptional()
  @IsIn(['active', 'inactive'], {
    message: 'El estado debe ser active o inactive',
  })
  status?: ProductStatus;

  @IsOptional()
  @IsString({ message: 'La descripción debe ser un texto válido' })
  @MaxLength(500, {
    message: 'La descripción no puede superar los 500 caracteres',
  })
  description?: string;
}
