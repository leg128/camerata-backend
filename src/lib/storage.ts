import fs from "fs";
import path from "path";
import { env } from "../config/env";

export interface StorageDriver {
  save(buffer: Buffer, key: string, mime: string): Promise<string>; // returns url/path
  url(key: string): string;
  read(key: string): Promise<Buffer>;
}

class LocalStorage implements StorageDriver {
  private base = path.resolve(env.uploadsDir);
  constructor() {
    if (!fs.existsSync(this.base)) fs.mkdirSync(this.base, { recursive: true });
  }
  async save(buffer: Buffer, key: string, _mime: string): Promise<string> {
    const full = path.join(this.base, key);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, buffer);
    return `/files/${key}`;
  }
  url(key: string): string {
    return `/files/${key}`;
  }
  async read(key: string): Promise<Buffer> {
    return fs.readFileSync(path.join(this.base, key));
  }
}

// S3 minimal (optional) - fallback to local if not configured
class S3Storage implements StorageDriver {
  async save(buffer: Buffer, key: string, mime: string): Promise<string> {
    // dynamic import to avoid hard dep
    // @ts-ignore
    const aws: any = await import("@aws-sdk/client-s3").catch(() => null);
    if (!aws) throw new Error("S3 SDK not installed");
    const { S3Client, PutObjectCommand } = aws;
    const client = new S3Client({
      region: env.s3Region,
      endpoint: env.s3Endpoint || undefined,
      credentials: { accessKeyId: env.s3AccessKey!, secretAccessKey: env.s3SecretKey! },
      forcePathStyle: !!env.s3Endpoint,
    });
    await client.send(new PutObjectCommand({ Bucket: env.s3Bucket!, Key: key, Body: buffer, ContentType: mime }));
    return `${env.s3PublicUrl || ""}/${key}`;
  }
  url(key: string): string {
    return `${env.s3PublicUrl || ""}/${key}`;
  }
  async read(key: string): Promise<Buffer> {
    // @ts-ignore
    const aws: any = await import("@aws-sdk/client-s3").catch(() => null);
    if (!aws) throw new Error("S3 SDK not installed");
    const { S3Client, GetObjectCommand } = aws;
    const client = new S3Client({
      region: env.s3Region,
      endpoint: env.s3Endpoint || undefined,
      credentials: { accessKeyId: env.s3AccessKey!, secretAccessKey: env.s3SecretKey! },
      forcePathStyle: !!env.s3Endpoint,
    });
    const res: any = await client.send(new GetObjectCommand({ Bucket: env.s3Bucket!, Key: key }));
    const chunks: Buffer[] = [];
    for await (const c of res.Body) chunks.push(Buffer.from(c));
    return Buffer.concat(chunks);
  }
}

export const storage: StorageDriver =
  env.storageDriver === "s3" ? new S3Storage() : new LocalStorage();

export function keyFor(...parts: string[]): string {
  return parts.join("/").replace(/\\/g, "/");
}

export function safeName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_");
}