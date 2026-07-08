import { Module } from '@nestjs/common';
import { UploadController } from './upload.controller.js';
import { InfrastructureModule } from '../../infrastructure/infrastructure.module.js';

@Module({
  imports: [InfrastructureModule],
  controllers: [UploadController],
})
export class UploadModule {}
