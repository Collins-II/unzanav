import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/authOptions";
import { connectToDatabase } from "@/lib/database";
import mongoose from "mongoose";
import "@/lib/database/models/User";

class ApplicationConflict extends Error {}

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();
    const { Application } = await import("@/lib/phase2-models");

    const { searchParams } = new URL(req.url);
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.max(1, Math.min(50, parseInt(searchParams.get("limit") || "10", 10)));
    const skip = (page - 1) * limit;
    const status = searchParams.get("status");
    const sort = searchParams.get("sort") || "-appliedDate";

    const filter: Record<string, any> = { student: session.user.id };
    if (status && ["applied", "reviewing", "shortlisted", "interviewing", "offered", "offer_accepted", "offer_declined", "rejected", "accepted", "withdrawn"].includes(status)) {
      filter.status = status;
    }

    const [applications, total] = await Promise.all([
      Application.find(filter)
        .select("-notes -timeline.note")
        .populate("internship", "title description location remote salary experienceLevel")
        .populate("company", "name logo industry")
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean()
        .exec(),
      Application.countDocuments(filter),
    ]);

    return NextResponse.json({
      success: true,
      data: applications.map(({ timeline, ...application }) => ({
        ...application,
        timeline: (timeline ?? []).map(({ status, date }) => ({ status, date })),
      })),
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("GET /api/applications:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch applications" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();
    const { Application, Internship, Company } = await import("@/lib/phase2-models");
    const { StudentProfessionalProfile } = await import("@/lib/phase1-models");
    const body = await req.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ success: false, error: "Invalid application" }, { status: 400 });
    }
    const { internshipId, resume, coverLetter } = body;
    if (session.user.role !== "student" || !session.user.studentId) {
      return NextResponse.json({ success: false, error: "Student access required" }, { status: 403 });
    }

    if (typeof internshipId !== "string" || !mongoose.isValidObjectId(internshipId)) {
      return NextResponse.json(
        { success: false, error: "A valid internship ID is required" },
        { status: 400 }
      );
    }
    if ((resume != null && typeof resume !== "string") ||
        (coverLetter != null && typeof coverLetter !== "string")) {
      return NextResponse.json(
        { success: false, error: "Resume and cover letter must be text" },
        { status: 400 }
      );
    }

    const application = await mongoose.connection.transaction(async (transaction) => {
      const internship = await Internship.findById(internshipId).session(transaction).exec();
      if (!internship || internship.status !== "active" || !internship.applicationDeadline ||
          !Number.isFinite(internship.applicationDeadline.getTime()) || internship.applicationDeadline.getTime() <= Date.now()) {
        throw new ApplicationConflict("This internship is no longer accepting applications");
      }
      const existingApp = await Application.findOne({ internship: internshipId, student: session.user.id }).session(transaction).exec();
      if (existingApp) throw new ApplicationConflict("You have already applied for this internship");
      const application = new Application({
        internship: internshipId, student: session.user.id, company: internship.company,
        resume: resume || null, coverLetter: coverLetter || null,
        status: "applied", appliedDate: new Date(),
        timeline: [{ status: "applied", date: new Date(), note: "Application submitted" }],
      });
      await application.save({ session: transaction });
      const updated = await Internship.updateOne(
        { _id: internship._id, status: "active", applicationDeadline: { $gt: new Date() } },
        { $inc: { applicationsCount: 1 } }, { session: transaction }
      );
      if (!updated.matchedCount) throw new ApplicationConflict("This internship is no longer accepting applications");
      const company = await Company.updateOne(
        { _id: internship.company, verified: true }, { $inc: { totalApplications: 1 } }, { session: transaction }
      );
      if (!company.matchedCount) throw new ApplicationConflict("This company is no longer approved");
      await StudentProfessionalProfile.updateOne(
        { studentId: session.user.studentId },
        { $addToSet: { awards: "first_application" } },
        { upsert: true, session: transaction, setDefaultsOnInsert: true }
      );
      return application;
    });

    return NextResponse.json(
      {
        success: true,
        data: application,
        message: "Application submitted successfully",
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof ApplicationConflict) {
      return NextResponse.json({ success: false, error: error.message }, { status: 409 });
    }
    if (error instanceof SyntaxError) {
      return NextResponse.json({ success: false, error: "Invalid JSON" }, { status: 400 });
    }
    if (error && typeof error === "object" && "code" in error && error.code === 11000) {
      return NextResponse.json(
        { success: false, error: "The application conflicted with another update. Check your applications and retry if needed." },
        { status: 409 }
      );
    }
    console.error("POST /api/applications:", error);
    return NextResponse.json(
      { success: false, error: "Failed to submit application" },
      { status: 500 }
    );
  }
}
