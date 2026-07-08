import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { TenantContext } from '../../tenancy/tenant-context.js';
import { TenantGuard } from '../../tenancy/tenant.guard.js';

import {
  CreateBlogPostDto,
  CreatePageDto,
  ListBlogPostsQueryDto,
  UpdateBlogPostDto,
  UpdatePageDto,
} from './dto/index.js';
import { CmsService } from './cms.service.js';

@ApiTags('cms')
@ApiBearerAuth()
@UseGuards(TenantGuard)
@Controller({ path: 'stores/:storeId/pages', version: '1' })
export class PagesController {
  constructor(
    private readonly cmsService: CmsService,
    private readonly ctx: TenantContext,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List pages for a store' })
  list(@Param('storeId') storeId: string) {
    const tenantId = this.ctx.requireTenant();
    return this.cmsService.listPages(tenantId, storeId);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a page' })
  create(@Param('storeId') storeId: string, @Body() body: CreatePageDto) {
    const tenantId = this.ctx.requireTenant();
    return this.cmsService.createPage(tenantId, storeId, body);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a page by ID' })
  findOne(@Param('storeId') storeId: string, @Param('id') id: string) {
    const tenantId = this.ctx.requireTenant();
    return this.cmsService.findPage(tenantId, storeId, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a page' })
  update(
    @Param('storeId') storeId: string,
    @Param('id') id: string,
    @Body() body: UpdatePageDto,
  ) {
    const tenantId = this.ctx.requireTenant();
    return this.cmsService.updatePage(tenantId, storeId, id, body);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Soft-delete a page' })
  async remove(@Param('storeId') storeId: string, @Param('id') id: string) {
    const tenantId = this.ctx.requireTenant();
    await this.cmsService.removePage(tenantId, storeId, id);
  }
}

@ApiTags('cms')
@ApiBearerAuth()
@UseGuards(TenantGuard)
@Controller({ path: 'stores/:storeId/blog-posts', version: '1' })
export class BlogPostsController {
  constructor(
    private readonly cmsService: CmsService,
    private readonly ctx: TenantContext,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List blog posts for a store' })
  list(@Param('storeId') storeId: string, @Query() query: ListBlogPostsQueryDto) {
    const tenantId = this.ctx.requireTenant();
    return this.cmsService.listBlogPosts(tenantId, storeId, query);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a blog post' })
  create(@Param('storeId') storeId: string, @Body() body: CreateBlogPostDto) {
    const tenantId = this.ctx.requireTenant();
    return this.cmsService.createBlogPost(tenantId, storeId, body);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a blog post by ID' })
  findOne(@Param('storeId') storeId: string, @Param('id') id: string) {
    const tenantId = this.ctx.requireTenant();
    return this.cmsService.findBlogPost(tenantId, storeId, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a blog post' })
  update(
    @Param('storeId') storeId: string,
    @Param('id') id: string,
    @Body() body: UpdateBlogPostDto,
  ) {
    const tenantId = this.ctx.requireTenant();
    return this.cmsService.updateBlogPost(tenantId, storeId, id, body);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Soft-delete a blog post' })
  async remove(@Param('storeId') storeId: string, @Param('id') id: string) {
    const tenantId = this.ctx.requireTenant();
    await this.cmsService.removeBlogPost(tenantId, storeId, id);
  }
}
