import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import { requireRole } from "../middleware/rbac";
import { scanLimiter } from "../middleware/rateLimit";
import { upload } from "../controllers/sale.controller";
import * as sc from "../controllers/sale.controller";

const r = Router();
r.use(requireAuth);
r.post("/", requireRole("VENDEDOR", "ADMIN"), upload.single("transferProof"), sc.createSale);
r.get("/", sc.listSales);
r.get("/:id", sc.getSale);
r.get("/:id/pdf", sc.salePdf);
r.post("/tickets/:id/revoke", requireRole("ADMIN"), sc.revokeTicket);
export default r;