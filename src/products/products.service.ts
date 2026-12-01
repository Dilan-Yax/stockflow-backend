import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DatabaseService } from '../database/database.service.js';
import { CreateProductDto } from './dto/create-product.dto.js';
import { QueryProductDto } from './dto/query-product.dto.js';
import { UpdateProductDto } from './dto/update-product.dto.js';
import {
  Product,
  ProductStatus,
  ProductsListResponse,
  ProductsSummary,
} from './product.interface.js';

interface ProductRow {
  id: number;
  user_id: number;
  sku: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  status: string;
  description: string;
  created_at: string;
  updated_at: string;
}

@Injectable()
export class ProductsService {
  constructor(private readonly database: DatabaseService) {}

  findAll(userId: number, query: QueryProductDto = {}): ProductsListResponse {
    const conditions: string[] = ['user_id = ?'];
    const params: Array<string | number> = [userId];

    if (query.search?.trim()) {
      const pattern = `%${query.search.trim()}%`;
      conditions.push('(name LIKE ? OR sku LIKE ? OR description LIKE ?)');
      params.push(pattern, pattern, pattern);
    }

    if (query.category?.trim()) {
      conditions.push('category = ?');
      params.push(query.category.trim());
    }

    if (query.status) {
      conditions.push('status = ?');
      params.push(query.status);
    }

    const sql = `
      SELECT id, user_id, sku, name, category, price, stock, status, description, created_at, updated_at
      FROM products
      WHERE ${conditions.join(' AND ')}
      ORDER BY id DESC
    `;

    const rows = this.database.connection
      .prepare(sql)
      .all(...params) as unknown as ProductRow[];
    const items = rows.map((row) => this.mapRow(row));

    const allRows = this.database.connection
      .prepare(
        `SELECT price, stock, status FROM products WHERE user_id = ?`,
      )
      .all(userId) as Array<{ price: number; stock: number; status: string }>;

    const summary = this.computeSummary(allRows);
    return { items, summary };
  }

  findOne(userId: number, id: number): Product {
    const row = this.database.connection
      .prepare(
        `SELECT id, user_id, sku, name, category, price, stock, status, description, created_at, updated_at
         FROM products
         WHERE id = ? AND user_id = ?`,
      )
      .get(id, userId) as ProductRow | undefined;

    if (!row) {
      throw new NotFoundException(`Producto #${id} no encontrado`);
    }

    return this.mapRow(row);
  }

  create(userId: number, dto: CreateProductDto): Product {
    const normalizedSku = dto.sku.trim().toUpperCase();
    this.ensureUniqueSku(userId, normalizedSku);

    const result = this.database.connection
      .prepare(
        `INSERT INTO products (user_id, sku, name, category, price, stock, status, description)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        userId,
        normalizedSku,
        dto.name.trim(),
        dto.category.trim(),
        Number(dto.price),
        Number(dto.stock),
        dto.status ?? 'active',
        dto.description?.trim() ?? '',
      );

    return this.findOne(userId, Number(result.lastInsertRowid));
  }

  update(userId: number, id: number, dto: UpdateProductDto): Product {
    const existing = this.findOne(userId, id);
    const nextSku = dto.sku ? dto.sku.trim().toUpperCase() : existing.sku;

    if (nextSku !== existing.sku) {
      this.ensureUniqueSku(userId, nextSku, id);
    }

    this.database.connection
      .prepare(
        `UPDATE products
         SET sku = ?,
             name = ?,
             category = ?,
             price = ?,
             stock = ?,
             status = ?,
             description = ?,
             updated_at = datetime('now')
         WHERE id = ? AND user_id = ?`,
      )
      .run(
        nextSku,
        dto.name !== undefined ? dto.name.trim() : existing.name,
        dto.category !== undefined ? dto.category.trim() : existing.category,
        dto.price !== undefined ? Number(dto.price) : existing.price,
        dto.stock !== undefined ? Number(dto.stock) : existing.stock,
        dto.status ?? existing.status,
        dto.description !== undefined
          ? dto.description.trim()
          : existing.description,
        id,
        userId,
      );

    return this.findOne(userId, id);
  }

  remove(userId: number, id: number): { deleted: true; id: number } {
    this.findOne(userId, id);
    this.database.connection
      .prepare(`DELETE FROM products WHERE id = ? AND user_id = ?`)
      .run(id, userId);

    return { deleted: true, id };
  }

  private ensureUniqueSku(
    userId: number,
    sku: string,
    excludeId?: number,
  ): void {
    const row = excludeId
      ? (this.database.connection
          .prepare(
            `SELECT id FROM products WHERE user_id = ? AND upper(sku) = upper(?) AND id != ?`,
          )
          .get(userId, sku, excludeId) as { id: number } | undefined)
      : (this.database.connection
          .prepare(
            `SELECT id FROM products WHERE user_id = ? AND upper(sku) = upper(?)`,
          )
          .get(userId, sku) as { id: number } | undefined);

    if (row) {
      throw new ConflictException(
        `Ya existe un producto con el SKU "${sku}"`,
      );
    }
  }

  private computeSummary(
    rows: Array<{ price: number; stock: number; status: string }>,
  ): ProductsSummary {
    let activeProducts = 0;
    let totalUnits = 0;
    let inventoryValue = 0;
    let lowStockCount = 0;

    for (const row of rows) {
      if (row.status === 'active') {
        activeProducts += 1;
      }
      totalUnits += row.stock;
      inventoryValue += row.price * row.stock;
      if (row.stock <= 5) {
        lowStockCount += 1;
      }
    }

    return {
      totalProducts: rows.length,
      activeProducts,
      totalUnits,
      inventoryValue: Math.round(inventoryValue * 100) / 100,
      lowStockCount,
    };
  }

  private mapRow(row: ProductRow): Product {
    return {
      id: row.id,
      userId: row.user_id,
      sku: row.sku,
      name: row.name,
      category: row.category,
      price: row.price,
      stock: row.stock,
      status: row.status as ProductStatus,
      description: row.description,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }
}
