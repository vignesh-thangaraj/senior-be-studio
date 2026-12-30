import { Module } from "@nestjs/common";
import { ReviewQueueController } from "./review/review-queue.controller";
import { ReviewQueueService } from "./review/review-queue.service";

@Module({
  controllers: [ReviewQueueController],
  providers: [ReviewQueueService],
})
export class AppModule {}
