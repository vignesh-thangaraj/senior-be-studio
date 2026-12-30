import { z } from "zod";

export const RevisionStatusSchema = z.enum(["pending", "approved", "rejected", "revision_requested"]);
export type RevisionStatus = z.infer<typeof RevisionStatusSchema>;

export const ReviewDecisionTypeSchema = z.enum(["approved", "rejected", "revision_requested"]);
export type ReviewDecisionType = z.infer<typeof ReviewDecisionTypeSchema>;

export const ProjectRoleSchema = z.enum(["viewer", "reviewer", "admin"]);
export type ProjectRole = z.infer<typeof ProjectRoleSchema>;

export const SubmitDecisionSchema = z
  .object({
    decision: ReviewDecisionTypeSchema,
    reason: z.string().trim().optional(),
    expectedVersion: z.number().int().min(1),
  })
  .superRefine((val, ctx) => {
    if (val.decision !== "approved" && (!val.reason || val.reason.length < 3)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["reason"],
        message: `A reason (>= 3 chars) is required when decision is "${val.decision}".`,
      });
    }
  });
export type SubmitDecisionDto = z.infer<typeof SubmitDecisionSchema>;

export const CreateRevisionSchema = z.object({
  payload: z.record(z.unknown()),
});
export type CreateRevisionDto = z.infer<typeof CreateRevisionSchema>;

/** RFC 9457 Problem Details for HTTP APIs (S08 contract standard) */
export const ProblemDetailsSchema = z.object({
  type: z.string().default("about:blank"),
  title: z.string(),
  status: z.number().int().min(400).max(599),
  detail: z.string(),
  instance: z.string().optional(),
  requestId: z.string().optional(),
  errors: z.record(z.string()).optional(),
});
export type ProblemDetails = z.infer<typeof ProblemDetailsSchema>;

export const ReviewQueueQuerySchema = z.object({
  projectId: z.string().min(1),
  status: z.union([z.literal("all"), RevisionStatusSchema]).default("all"),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  cursor: z.string().optional(),
});
export type ReviewQueueQuery = z.infer<typeof ReviewQueueQuerySchema>;
