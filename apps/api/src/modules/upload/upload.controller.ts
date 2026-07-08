import {
  Controller,
  Post,
  Param,
  Query,
  UploadedFile,
  UseInterceptors,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiConsumes, ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import { StorageService } from '../../infrastructure/storage.service.js';
import { TenantContext } from '../../tenancy/tenant-context.js';
import { TenantGuard } from '../../tenancy/tenant.guard.js';
import { UseGuards } from '@nestjs/common';

const ALLOWED_MIME = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
]);

const MAX_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

@ApiTags('Upload')
@UseGuards(TenantGuard)
@Controller({ path: 'stores/:storeId/upload', version: '1' })
export class UploadController {
  constructor(
    private readonly storage: StorageService,
    private readonly ctx: TenantContext,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Upload an image file and get back a CDN URL' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({ schema: { type: 'object', properties: { file: { type: 'string', format: 'binary' } } } })
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_SIZE_BYTES } }))
  async upload(
    @Param('storeId') storeId: string,
    @UploadedFile() file: Express.Multer.File,
    @Query('folder') folderHint?: string,
  ) {
    if (!file) throw new BadRequestException('No file uploaded');
    if (!ALLOWED_MIME.has(file.mimetype)) {
      throw new BadRequestException(`Unsupported type ${file.mimetype}. Allowed: jpeg, png, webp, gif, avif`);
    }

    const ALLOWED_FOLDERS = new Set(['banners', 'products', 'variants', 'collections', 'brands', 'categories', 'pages']);
    const slug = folderHint && ALLOWED_FOLDERS.has(folderHint) ? folderHint : 'banners';

    const tenantId = this.ctx.requireTenant();
    const folder = `tenants/${tenantId}/stores/${storeId}/${slug}`;
    return this.storage.upload(file.buffer, file.originalname, file.mimetype, folder);
  }
}
