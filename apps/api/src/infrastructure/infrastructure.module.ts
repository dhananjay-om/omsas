import { Global, Module } from '@nestjs/common';

import { EmailService } from './email.service.js';
import { PrismaService } from './prisma.service.js';
import { RedisService } from './redis.service.js';

@Global()
@Module({
  providers: [PrismaService, RedisService, EmailService],
  exports: [PrismaService, RedisService, EmailService],
})
export class InfrastructureModule {}
