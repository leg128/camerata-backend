import { Router } from "express";
import { loginLimiter } from "../middleware/rateLimit";
import { validate } from "../middleware/validate";
import { loginSchema, refreshSchema } from "../schemas/auth";
import { loginHandler, refreshHandler, logoutHandler } from "../controllers/auth.controller";
import { requireAuth } from "../middleware/auth";

const r = Router();
r.post("/login", loginLimiter, validate(loginSchema), loginHandler);
r.post("/refresh", validate(refreshSchema), refreshHandler);
r.post("/logout", requireAuth, logoutHandler);
export default r;