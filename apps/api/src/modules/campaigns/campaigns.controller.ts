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

import { CreateCampaignDto, ListCampaignsQueryDto, UpdateCampaignDto } from './dto/index.js';
import { CampaignsService } from './campaigns.service.js';

@ApiTags('campaigns')
@ApiBearerAuth()
@UseGuards(TenantGuard)
@Controller({ path: 'stores/:storeId/campaigns', version: '1' })
export class CampaignsController {
  constructor(
    private readonly campaignsService: CampaignsService,
    private readonly ctx: TenantContext,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List email campaigns for a store' })
  list(@Param('storeId') storeId: string, @Query() query: ListCampaignsQueryDto) {
    const tenantId = this.ctx.requireTenant();
    return this.campaignsService.list(tenantId, storeId, query);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create an email campaign' })
  create(@Param('storeId') storeId: string, @Body() body: CreateCampaignDto) {
    const tenantId = this.ctx.requireTenant();
    return this.campaignsService.create(tenantId, storeId, body);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get an email campaign by ID' })
  findOne(@Param('storeId') storeId: string, @Param('id') id: string) {
    const tenantId = this.ctx.requireTenant();
    return this.campaignsService.findOne(tenantId, storeId, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update an email campaign (draft or scheduled only)' })
  update(
    @Param('storeId') storeId: string,
    @Param('id') id: string,
    @Body() body: UpdateCampaignDto,
  ) {
    const tenantId = this.ctx.requireTenant();
    return this.campaignsService.update(tenantId, storeId, id, body);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Hard-delete an email campaign (not sent or sending)' })
  remove(@Param('storeId') storeId: string, @Param('id') id: string) {
    const tenantId = this.ctx.requireTenant();
    return this.campaignsService.remove(tenantId, storeId, id);
  }

  @Post(':id/send')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Send a campaign immediately to all eligible customers' })
  send(@Param('storeId') storeId: string, @Param('id') id: string) {
    const tenantId = this.ctx.requireTenant();
    return this.campaignsService.send(tenantId, storeId, id);
  }
}
