import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';

import { TenantContext } from '../../tenancy/tenant-context.js';
import { TenantGuard } from '../../tenancy/tenant.guard.js';

import { OnboardingService } from './onboarding.service.js';

@ApiTags('onboarding')
@ApiBearerAuth()
@UseGuards(TenantGuard)
@Controller({ path: 'onboarding', version: '1' })
export class OnboardingController {
  constructor(
    private readonly onboardingService: OnboardingService,
    private readonly ctx: TenantContext,
  ) {}

  @Get('steps')
  @ApiOperation({ summary: 'Get onboarding checklist for the current tenant' })
  getSteps() {
    const tenantId = this.ctx.requireTenant();
    return this.onboardingService.getSteps(tenantId);
  }

  @Post('steps/:stepKey/complete')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Mark an onboarding step as complete' })
  @ApiParam({ name: 'stepKey', description: 'One of the predefined onboarding step keys' })
  completeStep(@Param('stepKey') stepKey: string) {
    const tenantId = this.ctx.requireTenant();
    return this.onboardingService.completeStep(tenantId, stepKey);
  }

  @Delete('steps/:stepKey/complete')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Mark an onboarding step as incomplete (for testing/reset)' })
  @ApiParam({ name: 'stepKey', description: 'One of the predefined onboarding step keys' })
  uncompleteStep(@Param('stepKey') stepKey: string) {
    const tenantId = this.ctx.requireTenant();
    return this.onboardingService.uncompleteStep(tenantId, stepKey);
  }
}
