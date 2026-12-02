import { AcademicRecord } from "@/lib/phase1-models";

export async function getImportedAcademic(studentId: string) {
  const record = await AcademicRecord.findOne({
    studentId,
    verificationDate: { $type: "date", $lte: new Date() },
  }).select("cumulativeAverage verificationDate").lean();

  if (!record || typeof record.cumulativeAverage !== "number" ||
      !Number.isFinite(record.cumulativeAverage) || record.cumulativeAverage < 0 ||
      record.cumulativeAverage > 5 || !(record.verificationDate instanceof Date)) {
    return null;
  }
  return {
    cumulativeAverage: record.cumulativeAverage,
    verificationDate: record.verificationDate.toISOString(),
  };
}
