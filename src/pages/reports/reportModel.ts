export function getReportScore(
  report: { productivity_score?: number | null; score?: number | null } | null,
): number | null {
  return report?.productivity_score ?? report?.score ?? null;
}
