import { z } from "zod";

export const GoalSchema = z.object({
  product: z.string(),
  target_audience: z.string(),
  geography: z.string(),
  budget_text: z.string(),
  objective: z.enum(["views", "engagement"]),
  preferred_topics: z.array(z.string()),
  avoid_topics: z.array(z.string()),
});

export type CampaignGoal = z.infer<typeof GoalSchema>;