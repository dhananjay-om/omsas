import {
  Body,
  Controller,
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

import { CreateReturnDto, UpdateReturnDto } from './dto/index.js';
import { ReturnsService } from './returns.service.js';

@ApiTags('orders')
@ApiBearerAuth()
@UseGuards(TenantGuard)
@Controller({ path: 'stores/:storeId/orders/:orderId/returns', version: '1' })
export class ReturnsController {
  constructor(
    private readonly returnsService: ReturnsService,
    private readonly ctx: TenantContext,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List returns for an order' })
  listByOrder(@Param('orderId') orderId: string) {
    const tenantId = this.ctx.requireTenant();
    return this.returnsService.listByOrder(tenantId, orderId);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Request a return for an order' })
  create(
    @Param('storeId') storeId: string,
    @Param('orderId') orderId: string,
    @Body() body: CreateReturnDto,
  ) {
    const tenantId = this.ctx.requireTenant();
    return this.returnsService.create(tenantId, storeId, orderId, body);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a return (status, refund amount, notes)' })
  update(@Param('id') id: string, @Body() body: UpdateReturnDto) {
    const tenantId = this.ctx.requireTenant();
    return this.returnsService.update(tenantId, id, body);
  }

  @Post(':id/approve')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Approve a return request' })
  approve(@Param('id') id: string) {
    const tenantId = this.ctx.requireTenant();
    return this.returnsService.approve(tenantId, id);
  }

  @Post(':id/reject')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reject a return request' })
  reject(@Param('id') id: string) {
    const tenantId = this.ctx.requireTenant();
    return this.returnsService.reject(tenantId, id);
  }
}
