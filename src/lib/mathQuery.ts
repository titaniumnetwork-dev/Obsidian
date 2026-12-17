import type { MathJsInstance } from "mathjs";

export type Evaluate = MathJsInstance["evaluate"];

let cachedEvaluate: Evaluate | null = null;
let evaluatePromise: Promise<Evaluate> | null = null;

export function getCachedEvaluate() {
  return cachedEvaluate;
}

export async function getEvaluate(): Promise<Evaluate | null> {
  if (import.meta.env.SSR) return null;
  if (cachedEvaluate) return cachedEvaluate;
  evaluatePromise ??= import("mathjs")
    .then((mod) => {
      cachedEvaluate = mod.evaluate;
      return mod.evaluate;
    })
    .catch((err) => {
      evaluatePromise = null;
      throw err;
    });
  return evaluatePromise;
}

export function evaluateQuery(
  evaluateFn: Evaluate,
  rawQuery: string,
): string | null {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return null;

  if (!isNaN(Number(query))) return null;

  const safeQuery = query
    .replace(/\bto\s+in\b/g, "to inch")
    .replace(/(\d\s*)in\b/g, "$1inch");

  try {
    const result = evaluateFn(safeQuery);

    if (typeof result === "number" && !isNaN(result) && isFinite(result)) {
      const cleanResult = parseFloat(result.toFixed(6));
      if (cleanResult.toString() === query.replace(/\s/g, "")) return null;
      return cleanResult.toString();
    }

    if (result && (result.isUnit || result.type === "Unit")) {
      const unitString = result.toString();

      const normalizedQuery = query.replace(/\s/g, "");
      const normalizedResult = unitString
        .replace(/\s/g, "")
        .replace("inch", "in");

      if (normalizedQuery === normalizedResult) {
        return null;
      }

      return unitString;
    }

    return null;
  } catch {
    return null;
  }
}
