export interface ImageFile { width: number; webp: string; avif: string }
export interface ProductImage { files: ImageFile[]; alt?: string; type: 'main' | 'live'; order: number; blurDataURL?: string; width?: number; height?: number }
export interface SizeStock { size: string; stock: number }
export interface Variant { _id: string; colorName: string; colorHex: string; images: ProductImage[]; sizes: SizeStock[] }
export interface Category { _id: string; name: string; slug: string; description?: string; coverImage?: string; sortOrder: number }
export interface Product {
  _id: string; name: string; slug: string; category: Pick<Category, '_id' | 'name' | 'slug'> | string;
  description: string; fabric: string; fit: string; careInstructions: string;
  basePrice: number; compareAtPrice?: number | null; tags: string[];
  isFeatured: boolean; isNewArrival: boolean; variants: Variant[]; related?: Product[];
}
export interface Paged<T> { items: T[]; page: number; pages: number; total: number }
