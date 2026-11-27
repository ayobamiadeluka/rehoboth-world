export type AssessmentScore = { earned: number; possible: number; weight: number };

/** Calculates weighted course score. Configure weights to total 100 per course. */
export function calculateCourseScore(items: AssessmentScore[]): number {
  if (items.length === 0) return 0;
  const totalWeight = items.reduce((sum, item) => sum + item.weight, 0);
  if (Math.abs(totalWeight - 100) > 0.001) {
    throw new Error("Assessment weights must total 100%.");
  }
  const weighted = items.reduce((sum, item) => {
    if (item.possible <= 0 || item.earned < 0 || item.earned > item.possible || item.weight < 0) {
      throw new Error("Invalid assessment score or weight.");
    }
    return sum + (item.earned / item.possible) * item.weight;
  }, 0);
  return Math.round(weighted * 100) / 100;
}

export function qualifiesForCertificate(score: number): boolean {
  return Number.isFinite(score) && score >= 70;
}
