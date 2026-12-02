import assert from "node:assert/strict";
import { test } from "node:test";

test("professional connections retain their schema when user connections are registered first", async () => {
  const { default: UserConnection } = await import("./database/models/Connection.ts");
  const { Connection: ProfessionalConnection } = await import("./phase1-models.ts");

  assert.notEqual(ProfessionalConnection, UserConnection);
  assert.equal(ProfessionalConnection.collection.name, "connections");
  assert.ok(ProfessionalConnection.schema.path("from"));
  assert.ok(UserConnection.schema.path("user1"));
});

test("connection uniqueness indexes apply only to their own record types", async () => {
  const { default: UserConnection } = await import("./database/models/Connection.ts");
  const { Connection: ProfessionalConnection } = await import("./phase1-models.ts");
  const legacyIndex = UserConnection.schema.indexes().find(([keys]) => keys.user1 === 1 && keys.user2 === 1);
  const professionalIndex = ProfessionalConnection.schema.indexes().find(([keys]) => keys.from === 1 && keys.to === 1);
  assert.deepEqual(legacyIndex[1].partialFilterExpression, { user1: { $type: "objectId" }, user2: { $type: "objectId" } });
  assert.deepEqual(professionalIndex[1].partialFilterExpression, { from: { $type: "string" }, to: { $type: "string" } });
});

test("professional profiles and academic records create IDs for embedded entries", async () => {
  const { StudentProfessionalProfile, AcademicRecord } = await import("./phase1-models.ts");
  const profile = new StudentProfessionalProfile({
    studentId: "STUDENT1",
    experience: [{ title: "Intern" }],
    education: [{ institution: "UNZA" }],
    recommendations: [{ text: "Recommended" }],
    certifications: [{ name: "Certificate" }],
    portfolio: [{ title: "Project" }],
  });

  const record = new AcademicRecord({
    studentId: "STUDENT1",
    cumulativeAverage: 3,
    courseRecords: [{ courseCode: "CS101" }],
    warnings: [{ type: "low_gpa" }],
    achievements: [{ name: "Award" }],
  });

  assert.equal(profile.academicInfo.shareAcademicStanding, false);
  for (const entries of [profile.experience, profile.education, profile.recommendations,
    profile.certifications, profile.portfolio, record.courseRecords, record.warnings, record.achievements]) {
    assert.ok(entries[0]._id);
  }
});
