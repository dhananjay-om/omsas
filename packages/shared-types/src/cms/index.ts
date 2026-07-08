import { z } from 'zod';

export const ContentStatusSchema = z.enum(['draft', 'published']);
export type ContentStatus = z.infer<typeof ContentStatusSchema>;

export const MenuLinkTypeSchema = z.enum(['url', 'page', 'collection', 'product', 'blog_post']);
export type MenuLinkType = z.infer<typeof MenuLinkTypeSchema>;

export const CreatePageSchema = z.object({
  title: z.string().min(1).max(320),
  handle: z.string().min(1).max(320).regex(/^[a-z0-9-]+$/),
  body_html: z.string().optional(),
  status: ContentStatusSchema.optional(),
  seo_title: z.string().optional(),
  seo_description: z.string().optional(),
});
export type CreatePageRequest = z.infer<typeof CreatePageSchema>;

export const UpdatePageSchema = CreatePageSchema.partial().extend({ published: z.boolean().optional() });
export type UpdatePageRequest = z.infer<typeof UpdatePageSchema>;

export const PageSchema = z.object({
  id: z.string().uuid(),
  store_id: z.string().uuid(),
  title: z.string(),
  handle: z.string(),
  body_html: z.string().nullable(),
  status: ContentStatusSchema,
  published_at: z.string().nullable(),
  created_at: z.string(),
});
export type Page = z.infer<typeof PageSchema>;

export const CreateBlogPostSchema = z.object({
  title: z.string().min(1).max(320),
  handle: z.string().min(1).max(320).regex(/^[a-z0-9-]+$/),
  body_html: z.string().optional(),
  excerpt: z.string().optional(),
  author: z.string().min(1).max(160),
  status: ContentStatusSchema.optional(),
  tags: z.array(z.string()).optional(),
  cover_image_url: z.string().optional(),
});
export type CreateBlogPostRequest = z.infer<typeof CreateBlogPostSchema>;

export const UpdateBlogPostSchema = CreateBlogPostSchema.partial().extend({ published: z.boolean().optional() });
export type UpdateBlogPostRequest = z.infer<typeof UpdateBlogPostSchema>;

export const BlogPostSchema = z.object({
  id: z.string().uuid(),
  store_id: z.string().uuid(),
  title: z.string(),
  handle: z.string(),
  excerpt: z.string().nullable(),
  author: z.string(),
  status: ContentStatusSchema,
  tags: z.array(z.string()),
  cover_image_url: z.string().nullable(),
  published_at: z.string().nullable(),
  created_at: z.string(),
});
export type BlogPost = z.infer<typeof BlogPostSchema>;

export const MenuItemSchema: z.ZodType<{
  id: string;
  menu_id: string;
  parent_id: string | null;
  title: string;
  link_type: string;
  link_value: string | null;
  position: number;
  children: unknown[];
}> = z.lazy(() =>
  z.object({
    id: z.string().uuid(),
    menu_id: z.string().uuid(),
    parent_id: z.string().uuid().nullable(),
    title: z.string(),
    link_type: MenuLinkTypeSchema,
    link_value: z.string().nullable(),
    position: z.number(),
    children: z.array(MenuItemSchema),
  }),
);
export type MenuItem = z.infer<typeof MenuItemSchema>;

export const MenuSchema = z.object({
  id: z.string().uuid(),
  store_id: z.string().uuid(),
  title: z.string(),
  handle: z.string(),
  item_count: z.number().optional(),
  items: z.array(MenuItemSchema).optional(),
  created_at: z.string(),
});
export type Menu = z.infer<typeof MenuSchema>;

export const StoredThemeSettingsSchema = z.object({
  id: z.string().uuid(),
  store_id: z.string().uuid(),
  theme_id: z.string(),
  settings: z.record(z.unknown()),
  updated_at: z.string(),
});
export type StoredThemeSettings = z.infer<typeof StoredThemeSettingsSchema>;
