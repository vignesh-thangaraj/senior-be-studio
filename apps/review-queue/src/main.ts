import "reflect-metadata";
import crypto from "node:crypto";
import { NestFactory } from "@nestjs/core";
import type { NextFunction, Request, Response } from "express";
import { AppModule } from "./app.module";
import { ReviewQueueService } from "./review/review-queue.service";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix("api");
  app.enableShutdownHooks();

  // Structured request-ID logging middleware (Observability baseline from S06 onward)
  app.use((req: Request, res: Response, next: NextFunction) => {
    const reqId = String(req.headers["x-request-id"] || crypto.randomUUID());
    req.headers["x-request-id"] = reqId;
    res.setHeader("x-request-id", reqId);
    const start = Date.now();
    res.on("finish", () => {
      console.log(
        JSON.stringify({
          ts: new Date().toISOString(),
          level: "info",
          requestId: reqId,
          method: req.method,
          path: req.originalUrl,
          status: res.statusCode,
          durationMs: Date.now() - start,
        }),
      );
    });
    next();
  });

  const svc = app.get(ReviewQueueService);
  for (const sig of ["SIGTERM", "SIGINT"] as const) {
    process.on(sig, async () => {
      svc.markShuttingDown();
      console.log(JSON.stringify({ ts: new Date().toISOString(), level: "info", event: "graceful_shutdown_start", signal: sig }));
      await app.close();
      process.exit(0);
    });
  }

  const port = Number(process.env.PORT || 3000);
  await app.listen(port);
  console.log(JSON.stringify({ ts: new Date().toISOString(), level: "info", event: "server_listening", port }));
}

bootstrap();
