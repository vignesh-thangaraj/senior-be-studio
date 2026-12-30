import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Post,
  Query,
  ServiceUnavailableException,
} from "@nestjs/common";
import { ReviewQueueService } from "./review-queue.service";

@Controller()
export class ReviewQueueController {
  constructor(private readonly queue: ReviewQueueService) {}

  @Get("health/live")
  live() {
    return { ok: true, service: "@senior-be/review-queue", timestamp: new Date().toISOString() };
  }

  @Get("health/ready")
  async ready() {
    if (!this.queue.isReady()) {
      throw new ServiceUnavailableException({ ok: false, reason: "shutting_down" });
    }
    const dbOk = await this.queue.checkDatabase();
    if (!dbOk) {
      throw new ServiceUnavailableException({ ok: false, reason: "postgres_unavailable" });
    }
    return { ok: true, database: "ready" };
  }

  @Get("projects/:projectId/revisions")
  list(
    @Param("projectId") projectId: string,
    @Query("status") status = "all",
    @Query("limit") limit = "20",
  ) {
    return this.queue.listRevisions(projectId, status, Number(limit) || 20);
  }

  @Post("revisions/:revisionId/decisions")
  decide(
    @Param("revisionId") revisionId: string,
    @Body() body: unknown,
    @Headers("x-reviewer-id") reviewerId = "reviewer-local",
    @Headers("x-request-id") requestId?: string,
  ) {
    return this.queue.submitDecision(revisionId, body, reviewerId, requestId);
  }
}
