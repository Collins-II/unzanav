const normalize = (value: string) => value.trim().toLowerCase();

export function matchRequiredSkills(studentSkills: string[], requiredSkills: string[]) {
  const owned = new Set(studentSkills.map(normalize).filter(Boolean));
  const unique = new Map<string, string>();
  for (const skill of requiredSkills) {
    const key = normalize(skill);
    if (key && !unique.has(key)) unique.set(key, skill.trim());
  }
  const required = [...unique.entries()];
  const matched = required.filter(([key]) => owned.has(key)).map(([, skill]) => skill);
  return { matched, requiredCount: required.length, score: required.length ? matched.length / required.length : 0 };
}
