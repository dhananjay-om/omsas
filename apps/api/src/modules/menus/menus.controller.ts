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
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { TenantContext } from '../../tenancy/tenant-context.js';
import { TenantGuard } from '../../tenancy/tenant.guard.js';

import {
  CreateMenuDto,
  CreateMenuItemDto,
  ReorderItemsDto,
  UpdateMenuDto,
  UpdateMenuItemDto,
} from './dto/index.js';
import { MenusService } from './menus.service.js';

@ApiTags('cms')
@ApiBearerAuth()
@UseGuards(TenantGuard)
@Controller({ path: 'stores/:storeId/menus', version: '1' })
export class MenusController {
  constructor(
    private readonly menusService: MenusService,
    private readonly ctx: TenantContext,
  ) {}

  // ── Menu CRUD ─────────────────────────────────────────────────────────────

  @Get()
  @ApiOperation({ summary: 'List all menus for a store' })
  list(@Param('storeId') storeId: string) {
    const tenantId = this.ctx.requireTenant();
    return this.menusService.list(tenantId, storeId);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new menu' })
  create(@Param('storeId') storeId: string, @Body() body: CreateMenuDto) {
    const tenantId = this.ctx.requireTenant();
    return this.menusService.create(tenantId, storeId, body);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a menu by ID (includes nested item tree)' })
  findOne(@Param('storeId') storeId: string, @Param('id') id: string) {
    const tenantId = this.ctx.requireTenant();
    return this.menusService.findOne(tenantId, storeId, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a menu' })
  update(
    @Param('storeId') storeId: string,
    @Param('id') id: string,
    @Body() body: UpdateMenuDto,
  ) {
    const tenantId = this.ctx.requireTenant();
    return this.menusService.update(tenantId, storeId, id, body);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a menu (cascades to all items)' })
  async remove(@Param('storeId') storeId: string, @Param('id') id: string) {
    const tenantId = this.ctx.requireTenant();
    await this.menusService.remove(tenantId, storeId, id);
  }

  // ── Item sub-resources ────────────────────────────────────────────────────

  @Post(':id/items')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Add an item to a menu' })
  addItem(
    @Param('storeId') storeId: string,
    @Param('id') menuId: string,
    @Body() body: CreateMenuItemDto,
  ) {
    const tenantId = this.ctx.requireTenant();
    return this.menusService.addItem(tenantId, storeId, menuId, body);
  }

  @Patch(':id/items/:itemId')
  @ApiOperation({ summary: 'Update a menu item' })
  updateItem(
    @Param('id') menuId: string,
    @Param('itemId') itemId: string,
    @Body() body: UpdateMenuItemDto,
  ) {
    const tenantId = this.ctx.requireTenant();
    return this.menusService.updateItem(tenantId, menuId, itemId, body);
  }

  @Delete(':id/items/:itemId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a menu item' })
  async removeItem(@Param('id') menuId: string, @Param('itemId') itemId: string) {
    const tenantId = this.ctx.requireTenant();
    await this.menusService.removeItem(tenantId, menuId, itemId);
  }

  @Post(':id/items/reorder')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Batch-update item positions' })
  async reorderItems(@Param('id') menuId: string, @Body() body: ReorderItemsDto) {
    const tenantId = this.ctx.requireTenant();
    await this.menusService.reorderItems(tenantId, menuId, body.items);
  }
}
