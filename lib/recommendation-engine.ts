import mongoose from "mongoose";

interface StudentProfile {
  skills: string[];
  gpa: number;
  yearOfStudy: number;
  programme: string;
  experience?: string[];
}

interface InternshipListing {
  title: string;
  requiredSkills: string[];
  preferredSkills: string[];
  experienceLevel: string;
  industry: string;
  salary?: number;
}

interface CompanyProfile {
  industry: string;
  size: string;
  rating: number;
}

interface MatchingFactors {
  skillMatch: number;
  experienceMatch: number;
  industryMatch: number;
  gpaMatch: number;
  factors: string[];
}

const EXPERIENCE_LEVELS = {
  fresher: 1,
  junior: 2,
  intermediate: 3,
  senior: 4,
};

const GPA_THRESHOLDS = {
  fresher: 2.0,
  junior: 2.5,
  intermediate: 3.0,
  senior: 3.5,
};

const SKILL_WEIGHTS = {
  exact: 100,
  similar: 60,
  related: 30,
};

const SCORE_WEIGHTS = {
  skillMatch: 0.4,
  experienceMatch: 0.2,
  industryMatch: 0.2,
  gpaMatch: 0.1,
  ratingMatch: 0.1,
};

export async function calculateStudentToJobRecommendation(
  student: StudentProfile,
  internship: InternshipListing,
  company: CompanyProfile
): Promise<MatchingFactors & { score: number }> {
  const factors: string[] = [];

  // Skill matching (0-100)
  const skillMatch = calculateSkillMatch(student.skills, internship.requiredSkills, internship.preferredSkills);

  // Experience level matching (0-100)
  const experienceMatch = calculateExperienceMatch(
    student.yearOfStudy,
    student.experience?.length || 0,
    EXPERIENCE_LEVELS[internship.experienceLevel as keyof typeof EXPERIENCE_LEVELS]
  );

  // Industry matching (0-100)
  let industryMatch = 0;
  if (student.programme?.toLowerCase().includes(internship.industry.toLowerCase())) {
    industryMatch = 100;
    factors.push("Program aligns with industry");
  } else {
    industryMatch = 50;
  }

  // GPA matching (0-100)
  const requiredGPA = GPA_THRESHOLDS[internship.experienceLevel as keyof typeof GPA_THRESHOLDS];
  const gpaMatch = student.gpa >= requiredGPA ? 100 : (student.gpa / requiredGPA) * 100;

  if (skillMatch >= 80) factors.push("Strong skill match");
  if (experienceMatch >= 80) factors.push("Experience level matches");
  if (company.rating >= 4) factors.push("Highly rated company");

  // Calculate weighted score
  const score =
    skillMatch * SCORE_WEIGHTS.skillMatch +
    experienceMatch * SCORE_WEIGHTS.experienceMatch +
    industryMatch * SCORE_WEIGHTS.industryMatch +
    gpaMatch * SCORE_WEIGHTS.gpaMatch +
    (company.rating / 5) * 100 * SCORE_WEIGHTS.ratingMatch;

  return {
    score: Math.round(score),
    skillMatch: Math.round(skillMatch),
    experienceMatch: Math.round(experienceMatch),
    industryMatch: Math.round(industryMatch),
    gpaMatch: Math.round(gpaMatch),
    factors,
  };
}

function calculateSkillMatch(studentSkills: string[], required: string[], preferred: string[]): number {
  if (!required.length && !preferred.length) return 50;

  const normalizedStudentSkills = studentSkills.map((s) => s.toLowerCase());

  let matchedRequired = 0;
  for (const req of required) {
    if (normalizedStudentSkills.includes(req.toLowerCase())) {
      matchedRequired++;
    }
  }

  let matchedPreferred = 0;
  for (const pref of preferred) {
    if (normalizedStudentSkills.includes(pref.toLowerCase())) {
      matchedPreferred++;
    }
  }

  const requiredScore = required.length ? (matchedRequired / required.length) * 80 : 50;
  const preferredScore = preferred.length ? (matchedPreferred / preferred.length) * 20 : 10;

  return Math.min(100, requiredScore + preferredScore);
}

function calculateExperienceMatch(yearOfStudy: number, experienceYears: number, requiredLevel: number): number {
  const totalExperience = yearOfStudy + experienceYears;

  if (requiredLevel === 1) {
    return Math.min(100, (yearOfStudy / 2) * 100);
  } else if (requiredLevel === 2) {
    return Math.min(100, (totalExperience / 2) * 100);
  } else if (requiredLevel === 3) {
    return Math.min(100, (totalExperience / 3) * 100);
  } else {
    return Math.min(100, (totalExperience / 4) * 100);
  }
}

export async function calculateCompanyToStudentRecommendation(
  company: CompanyProfile,
  students: StudentProfile[],
  targetCount: number = 5
): Promise<
  Array<{
    studentId: string;
    score: number;
    skillMatch: number;
    gpaMatch: number;
    factors: string[];
  }>
> {
  // For company-to-student, recommend students who are top performers in relevant fields
  const recommendedStudents = students
    .filter((s) => s.gpa >= 2.8)
    .sort((a, b) => b.gpa - a.gpa)
    .slice(0, targetCount)
    .map((student, index) => ({
      studentId: (student as any)._id?.toString() || `student_${index}`,
      score: Math.round((student.gpa / 5) * 100),
      skillMatch: 65,
      gpaMatch: Math.round((student.gpa / 5) * 100),
      factors: ["High GPA", "Potential leadership qualities"],
    }));

  return recommendedStudents;
}

export async function getIndustryTrendingSkills(industry: string): Promise<string[]> {
  const { SkillIndustryMapping } = await import("@/lib/phase2-models");

  const skills = await SkillIndustryMapping.find({
    industries: industry,
    trendingUp: true,
  })
    .sort({ frequency: -1 })
    .limit(10)
    .select("skill");

  return skills.map((s) => s.skill);
}

export async function updateSkillIndustryMapping(skill: string, industry: string): Promise<void> {
  const { SkillIndustryMapping } = await import("@/lib/phase2-models");

  const existing = await SkillIndustryMapping.findOne({ skill });

  if (existing) {
    if (!existing.industries.includes(industry)) {
      existing.industries.push(industry);
    }
    existing.frequency += 1;
    if (existing.frequency > 100) {
      existing.trendingUp = true;
    }
    await existing.save();
  } else {
    const mapping = new SkillIndustryMapping({
      skill,
      industries: [industry],
      frequency: 1,
    });
    await mapping.save();
  }
}
