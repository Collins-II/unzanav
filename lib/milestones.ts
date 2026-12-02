export const milestones = [
  { code: "profile_complete", label: "Profile ready", description: "Add a headline, bio and at least one skill." },
  { code: "first_connection", label: "First connection", description: "Accept your first professional connection." },
  { code: "first_application", label: "First application", description: "Submit your first internship application." },
] as const;

export const milestonePoints = 20;

export function pointsForAwards(awards: readonly string[] | undefined) {
  const earned = new Set(awards);
  return milestones.filter(milestone => earned.has(milestone.code)).length * milestonePoints;
}
