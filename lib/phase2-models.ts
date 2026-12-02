import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const internshipSchema = new Schema(
  {
    title: { type: String, required: true, index: true },
    description: { type: String, required: true },
    company: { type: Schema.Types.ObjectId, ref: "Company", required: true, index: true },
    location: { type: String, required: true },
    remote: { type: Boolean, default: false },
    blindReview: { type: Boolean, default: false },
    duration: { type: String, enum: ["3 months", "6 months", "9 months", "12 months"], required: true },
    salary: { type: Number, default: null },
    salaryType: { type: String, enum: ["monthly", "fixed", "stipend"], default: "stipend" },
    requiredSkills: [{ type: String }],
    preferredSkills: [{ type: String }],
    minimumCumulativeAverage: { type: Number, min: 0, max: 5, default: null },
    industry: { type: String, required: true, index: true },
    experienceLevel: { type: String, enum: ["fresher", "junior", "intermediate", "senior"], default: "fresher" },
    applicationDeadline: { type: Date, required: true },
    startDate: { type: Date, required: true },
    numberOfPositions: { type: Number, default: 1, min: 1 },
    applicationsCount: { type: Number, default: 0 },
    status: { type: String, enum: ["pending_review", "rejected", "active", "closed", "filled"], default: "pending_review", index: true },
    reviewRevision: { type: Number, min: 1 },
    reviewReason: { type: String, maxlength: 1000 },
    postedDate: { type: Date, default: Date.now, index: true },
    textSearch: { type: String }, // For full-text search
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

internshipSchema.index({ title: "text", description: "text", industry: "text" });

const companySchema = new Schema(
  {
    name: { type: String, required: true, unique: true, index: true },
    email: { type: String, required: true, unique: true },
    phone: { type: String, default: null },
    website: { type: String, default: null },
    logo: { type: String, default: null },
    banner: { type: String, default: null },
    description: { type: String, maxlength: 1000 },
    industry: { type: String, required: true, index: true },
    size: { type: String, enum: ["1-10", "11-50", "51-200", "201-500", "500+"], default: null },
    location: { type: String, required: true },
    country: { type: String, default: null },
    foundedYear: { type: Number, default: null },
    verified: { type: Boolean, default: false },
    verificationToken: { type: String, default: null },
    internshipsPosted: { type: Number, default: 0 },
    totalApplications: { type: Number, default: 0 },
    averageRating: { type: Number, default: 0, min: 0, max: 5 },
    reviewsCount: { type: Number, default: 0 },
    followers: [{ type: Schema.Types.ObjectId, ref: "StudentProfessionalProfile" }],
    followersCount: { type: Number, default: 0 },
    socialLinks: {
      linkedin: { type: String, default: null },
      twitter: { type: String, default: null },
      instagram: { type: String, default: null },
    },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

const interviewSchema = new Schema({
  scheduledAt: { type: Date },
  location: { type: String },
  instructions: { type: String },
  outcome: { type: String, enum: ["passed", "failed"] },
  feedback: { type: String },
  reminderClaimId: { type: String },
  reminderClaimUntil: { type: Date },
  reminderSentAt: { type: Date },
  reminderSkippedAt: { type: Date },
}, { _id: false });

const applicationSchema = new Schema(
  {
    internship: { type: Schema.Types.ObjectId, ref: "Internship", required: true, index: true },
    student: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    company: { type: Schema.Types.ObjectId, ref: "Company", required: true, index: true },
    status: {
      type: String,
      enum: ["applied", "reviewing", "shortlisted", "interviewing", "offered", "offer_accepted", "offer_declined", "rejected", "accepted", "withdrawn"],
      default: "applied",
      index: true,
    },
    resume: { type: String, default: null }, // URL to uploaded resume
    coverLetter: { type: String, default: null },
    appliedDate: { type: Date, default: Date.now, index: true },
    reviewedDate: { type: Date, default: null },
    reviewedBy: { type: Schema.Types.ObjectId, ref: "EmployerAccount", default: null },
    completionVerifiedAt: { type: Date },
    completionVerifiedBy: { type: Schema.Types.ObjectId },
    interview: interviewSchema,
    interviewHistory: { type: [interviewSchema], default: [] },
    offer: {
      letter: { type: String },
      sentAt: { type: Date },
      response: { type: String, enum: ["pending", "accepted", "declined", "withdrawn"] },
      respondedAt: { type: Date },
    },
    score: { type: Number, default: null, min: 0, max: 100 }, // Recommendation score
    notes: { type: String, default: null }, // Recruiter notes
    timeline: [
      {
        status: String,
        date: { type: Date, default: Date.now },
        note: String,
      },
    ],
    rejectionReason: { type: String, default: null },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

applicationSchema.index({ student: 1, internship: 1 }, { unique: true });

const recruiterSchema = new Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, index: true },
    phone: { type: String, default: null },
    company: { type: Schema.Types.ObjectId, ref: "Company", required: true, index: true },
    role: { type: String, enum: ["hr", "hiring_manager", "admin"], default: "hr" },
    verified: { type: Boolean, default: false },
    verificationToken: { type: String, default: null },
    applicationsReviewed: { type: Number, default: 0 },
    acceptedHires: { type: Number, default: 0 },
    profileImage: { type: String, default: null },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

const companyReviewSchema = new Schema(
  {
    company: { type: Schema.Types.ObjectId, ref: "Company", required: true, index: true },
    student: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    internship: { type: Schema.Types.ObjectId, ref: "Internship", default: null },
    completionApplication: { type: Schema.Types.ObjectId, ref: "Application" },
    reviewKey: { type: String },
    rating: { type: Number, required: true, min: 1, max: 5 },
    title: { type: String, maxlength: 100, default: null },
    review: { type: String, required: true, maxlength: 1000 },
    aspect: {
      workEnvironment: { type: Number, default: null, min: 1, max: 5 },
      learningOpportunity: { type: Number, default: null, min: 1, max: 5 },
      compensation: { type: Number, default: null, min: 1, max: 5 },
      mentorship: { type: Number, default: null, min: 1, max: 5 },
    },
    helpful: { type: Number, default: 0 },
    unhelpful: { type: Number, default: 0 },
    anonymous: { type: Boolean, default: false },
    verified: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

companyReviewSchema.index({ reviewKey: 1 }, { unique: true, sparse: true });

const recommendationSchema = new Schema(
  {
    type: { type: String, enum: ["student_to_job", "company_to_student"], required: true },
    student: { type: Schema.Types.ObjectId, ref: "StudentProfessionalProfile", default: null },
    internship: { type: Schema.Types.ObjectId, ref: "Internship", default: null },
    company: { type: Schema.Types.ObjectId, ref: "Company", default: null },
    score: { type: Number, required: true, min: 0, max: 100 },
    skillMatch: { type: Number, default: 0, min: 0, max: 100 },
    experienceMatch: { type: Number, default: 0, min: 0, max: 100 },
    industryMatch: { type: Number, default: 0, min: 0, max: 100 },
    gpaMatch: { type: Number, default: 0, min: 0, max: 100 },
    matchingFactors: [{ type: String }],
    dismissed: { type: Boolean, default: false },
    appliedAfterRecommendation: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now, index: true },
    expiresAt: { type: Date, default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) }, // 30 days
  },
  { timestamps: true }
);

recommendationSchema.index({ type: 1, student: 1, createdAt: -1 });
recommendationSchema.index({ type: 1, company: 1, createdAt: -1 });
recommendationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 }); // Auto-delete after expiry

const skillIndustryMappingSchema = new Schema(
  {
    skill: { type: String, required: true, unique: true, index: true },
    industries: [{ type: String }],
    relevance: { type: Number, default: 0, min: 0, max: 1 }, // 0-1 relevance score
    frequency: { type: Number, default: 0 }, // How often this skill appears in job postings
    trendingUp: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// Models
const Internship =
  (mongoose.models.Internship as Model<InferSchemaType<typeof internshipSchema>>) ||
  mongoose.model("Internship", internshipSchema);

const Company =
  (mongoose.models.Company as Model<InferSchemaType<typeof companySchema>>) ||
  mongoose.model("Company", companySchema);

const Application =
  (mongoose.models.Application as Model<InferSchemaType<typeof applicationSchema>>) ||
  mongoose.model("Application", applicationSchema);

const Recruiter =
  (mongoose.models.Recruiter as Model<InferSchemaType<typeof recruiterSchema>>) ||
  mongoose.model("Recruiter", recruiterSchema);

const CompanyReview =
  (mongoose.models.CompanyReview as Model<InferSchemaType<typeof companyReviewSchema>>) ||
  mongoose.model("CompanyReview", companyReviewSchema);

const Recommendation =
  (mongoose.models.Recommendation as Model<InferSchemaType<typeof recommendationSchema>>) ||
  mongoose.model("Recommendation", recommendationSchema);

const SkillIndustryMapping =
  (mongoose.models.SkillIndustryMapping as Model<InferSchemaType<typeof skillIndustryMappingSchema>>) ||
  mongoose.model("SkillIndustryMapping", skillIndustryMappingSchema);

// Types
export type InternshipDoc = InferSchemaType<typeof internshipSchema>;
export type CompanyDoc = InferSchemaType<typeof companySchema>;
export type ApplicationDoc = InferSchemaType<typeof applicationSchema>;
export type RecruiterDoc = InferSchemaType<typeof recruiterSchema>;
export type CompanyReviewDoc = InferSchemaType<typeof companyReviewSchema>;
export type RecommendationDoc = InferSchemaType<typeof recommendationSchema>;
export type SkillIndustryMappingDoc = InferSchemaType<typeof skillIndustryMappingSchema>;

export { Internship, Company, Application, Recruiter, CompanyReview, Recommendation, SkillIndustryMapping };
