import { Injectable, Logger } from '@nestjs/common';
import { Domain, DomainSslStatus } from '@prisma/client';
import { PrismaClientKnownRequestError } from '@prisma/client/runtime/library';

import { AppException } from '../../common/app-exception.js';
import { PrismaService } from '../../infrastructure/prisma.service.js';

import { CreateDomainDto } from './dto/index.js';

export interface DomainDto {
  id: string;
  store_id: string;
  tenant_id: string;
  domain: string;
  is_primary: boolean;
  ssl_status: DomainSslStatus;
  verified_at: string | null;
  created_at: string;
  updated_at: string;
}

@Injectable()
export class DomainsService {
  private readonly logger = new Logger(DomainsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async list(tenantId: string, storeId: string): Promise<DomainDto[]> {
    return this.prisma.withTenantContext(tenantId, async (tx) => {
      const store = await tx.store.findFirst({
        where: { id: storeId, tenant_id: tenantId, deleted_at: null },
      });
      if (!store) {
        throw new AppException('NOT_FOUND', 'Store not found');
      }

      const domains = await tx.domain.findMany({
        where: { store_id: storeId, tenant_id: tenantId },
        orderBy: { created_at: 'asc' },
      });
      return domains.map((d) => this.toDto(d));
    });
  }

  async create(tenantId: string, storeId: string, dto: CreateDomainDto): Promise<DomainDto> {
    // Verify domain name is globally unique — bypass RLS to see across all tenants.
    const domainTaken = await this.prisma.withTenantContext(null, async (tx) => {
      return (await tx.domain.findUnique({ where: { domain: dto.domain } })) !== null;
    });
    if (domainTaken) {
      throw new AppException('CONFLICT', 'Domain is already registered by another store', {
        field: 'domain',
      });
    }

    try {
      return await this.prisma.withTenantContext(tenantId, async (tx) => {
        const store = await tx.store.findFirst({
          where: { id: storeId, tenant_id: tenantId, deleted_at: null },
        });
        if (!store) {
          throw new AppException('NOT_FOUND', 'Store not found');
        }

        // Demote existing primary domains for this store before setting the new one.
        if (dto.is_primary) {
          await tx.domain.updateMany({
            where: { store_id: storeId, tenant_id: tenantId, is_primary: true },
            data: { is_primary: false },
          });
        }

        const domain = await tx.domain.create({
          data: {
            store_id: storeId,
            tenant_id: tenantId,
            domain: dto.domain,
            is_primary: dto.is_primary ?? false,
          },
        });

        this.logger.log(
          { domainId: domain.id, domain: dto.domain, storeId },
          'SSL provisioning would be triggered here for ' + dto.domain,
        );

        return this.toDto(domain);
      });
    } catch (err) {
      // Catch race-condition between pre-check and insert.
      if (err instanceof PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new AppException('CONFLICT', 'Domain is already registered by another store', {
          field: 'domain',
        });
      }
      throw err;
    }
  }

  async remove(tenantId: string, storeId: string, domainId: string): Promise<void> {
    await this.prisma.withTenantContext(tenantId, async (tx) => {
      const domain = await tx.domain.findFirst({
        where: { id: domainId, store_id: storeId, tenant_id: tenantId },
      });
      if (!domain) {
        throw new AppException('NOT_FOUND', 'Domain not found');
      }

      await tx.domain.delete({ where: { id: domainId } });

      this.logger.log({ domainId, storeId }, 'Domain removed');
    });
  }

  private toDto(domain: Domain): DomainDto {
    return {
      id: domain.id,
      store_id: domain.store_id,
      tenant_id: domain.tenant_id,
      domain: domain.domain,
      is_primary: domain.is_primary,
      ssl_status: domain.ssl_status,
      verified_at: domain.verified_at?.toISOString() ?? null,
      created_at: domain.created_at.toISOString(),
      updated_at: domain.updated_at.toISOString(),
    };
  }
}
