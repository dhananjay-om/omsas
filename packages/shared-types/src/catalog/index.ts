import { z } from 'zod';

// Enums
export const ProductStatusSchema = z.enum(['draft', 'active', 'archived']);
export type ProductStatus = z.infer<typeof ProductStatusSchema>;

export const WeightUnitSchema = z.enum(['kg', 'g', 'lb', 'oz']);
export type WeightUnit = z.infer<typeof WeightUnitSchema>;

export const ProductMediaTypeSchema = z.enum(['image', 'video']);
export type ProductMediaType = z.infer<typeof ProductMediaTypeSchema>;

export const CollectionTypeSchema = z.enum(['manual', 'smart']);
export type CollectionType = z.infer<typeof CollectionTypeSchema>;

// Category
export const CreateCategorySchema = z.object({
  name: z.string().min(1).max(160),
  handle: z.string().min(1).max(160).regex(/^[a-z0-9-]+$/),
  description: z.string().optional(),
  parent_id: z.string().uuid().optional(),
  position: z.number().int().min(0).optional(),
});
export type CreateCategoryRequest = z.infer<typeof CreateCategorySchema>;
export const UpdateCategorySchema = CreateCategorySchema.partial();
export type UpdateCategoryRequest = z.infer<typeof UpdateCategorySchema>;
export const CategorySchema = z.object({
  id: z.string().uuid(),
  tenant_id: z.string().uuid(),
  store_id: z.string().uuid(),
  parent_id: z.string().uuid().nullable(),
  name: z.string(),
  handle: z.string(),
  description: z.string().nullable(),
  position: z.number(),
  created_at: z.string(),
});
export type Category = z.infer<typeof CategorySchema>;

// Brand
export const CreateBrandSchema = z.object({
  name: z.string().min(1).max(160),
  handle: z.string().min(1).max(160).regex(/^[a-z0-9-]+$/),
  description: z.string().optional(),
  logo_url: z.string().url().optional(),
});
export type CreateBrandRequest = z.infer<typeof CreateBrandSchema>;
export const UpdateBrandSchema = CreateBrandSchema.partial();
export type UpdateBrandRequest = z.infer<typeof UpdateBrandSchema>;
export const BrandSchema = z.object({
  id: z.string().uuid(),
  tenant_id: z.string().uuid(),
  store_id: z.string().uuid(),
  name: z.string(),
  handle: z.string(),
  description: z.string().nullable(),
  logo_url: z.string().nullable(),
  created_at: z.string(),
});
export type Brand = z.infer<typeof BrandSchema>;

// Product Option Value
export const ProductOptionValueSchema = z.object({
  id: z.string().uuid(),
  option_id: z.string().uuid(),
  value: z.string(),
  position: z.number(),
});
export type ProductOptionValue = z.infer<typeof ProductOptionValueSchema>;

// Product Option
export const ProductOptionSchema = z.object({
  id: z.string().uuid(),
  product_id: z.string().uuid(),
  name: z.string(),
  position: z.number(),
  values: z.array(ProductOptionValueSchema).optional(),
});
export type ProductOption = z.infer<typeof ProductOptionSchema>;

// Product Variant
export const CreateVariantSchema = z.object({
  sku: z.string().max(160).optional(),
  barcode: z.string().max(160).optional(),
  price: z.number().min(0),
  compare_at_price: z.number().min(0).optional(),
  cost: z.number().min(0).optional(),
  weight: z.number().min(0).optional(),
  weight_unit: WeightUnitSchema.optional(),
  inventory_quantity: z.number().int().optional(),
  track_inventory: z.boolean().optional(),
  continue_selling_when_out: z.boolean().optional(),
  option1_value_id: z.string().uuid().optional(),
  option2_value_id: z.string().uuid().optional(),
  option3_value_id: z.string().uuid().optional(),
  image_url: z.string().optional(),
  position: z.number().int().min(0).optional(),
});
export type CreateVariantRequest = z.infer<typeof CreateVariantSchema>;
export const UpdateVariantSchema = CreateVariantSchema.partial();
export type UpdateVariantRequest = z.infer<typeof UpdateVariantSchema>;
export const ProductVariantSchema = z.object({
  id: z.string().uuid(),
  product_id: z.string().uuid(),
  sku: z.string().nullable(),
  barcode: z.string().nullable(),
  price: z.string(), // Decimal serialized as string
  compare_at_price: z.string().nullable(),
  cost: z.string().nullable(),
  weight: z.string().nullable(),
  weight_unit: WeightUnitSchema,
  inventory_quantity: z.number(),
  track_inventory: z.boolean(),
  continue_selling_when_out: z.boolean(),
  option1_value_id: z.string().uuid().nullable(),
  option2_value_id: z.string().uuid().nullable(),
  option3_value_id: z.string().uuid().nullable(),
  image_url: z.string().nullable(),
  position: z.number(),
  created_at: z.string(),
});
export type ProductVariant = z.infer<typeof ProductVariantSchema>;

// Product Media
export const AddMediaSchema = z.object({
  url: z.string().url(),
  alt: z.string().max(320).optional(),
  type: ProductMediaTypeSchema.optional(),
  position: z.number().int().min(0).optional(),
});
export type AddMediaRequest = z.infer<typeof AddMediaSchema>;
export const ProductMediaSchema = z.object({
  id: z.string().uuid(),
  product_id: z.string().uuid(),
  url: z.string(),
  alt: z.string().nullable(),
  type: ProductMediaTypeSchema,
  position: z.number(),
  created_at: z.string(),
});
export type ProductMedia = z.infer<typeof ProductMediaSchema>;

// Product
export const CreateProductSchema = z.object({
  title: z.string().min(1).max(320),
  handle: z.string().min(1).max(320).regex(/^[a-z0-9-]+$/),
  description: z.string().optional(),
  status: ProductStatusSchema.optional(),
  vendor: z.string().max(160).optional(),
  product_type: z.string().max(160).optional(),
  tags: z.array(z.string()).optional(),
  category_id: z.string().uuid().optional(),
  brand_id: z.string().uuid().optional(),
  seo_title: z.string().max(320).optional(),
  seo_description: z.string().max(500).optional(),
});
export type CreateProductRequest = z.infer<typeof CreateProductSchema>;
export const UpdateProductSchema = CreateProductSchema.partial();
export type UpdateProductRequest = z.infer<typeof UpdateProductSchema>;
export const ProductSchema = z.object({
  id: z.string().uuid(),
  tenant_id: z.string().uuid(),
  store_id: z.string().uuid(),
  category_id: z.string().uuid().nullable(),
  brand_id: z.string().uuid().nullable(),
  title: z.string(),
  handle: z.string(),
  description: z.string().nullable(),
  status: ProductStatusSchema,
  vendor: z.string().nullable(),
  product_type: z.string().nullable(),
  tags: z.array(z.string()),
  seo_title: z.string().nullable(),
  seo_description: z.string().nullable(),
  published_at: z.string().nullable(),
  options: z.array(ProductOptionSchema).optional(),
  variants: z.array(ProductVariantSchema).optional(),
  media: z.array(ProductMediaSchema).optional(),
  variant_count: z.number().optional(),
  media_count: z.number().optional(),
  thumbnail_url: z.string().nullable().optional(),
  created_at: z.string(),
});
export type Product = z.infer<typeof ProductSchema>;

// Collection
export const CreateCollectionSchema = z.object({
  title: z.string().min(1).max(320),
  handle: z.string().min(1).max(320).regex(/^[a-z0-9-]+$/),
  description: z.string().optional(),
  type: CollectionTypeSchema.optional(),
  image_url: z.string().optional(),
});
export type CreateCollectionRequest = z.infer<typeof CreateCollectionSchema>;
export const UpdateCollectionSchema = CreateCollectionSchema.partial().extend({
  published: z.boolean().optional(),
});
export type UpdateCollectionRequest = z.infer<typeof UpdateCollectionSchema>;
export const CollectionSchema = z.object({
  id: z.string().uuid(),
  tenant_id: z.string().uuid(),
  store_id: z.string().uuid(),
  title: z.string(),
  handle: z.string(),
  description: z.string().nullable(),
  type: CollectionTypeSchema,
  image_url: z.string().nullable(),
  published_at: z.string().nullable(),
  product_count: z.number().optional(),
  created_at: z.string(),
});
export type Collection = z.infer<typeof CollectionSchema>;
