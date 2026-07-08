import { Module } from '@nestjs/common';

import { TenantGuard } from '../../tenancy/tenant.guard.js';

import { TaxController, TaxReferenceController } from './tax.controller.js';
import { TaxService } from './tax.service.js';

@Module({
  controllers: [TaxController, TaxReferenceController],
  providers: [TaxService, TenantGuard],
  exports: [TaxService],
})
export class TaxModule {}
