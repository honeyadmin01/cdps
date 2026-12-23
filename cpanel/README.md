# cPanel photo storage bridge

CDPS keeps portfolio metadata in Supabase. Image bytes are forwarded by a protected Next.js API route and stored under the cPanel document root at:

```text
public_html/cdps-project/portfolio/YYYY-MM-DD/STUDENT_UUID/IMAGE_UUID.jpg
```

Direct browser access to that folder is blocked. The CDPS API checks that the signed-in account can read a portfolio containing the requested image path, then returns a short-lived signed URL on `lumizo.my.id`. The browser loads image bytes directly from the cPanel `media.php` endpoint.

## cPanel setup

1. Upload `cdps-project-upload.php` as `public_html/cdps-project/upload.php`.
2. Upload `cdps-project-media.php` as `public_html/cdps-project/media.php`.
3. Create `public_html/cdps-project/portfolio/` and upload `portfolio/.htaccess` there as `.htaccess`. Confirm the folder cannot be browsed publicly.
4. Copy `cdps-upload-config.php.example` to `/home/CPANEL_ACCOUNT/cdps-upload-config.php`, outside `public_html`.
5. Replace the example token with a random secret of at least 32 characters. Set `portfolio_dir` to the account's actual path, for example `/home/CPANEL_ACCOUNT/public_html/cdps-project/portfolio`.
6. In Vercel project `cdps-project`, set these Production environment variables:
   - `CDPS_CPANEL_UPLOAD_URL=https://lumizo.my.id/cdps-project/upload.php`
   - `CDPS_CPANEL_UPLOAD_TOKEN` to the same secret used by the PHP config.
7. Redeploy the Vercel project after setting the variables.

The PHP upload endpoint requires PHP with the `fileinfo` extension. Ensure `post_max_size` is greater than 2 MB. Opening `upload.php` directly in a browser should return `401`. Image URLs point to `https://lumizo.my.id/cdps-project/media.php?...` and include an HMAC signature that expires after five minutes.

The page URL `https://lumizo.my.id/cdps-project/portfolio` must also route to the CDPS Next.js deployment. cPanel file storage alone does not route that page to Vercel.
