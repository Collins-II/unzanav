import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const { Company, Internship, Recruiter, CompanyReview } = await import("@/lib/phase2-models");

    // Clear existing Phase 2 data
    await Promise.all([
      Company.deleteMany({}),
      Internship.deleteMany({}),
      Recruiter.deleteMany({}),
      CompanyReview.deleteMany({}),
    ]);

    // Create sample companies
    const companies = await Company.insertMany([
      {
        name: "TechCorp Solutions",
        email: "hr@techcorp.com",
        website: "https://techcorp.com",
        description: "Leading technology company specializing in AI and cloud solutions",
        industry: "Technology",
        size: "201-500",
        location: "Lusaka, Zambia",
        verified: true,
        averageRating: 4.5,
      },
      {
        name: "FinanceFlow Ltd",
        email: "careers@financeflow.com",
        website: "https://financeflow.com",
        description: "Premier fintech company providing digital banking solutions",
        industry: "Finance",
        size: "51-200",
        location: "Lilongwe, Malawi",
        verified: true,
        averageRating: 4.3,
      },
      {
        name: "HealthCare Plus",
        email: "hr@healthcareplus.com",
        website: "https://healthcareplus.com",
        description: "Healthcare technology and consultancy services",
        industry: "Healthcare",
        size: "11-50",
        location: "Harare, Zimbabwe",
        verified: true,
        averageRating: 4.7,
      },
    ]);

    // Create sample internships
    const internships = await Internship.insertMany([
      {
        title: "Frontend Developer Intern",
        description: "Join our frontend team to build amazing user interfaces with React and TypeScript.",
        company: companies[0]._id,
        location: "Lusaka, Zambia",
        remote: true,
        duration: "6 months",
        salary: 500000,
        requiredSkills: ["React", "TypeScript", "CSS"],
        preferredSkills: ["Next.js", "GraphQL"],
        industry: "Technology",
        experienceLevel: "fresher",
        applicationDeadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        startDate: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000),
        numberOfPositions: 3,
        status: "active",
      },
      {
        title: "Backend Engineer Intern",
        description: "Build scalable APIs and microservices using Node.js and Python.",
        company: companies[0]._id,
        location: "Lusaka, Zambia",
        remote: false,
        duration: "6 months",
        salary: 600000,
        requiredSkills: ["Node.js", "Python", "MongoDB"],
        preferredSkills: ["Docker", "AWS"],
        industry: "Technology",
        experienceLevel: "junior",
        applicationDeadline: new Date(Date.now() + 25 * 24 * 60 * 60 * 1000),
        startDate: new Date(Date.now() + 40 * 24 * 60 * 60 * 1000),
        numberOfPositions: 2,
        status: "active",
      },
      {
        title: "Data Analytics Intern",
        description: "Analyze financial trends and create data visualizations.",
        company: companies[1]._id,
        location: "Lilongwe, Malawi",
        remote: true,
        duration: "3 months",
        salary: 400000,
        requiredSkills: ["Python", "SQL", "Excel"],
        preferredSkills: ["Tableau", "Power BI"],
        industry: "Finance",
        experienceLevel: "fresher",
        applicationDeadline: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000),
        startDate: new Date(Date.now() + 35 * 24 * 60 * 60 * 1000),
        numberOfPositions: 5,
        status: "active",
      },
      {
        title: "Healthcare Systems Developer",
        description: "Develop health management information systems.",
        company: companies[2]._id,
        location: "Harare, Zimbabwe",
        remote: false,
        duration: "9 months",
        salary: 550000,
        requiredSkills: ["Java", "Database Design"],
        preferredSkills: ["Spring Boot", "Oracle"],
        industry: "Healthcare",
        experienceLevel: "intermediate",
        applicationDeadline: new Date(Date.now() + 28 * 24 * 60 * 60 * 1000),
        startDate: new Date(Date.now() + 50 * 24 * 60 * 60 * 1000),
        numberOfPositions: 2,
        status: "active",
      },
    ]);

    // Create recruiters
    await Recruiter.insertMany([
      { name: "John Smith", email: "john@techcorp.com", company: companies[0]._id, role: "hr", verified: true },
      {
        name: "Mary Johnson",
        email: "mary@financeflow.com",
        company: companies[1]._id,
        role: "hiring_manager",
        verified: true,
      },
      { name: "David Wilson", email: "david@healthcareplus.com", company: companies[2]._id, role: "admin", verified: true },
    ]);

    // Update company counters
    await Company.findByIdAndUpdate(companies[0]._id, { internshipsPosted: 2 });
    await Company.findByIdAndUpdate(companies[1]._id, { internshipsPosted: 1 });
    await Company.findByIdAndUpdate(companies[2]._id, { internshipsPosted: 1 });

    return NextResponse.json(
      {
        success: true,
        message: "Seed data created",
        data: { companies: companies.length, internships: internships.length, recruiters: 3 },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error seeding:", error);
    return NextResponse.json({ success: false, error: "Failed to seed data" }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const { Company, Internship } = await import("@/lib/phase2-models");

    const companies = await Company.countDocuments();
    const internships = await Internship.countDocuments();

    return NextResponse.json({
      success: true,
      data: { companies, internships, status: companies > 0 ? "seeded" : "empty" },
    });
  } catch (error) {
    return NextResponse.json({ success: false, error: "Failed to check data" }, { status: 500 });
  }
}
