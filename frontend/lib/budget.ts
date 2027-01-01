export function parseBudget(text: string): number | null {
  const cleaned = text
    .toLowerCase()
    .replace(/,/g, "")
    .trim();

  const match = cleaned.match(
    /^(?:₹\s*|inr\s*|rs\.?\s*)?(\d+(?:\.\d+)?)\s*(lakhs?|lacs?|crores?|thousand|k)?$/
  );

  if (!match) return null;

  let amount = Number(match[1]);
  const unit = match[2] || "";

  if (unit.startsWith("lakh") || unit.startsWith("lac")) {
    amount *= 100000;
  } else if (unit.startsWith("crore")) {
    amount *= 10000000;
  } else if (unit === "k" || unit === "thousand") {
    amount *= 1000;
  }

  return Number.isSafeInteger(amount) && amount > 0
    ? amount
    : null;
}