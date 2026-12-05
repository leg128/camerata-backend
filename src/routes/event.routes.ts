import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import { requireRole } from "../middleware/rbac";
import { validate } from "../middleware/validate";
import { createEventSchema, updateEventSchema } from "../schemas/event";
import * as ec from "../controllers/event.controller";

const r = Router();
r.get("/", requireAuth, ec.listEvents);
r.get("/:id", requireAuth, ec.getEvent);
r.post("/", requireAuth, requireRole("ADMIN"), ec.eventUpload.single("image"), validate(createEventSchema), ec.createEvent);
r.patch("/:id", requireAuth, requireRole("ADMIN"), ec.eventUpload.single("image"), validate(updateEventSchema), ec.updateEvent);
r.delete("/:id", requireAuth, requireRole("ADMIN"), ec.cancelEvent);
export default r;