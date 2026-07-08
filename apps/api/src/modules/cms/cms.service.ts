import { Injectable, Logger } from '@nestjs/common';
import { BlogPost, ContentStatus, Page, Prisma } from '@prisma/client';
import { PrismaClient } from '@prisma/client';

import { AppException } from '../../common/app-exception.js';
import { PrismaService } from '../../infrastructure/prisma.service.js';

import {
  CreateBlogPostDto,
  CreatePageDto,
  ListBlogPostsQueryDto,
  UpdateBlogPostDto,
  UpdatePageDto,
} from './dto/index.js';

// ---- Output DTO interfaces ----

export interface PageDto {
  id: string;
  tenant_id: string;
  store_id: string;
  title: string;
  handle: string;
  body_html: string | null;
  status: ContentStatus;
  seo_title: string | null;
  seo_description: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface BlogPostDto {
  id: string;
  tenant_id: string;
  store_id: string;
  title: string;
  handle: string;
  body_html: string | null;
  excerpt: string | null;
  author: string;
  status: ContentStatus;
  tags: string[];
  cover_image_url: string | null;
  seo_title: string | null;
  seo_description: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface BlogPostListResult {
  data: BlogPostDto[];
  meta: { total: number; page: number; limit: number };
}

@Injectable()
export class CmsService {
  private readonly logger = new Logger(CmsService.name);

  constructor(private readonly prisma: PrismaService) {}

  // ---- Pages ----

  async listPages(tenantId: string, storeId: string): Promise<PageDto[]> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      await this.assertStoreExists(tx, tenantId, storeId);

      const pages = await tx.page.findMany({
        where: { tenant_id: tenantId, store_id: storeId, deleted_at: null },
        orderBy: { created_at: 'desc' },
      });

      return pages.map((p) => this.toPageDto(p));
    });
  }

  async findPage(tenantId: string, storeId: string, id: string): Promise<PageDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const page = await tx.page.findFirst({
        where: { id, tenant_id: tenantId, store_id: storeId, deleted_at: null },
      });

      if (!page) {
        throw new AppException('NOT_FOUND', 'Page not found');
      }

      return this.toPageDto(page);
    });
  }

  async createPage(tenantId: string, storeId: string, dto: CreatePageDto): Promise<PageDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      await this.assertStoreExists(tx, tenantId, storeId);

      const handleTaken = await tx.page.findFirst({
        where: { store_id: storeId, handle: dto.handle, deleted_at: null },
        select: { id: true },
      });
      if (handleTaken) {
        throw new AppException('CONFLICT', 'Page handle is already taken in this store', {
          field: 'handle',
        });
      }

      const status = dto.status ?? ContentStatus.draft;
      const publishedAt = status === ContentStatus.published ? new Date() : undefined;

      const page = await tx.page.create({
        data: {
          tenant_id: tenantId,
          store_id: storeId,
          title: dto.title,
          handle: dto.handle,
          body_html: dto.body_html,
          status,
          seo_title: dto.seo_title,
          seo_description: dto.seo_description,
          published_at: publishedAt,
        },
      });

      this.logger.log({ pageId: page.id, storeId }, 'Page created');
      return this.toPageDto(page);
    });
  }

  async updatePage(
    tenantId: string,
    storeId: string,
    id: string,
    dto: UpdatePageDto,
  ): Promise<PageDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const existing = await tx.page.findFirst({
        where: { id, tenant_id: tenantId, store_id: storeId, deleted_at: null },
        select: { id: true, published_at: true },
      });
      if (!existing) {
        throw new AppException('NOT_FOUND', 'Page not found');
      }

      if (dto.handle !== undefined) {
        const handleTaken = await tx.page.findFirst({
          where: { store_id: storeId, handle: dto.handle, deleted_at: null, id: { not: id } },
          select: { id: true },
        });
        if (handleTaken) {
          throw new AppException('CONFLICT', 'Page handle is already taken in this store', {
            field: 'handle',
          });
        }
      }

      // Resolve published_at and status from the `published` flag or `status` field
      let publishedAtUpdate: Date | null | undefined = undefined;
      let statusUpdate: ContentStatus | undefined = dto.status;

      if (dto.published === true) {
        publishedAtUpdate = existing.published_at ?? new Date();
        statusUpdate = ContentStatus.published;
      } else if (dto.published === false) {
        publishedAtUpdate = null;
        statusUpdate = ContentStatus.draft;
      } else if (dto.status === ContentStatus.published && existing.published_at === null) {
        publishedAtUpdate = new Date();
      }

      const page = await tx.page.update({
        where: { id },
        data: {
          ...(dto.title !== undefined && { title: dto.title }),
          ...(dto.handle !== undefined && { handle: dto.handle }),
          ...(dto.body_html !== undefined && { body_html: dto.body_html }),
          ...(statusUpdate !== undefined && { status: statusUpdate }),
          ...(dto.seo_title !== undefined && { seo_title: dto.seo_title }),
          ...(dto.seo_description !== undefined && { seo_description: dto.seo_description }),
          ...(publishedAtUpdate !== undefined && { published_at: publishedAtUpdate }),
        },
      });

      this.logger.log({ pageId: id, patch: Object.keys(dto) }, 'Page updated');
      return this.toPageDto(page);
    });
  }

  async removePage(tenantId: string, storeId: string, id: string): Promise<void> {
    await this.prisma.withTenantContext(tenantId, async (tx) => {
      const page = await tx.page.findFirst({
        where: { id, tenant_id: tenantId, store_id: storeId, deleted_at: null },
        select: { id: true },
      });
      if (!page) {
        throw new AppException('NOT_FOUND', 'Page not found');
      }

      await tx.page.update({ where: { id }, data: { deleted_at: new Date() } });
      this.logger.log({ pageId: id }, 'Page soft-deleted');
    });
  }

  // ---- Blog Posts ----

  async listBlogPosts(
    tenantId: string,
    storeId: string,
    query?: ListBlogPostsQueryDto,
  ): Promise<BlogPostListResult> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      await this.assertStoreExists(tx, tenantId, storeId);

      const page = query?.page ?? 1;
      const limit = query?.limit ?? 25;
      const skip = (page - 1) * limit;

      const where: Prisma.BlogPostWhereInput = {
        tenant_id: tenantId,
        store_id: storeId,
        deleted_at: null,
        ...(query?.status !== undefined && { status: query.status }),
      };

      const [total, posts] = await Promise.all([
        tx.blogPost.count({ where }),
        tx.blogPost.findMany({
          where,
          orderBy: [{ published_at: 'desc' }, { created_at: 'desc' }],
          skip,
          take: limit,
        }),
      ]);

      return {
        data: posts.map((p) => this.toBlogPostDto(p)),
        meta: { total, page, limit },
      };
    });
  }

  async findBlogPost(tenantId: string, storeId: string, id: string): Promise<BlogPostDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const post = await tx.blogPost.findFirst({
        where: { id, tenant_id: tenantId, store_id: storeId, deleted_at: null },
      });

      if (!post) {
        throw new AppException('NOT_FOUND', 'Blog post not found');
      }

      return this.toBlogPostDto(post);
    });
  }

  async createBlogPost(
    tenantId: string,
    storeId: string,
    dto: CreateBlogPostDto,
  ): Promise<BlogPostDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      await this.assertStoreExists(tx, tenantId, storeId);

      const handleTaken = await tx.blogPost.findFirst({
        where: { store_id: storeId, handle: dto.handle, deleted_at: null },
        select: { id: true },
      });
      if (handleTaken) {
        throw new AppException('CONFLICT', 'Blog post handle is already taken in this store', {
          field: 'handle',
        });
      }

      const status = dto.status ?? ContentStatus.draft;
      const publishedAt = status === ContentStatus.published ? new Date() : undefined;

      const post = await tx.blogPost.create({
        data: {
          tenant_id: tenantId,
          store_id: storeId,
          title: dto.title,
          handle: dto.handle,
          body_html: dto.body_html,
          excerpt: dto.excerpt,
          author: dto.author,
          status,
          tags: dto.tags ?? [],
          cover_image_url: dto.cover_image_url,
          seo_title: dto.seo_title,
          seo_description: dto.seo_description,
          published_at: publishedAt,
        },
      });

      this.logger.log({ postId: post.id, storeId }, 'Blog post created');
      return this.toBlogPostDto(post);
    });
  }

  async updateBlogPost(
    tenantId: string,
    storeId: string,
    id: string,
    dto: UpdateBlogPostDto,
  ): Promise<BlogPostDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const existing = await tx.blogPost.findFirst({
        where: { id, tenant_id: tenantId, store_id: storeId, deleted_at: null },
        select: { id: true, published_at: true },
      });
      if (!existing) {
        throw new AppException('NOT_FOUND', 'Blog post not found');
      }

      if (dto.handle !== undefined) {
        const handleTaken = await tx.blogPost.findFirst({
          where: { store_id: storeId, handle: dto.handle, deleted_at: null, id: { not: id } },
          select: { id: true },
        });
        if (handleTaken) {
          throw new AppException('CONFLICT', 'Blog post handle is already taken in this store', {
            field: 'handle',
          });
        }
      }

      // Resolve published_at and status from the `published` flag or `status` field
      let publishedAtUpdate: Date | null | undefined = undefined;
      let statusUpdate: ContentStatus | undefined = dto.status;

      if (dto.published === true) {
        publishedAtUpdate = existing.published_at ?? new Date();
        statusUpdate = ContentStatus.published;
      } else if (dto.published === false) {
        publishedAtUpdate = null;
        statusUpdate = ContentStatus.draft;
      } else if (dto.status === ContentStatus.published && existing.published_at === null) {
        publishedAtUpdate = new Date();
      }

      const post = await tx.blogPost.update({
        where: { id },
        data: {
          ...(dto.title !== undefined && { title: dto.title }),
          ...(dto.handle !== undefined && { handle: dto.handle }),
          ...(dto.body_html !== undefined && { body_html: dto.body_html }),
          ...(dto.excerpt !== undefined && { excerpt: dto.excerpt }),
          ...(dto.author !== undefined && { author: dto.author }),
          ...(statusUpdate !== undefined && { status: statusUpdate }),
          ...(dto.tags !== undefined && { tags: dto.tags }),
          ...(dto.cover_image_url !== undefined && { cover_image_url: dto.cover_image_url }),
          ...(dto.seo_title !== undefined && { seo_title: dto.seo_title }),
          ...(dto.seo_description !== undefined && { seo_description: dto.seo_description }),
          ...(publishedAtUpdate !== undefined && { published_at: publishedAtUpdate }),
        },
      });

      this.logger.log({ postId: id, patch: Object.keys(dto) }, 'Blog post updated');
      return this.toBlogPostDto(post);
    });
  }

  async removeBlogPost(tenantId: string, storeId: string, id: string): Promise<void> {
    await this.prisma.withTenantContext(tenantId, async (tx) => {
      const post = await tx.blogPost.findFirst({
        where: { id, tenant_id: tenantId, store_id: storeId, deleted_at: null },
        select: { id: true },
      });
      if (!post) {
        throw new AppException('NOT_FOUND', 'Blog post not found');
      }

      await tx.blogPost.update({ where: { id }, data: { deleted_at: new Date() } });
      this.logger.log({ postId: id }, 'Blog post soft-deleted');
    });
  }

  // ---- Private helpers ----

  private async assertStoreExists(
    tx: PrismaClient,
    tenantId: string,
    storeId: string,
  ): Promise<void> {
    const store = await tx.store.findFirst({
      where: { id: storeId, tenant_id: tenantId, deleted_at: null },
      select: { id: true },
    });
    if (!store) {
      throw new AppException('NOT_FOUND', 'Store not found');
    }
  }

  private toPageDto(p: Page): PageDto {
    return {
      id: p.id,
      tenant_id: p.tenant_id,
      store_id: p.store_id,
      title: p.title,
      handle: p.handle,
      body_html: p.body_html,
      status: p.status,
      seo_title: p.seo_title,
      seo_description: p.seo_description,
      published_at: p.published_at?.toISOString() ?? null,
      created_at: p.created_at.toISOString(),
      updated_at: p.updated_at.toISOString(),
    };
  }

  private toBlogPostDto(p: BlogPost): BlogPostDto {
    return {
      id: p.id,
      tenant_id: p.tenant_id,
      store_id: p.store_id,
      title: p.title,
      handle: p.handle,
      body_html: p.body_html,
      excerpt: p.excerpt,
      author: p.author,
      status: p.status,
      tags: Array.isArray(p.tags) ? (p.tags as string[]) : [],
      cover_image_url: p.cover_image_url,
      seo_title: p.seo_title,
      seo_description: p.seo_description,
      published_at: p.published_at?.toISOString() ?? null,
      created_at: p.created_at.toISOString(),
      updated_at: p.updated_at.toISOString(),
    };
  }
}
