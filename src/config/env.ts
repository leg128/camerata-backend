import "dotenv/config";

export const env = {
  port: Number(process.env.PORT || 4000),
  nodeEnv: process.env.NODE_ENV || "development",
  appUrl: process.env.APP_URL || "http://localhost:4000",
  databaseUrl: process.env.DATABASE_URL!,
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET!,
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET!,
  jwtAccessExpires: process.env.JWT_ACCESS_EXPIRES || "15m",
  jwtRefreshExpires: process.env.JWT_REFRESH_EXPIRES || "7d",
  qrHmacSecret: process.env.QR_HMAC_SECRET!,
  storageDriver: process.env.STORAGE_DRIVER || "local",
  uploadsDir: process.env.UPLOADS_DIR || "./uploads",
  s3Endpoint: process.env.S3_ENDPOINT,
  s3Region: process.env.S3_REGION || "us-east-1",
  s3Bucket: process.env.S3_BUCKET,
  s3AccessKey: process.env.S3_ACCESS_KEY,
  s3SecretKey: process.env.S3_SECRET_KEY,
  s3PublicUrl: process.env.S3_PUBLIC_URL,
  corsOrigins: (process.env.CORS_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean),
  seedAdminEmail: process.env.SEED_ADMIN_EMAIL || "admin@cameratastradivari.org",
  seedAdminPassword: process.env.SEED_ADMIN_PASSWORD || "Admin1234!",
};