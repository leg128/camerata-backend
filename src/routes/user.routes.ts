import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import { requireRole } from "../middleware/rbac";
import { validate } from "../middleware/validate";
import { createUserSchema, updateUserSchema, resetPasswordSchema } from "../schemas/user";
import * as uc from "../controllers/user.controller";

const r = Router();
r.use(requireAuth, requireRole("ADMIN"));
r.get("/", uc.listUsers);
r.post("/", validate(createUserSchema), uc.createUser);
r.patch("/:id", validate(updateUserSchema), uc.updateUser);
r.post("/:id/reset-password", validate(resetPasswordSchema), uc.resetPassword);
export default r;