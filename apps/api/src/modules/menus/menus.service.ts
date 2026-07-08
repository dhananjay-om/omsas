import { Injectable, Logger } from '@nestjs/common';
import { Menu, MenuItem, MenuLinkType } from '@prisma/client';
import { PrismaClientKnownRequestError } from '@prisma/client/runtime/library';

import { AppException } from '../../common/app-exception.js';
import { PrismaService } from '../../infrastructure/prisma.service.js';

import {
  CreateMenuDto,
  CreateMenuItemDto,
  UpdateMenuDto,
  UpdateMenuItemDto,
} from './dto/index.js';

// ---------------------------------------------------------------------------
// Response DTO shapes
// ---------------------------------------------------------------------------

export interface MenuItemDto {
  id: string;
  menu_id: string;
  tenant_id: string;
  parent_id: string | null;
  title: string;
  link_type: MenuLinkType;
  link_value: string | null;
  position: number;
  created_at: string;
  children: MenuItemDto[];
}

export interface MenuDto {
  id: string;
  tenant_id: string;
  store_id: string;
  title: string;
  handle: string;
  item_count: number;
  created_at: string;
  updated_at: string;
}

export interface MenuDetailDto extends Omit<MenuDto, 'item_count'> {
  items: MenuItemDto[];
}

// ---------------------------------------------------------------------------
// Internal Prisma payload shape
// ---------------------------------------------------------------------------

type MenuRow = Menu & { _count: { items: number } };

// ---------------------------------------------------------------------------
// Service
// ---------------------------------------------------------------------------

@Injectable()
export class MenusService {
  private readonly logger = new Logger(MenusService.name);

  constructor(private readonly prisma: PrismaService) {}

  // ── List ──────────────────────────────────────────────────────────────────

  async list(tenantId: string, storeId: string): Promise<MenuDto[]> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const menus = await tx.menu.findMany({
        where: { tenant_id: tenantId, store_id: storeId },
        include: { _count: { select: { items: true } } },
        orderBy: { created_at: 'asc' },
      });
      return menus.map((m) => this.toDto(m as MenuRow));
    });
  }

  // ── Find one ──────────────────────────────────────────────────────────────

  async findOne(tenantId: string, storeId: string, id: string): Promise<MenuDetailDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const menu = await tx.menu.findFirst({
        where: { id, tenant_id: tenantId, store_id: storeId },
      });
      if (!menu) {
        throw new AppException('NOT_FOUND', 'Menu not found');
      }

      // Load all items flat, then build the nested tree in code.
      const items = await tx.menuItem.findMany({
        where: { menu_id: id, tenant_id: tenantId },
        orderBy: { position: 'asc' },
      });

      return {
        id: menu.id,
        tenant_id: menu.tenant_id,
        store_id: menu.store_id,
        title: menu.title,
        handle: menu.handle,
        created_at: menu.created_at.toISOString(),
        updated_at: menu.updated_at.toISOString(),
        items: this.buildItemTree(items, null),
      };
    });
  }

  // ── Create ────────────────────────────────────────────────────────────────

  async create(tenantId: string, storeId: string, dto: CreateMenuDto): Promise<MenuDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const handleTaken = await tx.menu.findUnique({
        where: { store_id_handle: { store_id: storeId, handle: dto.handle } },
      });
      if (handleTaken) {
        throw new AppException('CONFLICT', 'Menu handle is already taken for this store', {
          field: 'handle',
        });
      }

      try {
        const menu = await tx.menu.create({
          data: {
            tenant_id: tenantId,
            store_id: storeId,
            title: dto.title,
            handle: dto.handle,
          },
          include: { _count: { select: { items: true } } },
        });

        this.logger.log({ menuId: menu.id, storeId }, 'Menu created');
        return this.toDto(menu as MenuRow);
      } catch (err) {
        if (err instanceof PrismaClientKnownRequestError && err.code === 'P2002') {
          throw new AppException('CONFLICT', 'Menu handle is already taken for this store', {
            field: 'handle',
          });
        }
        throw err;
      }
    });
  }

  // ── Update ────────────────────────────────────────────────────────────────

  async update(
    tenantId: string,
    storeId: string,
    id: string,
    dto: UpdateMenuDto,
  ): Promise<MenuDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const existing = await tx.menu.findFirst({
        where: { id, tenant_id: tenantId, store_id: storeId },
      });
      if (!existing) {
        throw new AppException('NOT_FOUND', 'Menu not found');
      }

      try {
        const updated = await tx.menu.update({
          where: { id },
          data: {
            ...(dto.title !== undefined && { title: dto.title }),
            ...(dto.handle !== undefined && { handle: dto.handle }),
          },
          include: { _count: { select: { items: true } } },
        });

        this.logger.log({ menuId: id, patch: Object.keys(dto) }, 'Menu updated');
        return this.toDto(updated as MenuRow);
      } catch (err) {
        if (err instanceof PrismaClientKnownRequestError && err.code === 'P2002') {
          throw new AppException('CONFLICT', 'Menu handle is already taken for this store', {
            field: 'handle',
          });
        }
        throw err;
      }
    });
  }

  // ── Remove ────────────────────────────────────────────────────────────────

  async remove(tenantId: string, storeId: string, id: string): Promise<void> {
    await this.prisma.withTenantContext(tenantId, async (tx) => {
      const existing = await tx.menu.findFirst({
        where: { id, tenant_id: tenantId, store_id: storeId },
      });
      if (!existing) {
        throw new AppException('NOT_FOUND', 'Menu not found');
      }

      // Cascade via FK onDelete: Cascade handles MenuItem rows.
      await tx.menu.delete({ where: { id } });
      this.logger.log({ menuId: id, storeId }, 'Menu deleted');
    });
  }

  // ── Items ─────────────────────────────────────────────────────────────────

  async addItem(
    tenantId: string,
    storeId: string,
    menuId: string,
    dto: CreateMenuItemDto,
  ): Promise<MenuItemDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const menu = await tx.menu.findFirst({
        where: { id: menuId, tenant_id: tenantId, store_id: storeId },
      });
      if (!menu) {
        throw new AppException('NOT_FOUND', 'Menu not found');
      }

      const item = await tx.menuItem.create({
        data: {
          menu_id: menuId,
          tenant_id: tenantId,
          title: dto.title,
          ...(dto.parent_id !== undefined && { parent_id: dto.parent_id }),
          ...(dto.link_type !== undefined && { link_type: dto.link_type }),
          ...(dto.link_value !== undefined && { link_value: dto.link_value }),
          position: dto.position ?? 0,
        },
      });

      this.logger.log({ menuId, itemId: item.id }, 'Menu item created');
      return this.toItemDto(item, []);
    });
  }

  async updateItem(
    tenantId: string,
    menuId: string,
    itemId: string,
    dto: UpdateMenuItemDto,
  ): Promise<MenuItemDto> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const item = await tx.menuItem.findFirst({
        where: { id: itemId, menu_id: menuId, tenant_id: tenantId },
      });
      if (!item) {
        throw new AppException('NOT_FOUND', 'Menu item not found');
      }

      const updated = await tx.menuItem.update({
        where: { id: itemId },
        data: {
          ...(dto.title !== undefined && { title: dto.title }),
          ...(dto.parent_id !== undefined && { parent_id: dto.parent_id }),
          ...(dto.link_type !== undefined && { link_type: dto.link_type }),
          ...(dto.link_value !== undefined && { link_value: dto.link_value }),
          ...(dto.position !== undefined && { position: dto.position }),
        },
      });

      this.logger.log({ menuId, itemId, patch: Object.keys(dto) }, 'Menu item updated');
      return this.toItemDto(updated, []);
    });
  }

  async removeItem(tenantId: string, menuId: string, itemId: string): Promise<void> {
    await this.prisma.withTenantContext(tenantId, async (tx) => {
      const item = await tx.menuItem.findFirst({
        where: { id: itemId, menu_id: menuId, tenant_id: tenantId },
      });
      if (!item) {
        throw new AppException('NOT_FOUND', 'Menu item not found');
      }

      await tx.menuItem.delete({ where: { id: itemId } });
      this.logger.log({ menuId, itemId }, 'Menu item deleted');
    });
  }

  async reorderItems(
    tenantId: string,
    menuId: string,
    items: Array<{ id: string; position: number }>,
  ): Promise<void> {
    await this.prisma.withTenantContext(tenantId, async (tx) => {
      // Verify all supplied IDs belong to this menu and tenant before writing.
      const existing = await tx.menuItem.findMany({
        where: {
          id: { in: items.map((i) => i.id) },
          menu_id: menuId,
          tenant_id: tenantId,
        },
        select: { id: true },
      });

      const existingIds = new Set(existing.map((e) => e.id));
      const missing = items.find((i) => !existingIds.has(i.id));
      if (missing) {
        throw new AppException('NOT_FOUND', `Menu item not found: ${missing.id}`);
      }

      await Promise.all(
        items.map((entry) =>
          tx.menuItem.update({
            where: { id: entry.id },
            data: { position: entry.position },
          }),
        ),
      );

      this.logger.log({ menuId, count: items.length }, 'Menu items reordered');
    });
  }

  // ── Private helpers ───────────────────────────────────────────────────────

  /**
   * Recursively build a tree from a flat list of items sorted by position.
   * Root items have `parent_id === null`.
   */
  private buildItemTree(items: MenuItem[], parentId: string | null): MenuItemDto[] {
    return items
      .filter((item) => item.parent_id === parentId)
      .map((item) => this.toItemDto(item, this.buildItemTree(items, item.id)));
  }

  private toDto(raw: MenuRow): MenuDto {
    return {
      id: raw.id,
      tenant_id: raw.tenant_id,
      store_id: raw.store_id,
      title: raw.title,
      handle: raw.handle,
      item_count: raw._count.items,
      created_at: raw.created_at.toISOString(),
      updated_at: raw.updated_at.toISOString(),
    };
  }

  private toItemDto(raw: MenuItem, children: MenuItemDto[]): MenuItemDto {
    return {
      id: raw.id,
      menu_id: raw.menu_id,
      tenant_id: raw.tenant_id,
      parent_id: raw.parent_id ?? null,
      title: raw.title,
      link_type: raw.link_type,
      link_value: raw.link_value ?? null,
      position: raw.position,
      created_at: raw.created_at.toISOString(),
      children,
    };
  }
}
