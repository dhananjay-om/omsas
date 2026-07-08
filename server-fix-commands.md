# Server Fix Commands

Run all these commands on the server as the `omsas` user from `~/omsaas`.

---

## 1. Fix storage.service.ts (S3 public URL)

```bash
sed -i 's/private readonly endpoint: string;/private readonly endpoint: string;\n  private readonly publicBaseUrl: string;/' ~/omsaas/apps/api/src/infrastructure/storage.service.ts

sed -i "s/this.bucket = config.get<string>('S3_BUCKET', 'omsaas-dev');/this.bucket = config.get<string>('S3_BUCKET', 'omsaas-dev');\n    this.publicBaseUrl = config.get<string>('S3_PUBLIC_URL', this.endpoint);/" ~/omsaas/apps/api/src/infrastructure/storage.service.ts

sed -i 's|const url = `${this.endpoint}/${this.bucket}/${key}`;|const url = `${this.publicBaseUrl}/${this.bucket}/${key}`;|' ~/omsaas/apps/api/src/infrastructure/storage.service.ts
```

Verify:

```bash
grep -n "publicBaseUrl\|url = " ~/omsaas/apps/api/src/infrastructure/storage.service.ts
```

---

## 2. Add Nginx proxy for MinIO

Edit your Nginx config:

```bash
sudo nano /etc/nginx/sites-available/omsas.iitpl.com
```

Add this block **inside** the `server { ... }` block (before the closing `}`):

```nginx
location /minio-files/ {
    proxy_pass http://localhost:9000/;
    proxy_set_header Host localhost:9000;
    proxy_buffering off;
}
```

Test and reload Nginx:

```bash
sudo nginx -t && sudo systemctl reload nginx
```

---

## 3. Set up MinIO bucket (public read)

```bash
docker exec omsaas-minio mc alias set local http://localhost:9000 omsaas omsaas_dev_secret
docker exec omsaas-minio mc mb local/omsaas-dev --ignore-existing
docker exec omsaas-minio mc anonymous set public local/omsaas-dev
```

---

## 4. Update .env on server

```bash
grep -q 'S3_PUBLIC_URL' ~/omsaas/.env || echo 'S3_PUBLIC_URL=https://omsas.iitpl.com/minio-files' >> ~/omsaas/.env
grep -q 'STOREFRONT_BASE_URL' ~/omsaas/.env || echo 'STOREFRONT_BASE_URL=https://omsas.iitpl.com' >> ~/omsaas/.env
```

---

## 5. Rebuild API and restart

```bash
cd ~/omsaas
pnpm --filter @omsaas/api build
export S3_PUBLIC_URL=https://omsas.iitpl.com/minio-files
export STOREFRONT_BASE_URL=https://omsas.iitpl.com
pm2 restart omsaas-api --update-env
pm2 save
```

---

## 6. Fix existing broken image URLs in database

```bash
export DATABASE_URL="postgresql://omsaas:omsaas_dev@localhost:5434/omsaas?schema=public"

psql "$DATABASE_URL" -c "UPDATE banners SET image_url = REPLACE(image_url, 'http://localhost:9000', 'https://omsas.iitpl.com/minio-files') WHERE image_url LIKE 'http://localhost:9000%';"

psql "$DATABASE_URL" -c "UPDATE banners SET mobile_image_url = REPLACE(mobile_image_url, 'http://localhost:9000', 'https://omsas.iitpl.com/minio-files') WHERE mobile_image_url LIKE 'http://localhost:9000%';"

psql "$DATABASE_URL" -c "UPDATE product_media SET url = REPLACE(url, 'http://localhost:9000', 'https://omsas.iitpl.com/minio-files') WHERE url LIKE 'http://localhost:9000%';"

psql "$DATABASE_URL" -c "UPDATE collections SET image_url = REPLACE(image_url, 'http://localhost:9000', 'https://omsas.iitpl.com/minio-files') WHERE image_url LIKE 'http://localhost:9000%';"

psql "$DATABASE_URL" -c "UPDATE brands SET logo_url = REPLACE(logo_url, 'http://localhost:9000', 'https://omsas.iitpl.com/minio-files') WHERE logo_url LIKE 'http://localhost:9000%';"

psql "$DATABASE_URL" -c "UPDATE categories SET image_url = REPLACE(image_url, 'http://localhost:9000', 'https://omsas.iitpl.com/minio-files') WHERE image_url LIKE 'http://localhost:9000%';"
```

---

## 7. Check migration status (if needed)

```bash
cd ~/omsaas/apps/api
export DATABASE_URL="postgresql://omsaas:omsaas_dev@localhost:5434/omsaas?schema=public"
npx prisma migrate status
npx prisma migrate deploy
```

---

## 8. Standard rebuild procedure (use this every time)

Always rebuild from the monorepo root using `pnpm --filter`. This automatically loads the root `.env` so `NEXT_PUBLIC_API_BASE_URL` is baked in correctly. Never use `npx next build` directly.

```bash
# Make sure root .env has the public API URL (run once)
grep -q 'NEXT_PUBLIC_API_BASE_URL' ~/omsaas/.env || echo 'NEXT_PUBLIC_API_BASE_URL=https://omsas.iitpl.com' >> ~/omsaas/.env

cd ~/omsaas

# Rebuild API
pnpm --filter @omsaas/api build
pm2 restart omsaas-api --update-env

# Rebuild storefront
pnpm --filter @omsaas/storefront build
pm2 restart omsaas-storefront

# Rebuild admin
pnpm --filter @omsaas/admin build
pm2 restart omsaas-admin
```

## 9. Fix existing products — set track_inventory=false on default variants

Run this SQL to make existing single-variant products purchasable:

```bash
export DATABASE_URL="postgresql://omsaas:omsaas_dev@localhost:5434/omsaas?schema=public"

psql "$DATABASE_URL" -c "
  UPDATE product_variants
  SET track_inventory = false
  WHERE deleted_at IS NULL
    AND option1_value_id IS NULL
    AND option2_value_id IS NULL
    AND option3_value_id IS NULL;
"
```

## 14. Deploy product media improvements (multi-upload, thumbnail, delete confirm, product delete)

After pulling latest code on the server:

```bash
cd ~/omsaas

# Rebuild SDK (setProductThumbnail method added)
pnpm --filter @omsaas/sdk build

# Rebuild API (setThumbnail endpoint added)
pnpm --filter @omsaas/api build
pm2 restart omsaas-api --update-env

# Rebuild admin (all UI improvements)
pnpm --filter @omsaas/admin build
pm2 restart omsaas-admin
```

---

## 13. Deploy product image file upload fix (after git pull)

After pulling latest code on the server:

```bash
cd ~/omsaas

# Rebuild SDK first (uploadFile method added)
pnpm --filter @omsaas/sdk build

# Rebuild admin (file upload button added to product media section)
pnpm --filter @omsaas/admin build
pm2 restart omsaas-admin
```

---

## 12. Fix admin/storefront lost API URL after rebuild

Run these when admin or storefront login/API stops working after a rebuild.

**Admin:**

```bash
cd ~/omsaas/apps/admin
echo 'NEXT_PUBLIC_API_BASE_URL=https://omsas.iitpl.com' > .env.local
npx next build
pm2 restart omsaas-admin
```

**Storefront:**

```bash
cd ~/omsaas/apps/storefront
echo 'NEXT_PUBLIC_API_BASE_URL=https://omsas.iitpl.com' > .env.local
npx next build
pm2 restart omsaas-storefront
```

> **Rule:** Always use `npx next build` from inside the app directory after `.env.local` is present. Never rebuild without it or the API URL will be blank.

---

## 10. Check all PM2 processes

```bash
pm2 list
pm2 logs omsaas-api --lines 30 --nostream
```

---

## 11. Fix existing products (add to cart) + rebuild all apps

**Step 1 — Fix existing products in database (removes inventory block):**

```bash
psql "postgresql://omsaas:omsaas_dev@localhost:5434/omsaas" -c "UPDATE product_variants SET track_inventory = false WHERE deleted_at IS NULL AND option1_value_id IS NULL AND option2_value_id IS NULL AND option3_value_id IS NULL;"
```

You should see `UPDATE X` as output.

**Step 2 — Rebuild storefront (isOutOfStock logic fix):**

```bash
cd ~/omsaas/apps/storefront && npx next build && pm2 restart omsaas-storefront
```

**Step 3 — Rebuild admin (variant image URL field):**

```bash
cd ~/omsaas/apps/admin && npx next build && pm2 restart omsaas-admin
```
