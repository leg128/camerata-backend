import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import { requireRole } from "../middleware/rbac";
import { metricsHandler } from "../controllers/dashboard.controller";

const r = Router();
r.use(requireAuth, requireRole("ADMIN"));
r.get("/metrics", metricsHandler);
export default r;