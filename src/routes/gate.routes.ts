import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import { requireRole } from "../middleware/rbac";
import { scanLimiter } from "../middleware/rateLimit";
import { validate } from "../middleware/validate";
import { scanSchema } from "../schemas/gate";
import { scanHandler } from "../controllers/gate.controller";

const r = Router();
r.use(requireAuth, requireRole("PUERTA", "ADMIN"));
r.post("/scan", scanLimiter, validate(scanSchema), scanHandler);
export default r;