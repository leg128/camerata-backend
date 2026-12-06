import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { env } from "./config/env";
import { errorHandler } from "./middleware/errorHandler";
import { apiLimiter } from "./middleware/rateLimit";
import authRoutes from "./routes/auth.routes";
import userRoutes from "./routes/user.routes";
import eventRoutes from "./routes/event.routes";
import saleRoutes from "./routes/sale.routes";
import gateRoutes from "./routes/gate.routes";
import dashboardRoutes from "./routes/dashboard.routes";
import filesRoutes from "./routes/files.routes";

const app = express();
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(cors({
  origin: (origin, cb) => {
    if (!origin) return cb(null, true);
    if (env.corsOrigins.length === 0) return cb(null, true);
    const allowed = env.corsOrigins.some((o) => {
      if (o.includes("*")) {
        const re = new RegExp("^" + o.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*") + "$");
        return re.test(origin);
      }
      return o === origin;
    });
    cb(null, allowed);
  },
  credentials: true,
}));
app.use(morgan("dev"));
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(apiLimiter);

app.get("/health", (_req, res) => res.json({ ok: true, service: "camerata-ticketera" }));

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/users", userRoutes);
app.use("/api/v1/events", eventRoutes);
app.use("/api/v1/sales", saleRoutes);
app.use("/api/v1/gate", gateRoutes);
app.use("/api/v1/dashboard", dashboardRoutes);
app.use("/files", filesRoutes);

app.use(errorHandler);

app.listen(env.port, () => {
  console.log(`Backend listening on http://localhost:${env.port}`);
});