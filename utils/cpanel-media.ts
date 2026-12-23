import "server-only";
import { createHmac } from "node:crypto";

const CPANEL_PATH = /^\d{4}-\d{2}-\d{2}\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.jpg$/i;

export function signedCpanelMediaUrl(path: string, ttlSeconds = 300): string | null {
  const uploadEndpoint = process.env.CDPS_CPANEL_UPLOAD_URL;
  const token = process.env.CDPS_CPANEL_UPLOAD_TOKEN;
  if (!uploadEndpoint || !token || !CPANEL_PATH.test(path)) return null;

  const expires = Math.floor(Date.now() / 1000) + ttlSeconds;
  const signature = createHmac("sha256", token).update(`${path}\n${expires}`).digest("hex");
  const url = new URL("media.php", uploadEndpoint);
  url.searchParams.set("path", path);
  url.searchParams.set("expires", String(expires));
  url.searchParams.set("signature", signature);
  return url.toString();
}
