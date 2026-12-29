# File storage setup (Cloudflare R2)

Receipts and profile photos are stored in a private R2 bucket. Until these steps are done, everything else in the app works and uploads show "File storage is not set up yet".

1. In the Cloudflare dashboard, open **R2** and create a bucket. Leave public access **off**.
2. Create an R2 API token with **Object Read & Write**, limited to that bucket.
3. In the bucket's **Settings > CORS policy**, add the policy below. Replace the first origin with your site's address:

   ```json
   [
     {
       "AllowedOrigins": ["https://your-domain.example", "http://localhost:3000"],
       "AllowedMethods": ["PUT"],
       "AllowedHeaders": ["content-type"],
       "MaxAgeSeconds": 3600
     }
   ]
   ```

4. Add these variables to your host, and to `.env.local` for development:
   `R2_ACCOUNT_ID`, `R2_BUCKET`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`.
5. Redeploy.

## How it works

- The browser asks `/api/uploads` for a signed link that lasts 5 minutes and is tied to one file's type and size, then uploads straight to R2.
- When a transaction or profile is saved, the server checks the stored file's real type and size.
- `/api/files/...` opens a file only for the user who uploaded it.
- Limits: JPEG, PNG, WebP or PDF, 10 MB per file, 10 files per transaction.
- File details are kept as JSON in the `receiptUrl` column of the `transactions` sheet, so no new column is needed.
