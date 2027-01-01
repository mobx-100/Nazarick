import { parseBudget } from "@/lib/budget";

export function fallbackGoal(input: string) {
  const text = input.trim();

  const budgetMatches = [
    ...text.matchAll(
      /(?:₹\s*|INR\s*|Rs\.?\s*)\d[\d,]*(?:\.\d+)?\s*(?:lakhs?|lacs?|crores?|thousand|k)?|\b\d[\d,]*(?:\.\d+)?\s*(?:lakhs?|lacs?|crores?|thousand)\b/gi
    ),
  ];

  const budgetText =
    budgetMatches.length === 1
      ? budgetMatches[0][0].trim()
      : "";

  const budget = parseBudget(budgetText);

  const extractedGoal = {
    product: "",
    target_audience: "",
    geography: "",
    budget_text: budgetText,

    objective: /\bengagement\b/i.test(text)
      ? "engagement"
      : "views",

    preferred_topics: [],
    avoid_topics: [],
    budget_inr: budget,
  };

  return {
    status:
      budget === null
        ? "clarification_required"
        : "ready",

    source: "rule_based",

    goal: extractedGoal,

    question:
      budget === null
        ? "Please confirm your total campaign budget in INR."
        : undefined,

    notice:
      "Gemini is unavailable. Limited rule-based processing is being used. Unverified campaign details have been left blank.",
  };
}