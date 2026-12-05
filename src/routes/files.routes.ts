import { Router } from "express";
import { storage } from "../lib/storage";
import path from "path";
import fs from "fs";
import { env } from "../config/env";

const r = Router();
// Los archivos (imágenes de eventos, comprobantes) se sirven públicamente
// para que puedan mostrarse en <img> del dashboard y de las apps móviles.
r.use(async (req, res) => {
  let key = req.path.replace(/^\/+/, "");
  try { key = decodeURIComponent(key); } catch {}
  try {
    if (env.storageDriver === "local") {
      const full = path.join(path.resolve(env.uploadsDir), key);
      if (!fs.existsSync(full)) return res.status(404).end();
      return res.sendFile(full);
    }
    const buf = await storage.read(key);
    res.send(buf);
  } catch {
    res.status(404).end();
  }
});
export default r;