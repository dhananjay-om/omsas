import { Global, Module } from '@nestjs/common';

import { EmailService } from './email.service.js';
import { PrismaService } from './prisma.service.js';
import { RedisService } from './redis.service.js';
import { StorageService } from './storage.service.js';
import { JwtService } from '../modules/auth/jwt.service.js';

@Global()
@Module({
  providers: [PrismaService, RedisService, EmailService, JwtService, StorageService],
  exports: [PrismaService, RedisService, EmailService, JwtService, StorageService],
})
export class InfrastructureModule {}
