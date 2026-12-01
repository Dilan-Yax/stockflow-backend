export type ProductStatus = 'active' | 'inactive';

export interface Product {
  id: number;
  userId: number;
  sku: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  status: ProductStatus;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProductsSummary {
  totalProducts: number;
  activeProducts: number;
  totalUnits: number;
  inventoryValue: number;
  lowStockCount: number;
}

export interface ProductsListResponse {
  items: Product[];
  summary: ProductsSummary;
}
