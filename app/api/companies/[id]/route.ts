import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/authOptions";
import { connectToDatabase } from "@/lib/database";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await connectToDatabase();
    const { Company, CompanyReview } = await import("@/lib/phase2-models");

    const company = await Company.findById(id)
      .select(
        "name email logo banner description industry website size location foundedYear verified internshipsPosted averageRating reviewsCount followersCount socialLinks"
      )
      .lean()
      .exec();

    if (!company) {
      return NextResponse.json({ success: false, error: "Company not found" }, { status: 404 });
    }

    // Get recent reviews
    const reviews = await CompanyReview.find({ company: id, verified: true })
      .select("rating title review aspect createdAt anonymous")
      .sort({ createdAt: -1 })
      .limit(5)
      .lean()
      .exec();

    return NextResponse.json({
      success: true,
      data: {
        ...company,
        recentReviews: reviews,
      },
    });
  } catch (error) {
    console.error("GET /api/companies/[id]:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch company profile" },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();
    const { Company, Recruiter } = await import("@/lib/phase2-models");

    // Verify recruiter belongs to company
    const recruiter = await Recruiter.findOne({ email: session.user.email }).exec();
    if (!recruiter) {
      return NextResponse.json(
        { success: false, error: "Only recruiters can update company details" },
        { status: 403 }
      );
    }

    const company = await Company.findById(id).exec();
    if (!company) {
      return NextResponse.json({ success: false, error: "Company not found" }, { status: 404 });
    }

    if (company._id.toString() !== recruiter.company.toString()) {
      return NextResponse.json(
        { success: false, error: "You can only update your own company details" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const allowedFields = [
      "description",
      "website",
      "logo",
      "banner",
      "phone",
      "size",
      "foundedYear",
      "socialLinks",
    ];

    Object.keys(body).forEach((key: string) => {
      if (allowedFields.includes(key)) {
        if (key === "socialLinks") {
          company.socialLinks = { ...company.socialLinks, ...body[key] };
        } else {
          (company as any)[key] = body[key];
        }
      }
    });

    company.updatedAt = new Date();
    await company.save();

    return NextResponse.json({
      success: true,
      data: company,
      message: "Company details updated successfully",
    });
  } catch (error) {
    console.error("PUT /api/companies/[id]:", error);
    return NextResponse.json(
      { success: false, error: "Failed to update company details" },
      { status: 500 }
    );
  }
}
