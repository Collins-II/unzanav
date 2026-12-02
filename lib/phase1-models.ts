/**
 * Phase 1: Student Professional Profile Models
 * MongoDB Schemas for LinkedIn-style student profiles
 */

import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

function model<S extends Schema<any, any, any, any, any, any, any, any, any>>(
  name: string,
  schema: S
): Model<InferSchemaType<S>> {
  return (
    (mongoose.models[name] as Model<InferSchemaType<S>>) ??
    mongoose.model<InferSchemaType<S>>(name, schema)
  );
}

// ============================================================================
// PHASE 1: Student Professional Profiles
// ============================================================================

const studentProfessionalProfileSchema = new Schema(
  {
    studentId: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
    },
    academicInfo: {
      cumulativeAverage: {
        type: Number,
        min: 0,
        max: 5,
        default: 0,
      },
      department: String,
      program: String,
      yearOfStudy: { type: Number, min: 1, max: 7 },
      expectedGraduation: Date,
      academicStanding: {
        type: String,
        enum: ["EXCELLENT", "GOOD", "SATISFACTORY", "AT_RISK", "PROBATION"],
        default: "SATISFACTORY",
      },
      shareAcademicStanding: { type: Boolean, default: false },
      shareImportedAcademic: { type: Boolean, default: false },
      useAcademicForMatching: { type: Boolean, default: false },
    },
    professionalProfile: {
      headline: { type: String, maxlength: 100 },
      bio: { type: String, maxlength: 500 },
      profileImage: String,
      bannerImage: String,
      location: String,
      website: String,
      joinedDate: { type: Date, default: Date.now },
      viewCount: { type: Number, default: 0 },
      visibility: {
        type: String,
        enum: ["public", "friends", "private"],
        default: "public",
      },
    },
    skills: [
      {
        _id: false,
        name: String,
        endorsements: { type: Number, default: 0 },
        endorsedBy: [String],
        addedDate: Date,
      },
    ],
    awards: [{ type: String, enum: ["profile_complete", "first_connection", "first_application"] }],
    experience: [
      {
        title: String,
        company: String,
        duration: String,
        description: String,
        isInternship: { type: Boolean, default: false },
        startDate: Date,
        endDate: Date,
        highlights: [String],
      },
    ],
    education: [
      {
        institution: String,
        degree: String,
        fieldOfStudy: String,
        grade: Number,
        activities: String,
        graduationDate: Date,
      },
    ],
    recommendations: [
      {
        from: {
          studentId: String,
          name: String,
          profileImage: String,
        },
        text: { type: String, maxlength: 1000 },
        date: { type: Date, default: Date.now },
        type: {
          type: String,
          enum: ["recommendation", "endorsement"],
          default: "recommendation",
        },
      },
    ],
    certifications: [
      {
        name: String,
        issuer: String,
        issueDate: Date,
        credentialUrl: String,
        credentialId: String,
      },
    ],
    portfolio: [
      {
        title: String,
        description: String,
        link: String,
        image: String,
        tags: [String],
        addedDate: Date,
      },
    ],
    social: {
      _id: false,
      github: String,
      linkedin: String,
      twitter: String,
      portfolio: String,
    },
    statistics: {
      _id: false,
      connectionsCount: { type: Number, default: 0 },
      recommendationsCount: { type: Number, default: 0 },
      endorsementsReceived: { type: Number, default: 0 },
      applicationsSubmitted: { type: Number, default: 0 },
      internshipsCompleted: { type: Number, default: 0 },
      lastProfileUpdate: Date,
    },
  },
  { timestamps: true }
);

studentProfessionalProfileSchema.index({ "academicInfo.department": 1 });
studentProfessionalProfileSchema.index({
  "academicInfo.cumulativeAverage": -1,
});
studentProfessionalProfileSchema.index({ "skills.name": "text" });
studentProfessionalProfileSchema.index({ "professionalProfile.headline": "text" });

// ============================================================================
// Connections System
// ============================================================================

const connectionSchema = new Schema(
  {
    from: { type: String, required: true, index: true },
    to: { type: String, required: true, index: true },
    pairKey: { type: String },
    status: {
      type: String,
      enum: ["pending", "connected", "blocked"],
      default: "pending",
    },
    initiatedAt: { type: Date, default: Date.now },
    connectedAt: Date,
    message: { type: String, maxlength: 500 },
  },
  { timestamps: true }
);

connectionSchema.index({ from: 1, to: 1 }, {
  name: "professional_pair_unique",
  unique: true,
  partialFilterExpression: { from: { $type: "string" }, to: { $type: "string" } },
});
connectionSchema.index({ pairKey: 1 }, { unique: true, sparse: true });
connectionSchema.index({ status: 1 });

// ============================================================================
// Skill Endorsements
// ============================================================================

const endorsementSchema = new Schema(
  {
    skillName: { type: String, required: true },
    from: { type: String, required: true, index: true },
    to: { type: String, required: true, index: true },
    date: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

endorsementSchema.index({ from: 1, to: 1, skillName: 1 }, { unique: true });

// ============================================================================
// Academic Records
// ============================================================================

const academicRecordSchema = new Schema(
  {
    studentId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    cumulativeAverage: {
      type: Number,
      min: 0,
      max: 5,
      required: true,
    },
    courseRecords: [
      {
        courseCode: String,
        courseName: String,
        credits: Number,
        grade: String,
        marks: Number,
        semester: String,
        year: String,
        completionDate: Date,
      },
    ],
    gpa: { type: Number, min: 0, max: 5 },
    academicStanding: {
      type: String,
      enum: ["EXCELLENT", "GOOD", "SATISFACTORY", "AT_RISK", "PROBATION"],
    },
    warnings: [
      {
        type: {
          type: String,
          enum: ["low_gpa", "probation", "suspension"],
        },
        issuedAt: Date,
        message: String,
        resolved: { type: Boolean, default: false },
      },
    ],
    achievements: [
      {
        name: String,
        description: String,
        dateAchieved: Date,
        type: {
          type: String,
          enum: ["dean_list", "scholarship", "award", "honor"],
        },
        issuer: String,
      },
    ],
    progressMetrics: {
      _id: false,
      creditsCompleted: Number,
      creditsRemaining: Number,
      completionPercentage: { type: Number, min: 0, max: 100 },
      estimatedGraduationDate: Date,
    },
    isPublic: {
      type: Boolean,
      default: false,
    },
    lastUpdated: Date,
    verificationDate: Date,
  },
  { timestamps: true }
);

academicRecordSchema.index({ cumulativeAverage: -1 });
academicRecordSchema.index({ academicStanding: 1 });

// ============================================================================
// Export Models
// ============================================================================

export type StudentProfessionalProfileDoc = InferSchemaType<
  typeof studentProfessionalProfileSchema
>;
export type ConnectionDoc = InferSchemaType<typeof connectionSchema>;
export type EndorsementDoc = InferSchemaType<typeof endorsementSchema>;
export type AcademicRecordDoc = InferSchemaType<typeof academicRecordSchema>;

export const StudentProfessionalProfile = model(
  "StudentProfessionalProfile",
  studentProfessionalProfileSchema
);
// The user-to-user connection model also uses the name "Connection". Keep this
// model distinct while continuing to read the existing connections collection.
export const Connection =
  (mongoose.models.ProfessionalConnection as Model<ConnectionDoc> | undefined) ??
  mongoose.model<ConnectionDoc>("ProfessionalConnection", connectionSchema, "connections");
export const Endorsement = model("Endorsement", endorsementSchema);
export const AcademicRecord = model("AcademicRecord", academicRecordSchema);
