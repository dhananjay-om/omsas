import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { randomUUID } from 'crypto';
import { extname } from 'path';

@Injectable()
export class StorageService {
  private readonly s3: S3Client;
  private readonly bucket: string;
  private readonly endpoint: string;

  private readonly publicBaseUrl: string;

  constructor(private readonly config: ConfigService) {
    this.endpoint = config.get<string>('S3_ENDPOINT', 'http://localhost:9000');
    this.bucket = config.get<string>('S3_BUCKET', 'omsaas-dev');
    // S3_PUBLIC_URL lets the public-facing image URL differ from the internal S3 endpoint
    // e.g. S3_ENDPOINT=http://localhost:9000, S3_PUBLIC_URL=https://cdn.example.com
    this.publicBaseUrl = config.get<string>('S3_PUBLIC_URL', this.endpoint);
    this.s3 = new S3Client({
      endpoint: this.endpoint,
      region: config.get<string>('S3_REGION', 'us-east-1'),
      credentials: {
        accessKeyId: config.get<string>('S3_ACCESS_KEY', 'omsaas'),
        secretAccessKey: config.get<string>('S3_SECRET_KEY', 'omsaas_dev_secret'),
      },
      forcePathStyle: config.get<boolean>('S3_FORCE_PATH_STYLE', true),
    });
  }

  async upload(
    buffer: Buffer,
    originalName: string,
    mimeType: string,
    folder: string,
  ): Promise<{ key: string; url: string }> {
    const ext = extname(originalName).toLowerCase() || '.bin';
    const key = `${folder}/${randomUUID()}${ext}`;

    await this.s3.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: buffer,
        ContentType: mimeType,
      }),
    );

    const url = `${this.publicBaseUrl}/${this.bucket}/${key}`;
    return { key, url };
  }

  async delete(key: string): Promise<void> {
    await this.s3.send(
      new DeleteObjectCommand({ Bucket: this.bucket, Key: key }),
    );
  }
}
