import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';

interface SeedStudent {
  fullName: string;
  email: string;
  studentId: string;
  programme: string;
  currentSemester: number;
  cumulativeAverage: number;
  headline: string;
  bio: string;
  skills: string[];
  endorse_endorsements: number;
  connections: number;
  privacyLevel: 'public' | 'friends' | 'private';
}

interface SeedAcademic {
  studentId: string;
  semester: number;
  year: number;
  courses: Array<{
    code: string;
    name: string;
    credits: number;
    grade: string;
    gpa: number;
  }>;
  semesterGPA: number;
  cumulativeAverage: number;
  academicStanding: 'EXCELLENT' | 'GOOD' | 'SATISFACTORY' | 'AT_RISK' | 'PROBATION';
}

const SAMPLE_STUDENTS: SeedStudent[] = [
  {
    fullName: 'Alice Muleya',
    email: 'alice.muleya@unza.zm',
    studentId: 'STU001',
    programme: 'Computer Science',
    currentSemester: 6,
    cumulativeAverage: 3.85,
    headline: 'Software Engineer | Full-Stack Developer',
    bio: 'Passionate about building scalable applications. Interested in web and mobile development.',
    skills: ['React', 'TypeScript', 'Node.js', 'MongoDB', 'AWS'],
    endorse_endorsements: 24,
    connections: 45,
    privacyLevel: 'public',
  },
  {
    fullName: 'John Banda',
    email: 'john.banda@unza.zm',
    studentId: 'STU002',
    programme: 'Information Technology',
    currentSemester: 4,
    cumulativeAverage: 3.65,
    headline: 'Network Engineer | Cybersecurity Enthusiast',
    bio: 'Focusing on network security and infrastructure. CCNA certified.',
    skills: ['Networking', 'Linux', 'Cisco', 'Python', 'Security'],
    endorse_endorsements: 18,
    connections: 32,
    privacyLevel: 'public',
  },
  {
    fullName: 'Grace Chileshe',
    email: 'grace.chileshe@unza.zm',
    studentId: 'STU003',
    programme: 'Computer Science',
    currentSemester: 5,
    cumulativeAverage: 3.92,
    headline: 'AI/ML Researcher | Data Science',
    bio: 'Working on machine learning models for social impact.',
    skills: ['Python', 'TensorFlow', 'Data Science', 'SQL', 'Java'],
    endorse_endorsements: 32,
    connections: 58,
    privacyLevel: 'public',
  },
  {
    fullName: 'Chansa Mutembo',
    email: 'chansa.mutembo@unza.zm',
    studentId: 'STU004',
    programme: 'Information Technology',
    currentSemester: 3,
    cumulativeAverage: 3.45,
    headline: 'Mobile App Developer',
    bio: 'Building iOS and Android apps. Love creating beautiful UIs.',
    skills: ['Swift', 'Kotlin', 'Flutter', 'Firebase', 'UI/UX'],
    endorse_endorsements: 22,
    connections: 41,
    privacyLevel: 'public',
  },
  {
    fullName: 'Kabelo Phiri',
    email: 'kabelo.phiri@unza.zm',
    studentId: 'STU005',
    programme: 'Computer Science',
    currentSemester: 6,
    cumulativeAverage: 3.78,
    headline: 'DevOps Engineer | Cloud Infrastructure',
    bio: 'Interested in containerization and CI/CD pipelines.',
    skills: ['Docker', 'Kubernetes', 'Jenkins', 'AWS', 'Terraform'],
    endorse_endorsements: 20,
    connections: 38,
    privacyLevel: 'public',
  },
  {
    fullName: 'Nalini Patel',
    email: 'nalini.patel@unza.zm',
    studentId: 'STU006',
    programme: 'Information Technology',
    currentSemester: 5,
    cumulativeAverage: 3.88,
    headline: 'Database Administrator | Backend Developer',
    bio: 'Specialized in database optimization and performance tuning.',
    skills: ['PostgreSQL', 'MongoDB', 'Oracle', 'Java', 'SQL'],
    endorse_endorsements: 25,
    connections: 50,
    privacyLevel: 'public',
  },
  {
    fullName: 'Thabo Manyoni',
    email: 'thabo.manyoni@unza.zm',
    studentId: 'STU007',
    programme: 'Computer Science',
    currentSemester: 4,
    cumulativeAverage: 3.52,
    headline: 'Web Developer | Frontend Specialist',
    bio: 'Crafting responsive web experiences with modern frameworks.',
    skills: ['React', 'Vue.js', 'CSS', 'JavaScript', 'Next.js'],
    endorse_endorsements: 19,
    connections: 35,
    privacyLevel: 'public',
  },
  {
    fullName: 'Zainab Hassan',
    email: 'zainab.hassan@unza.zm',
    studentId: 'STU008',
    programme: 'Information Technology',
    currentSemester: 6,
    cumulativeAverage: 3.72,
    headline: 'Software Architect | Enterprise Solutions',
    bio: 'Designing scalable enterprise applications.',
    skills: ['Java', 'Spring Boot', 'Microservices', 'AWS', 'C#'],
    endorse_endorsements: 28,
    connections: 52,
    privacyLevel: 'public',
  },
  {
    fullName: 'Mwale Chikolo',
    email: 'mwale.chikolo@unza.zm',
    studentId: 'STU009',
    programme: 'Computer Science',
    currentSemester: 3,
    cumulativeAverage: 3.35,
    headline: 'Game Developer | Graphics Programmer',
    bio: 'Creating immersive gaming experiences.',
    skills: ['Unity', 'Unreal Engine', 'C++', 'C#', 'Graphics'],
    endorse_endorsements: 17,
    connections: 30,
    privacyLevel: 'friends',
  },
  {
    fullName: 'Elena Rodriguez',
    email: 'elena.rodriguez@unza.zm',
    studentId: 'STU010',
    programme: 'Information Technology',
    currentSemester: 5,
    cumulativeAverage: 3.68,
    headline: 'QA Engineer | Automation Specialist',
    bio: 'Ensuring quality software through comprehensive testing.',
    skills: ['Selenium', 'JUnit', 'TestNG', 'Python', 'API Testing'],
    endorse_endorsements: 21,
    connections: 42,
    privacyLevel: 'public',
  },
];

const SAMPLE_ACADEMIC_RECORDS: SeedAcademic[] = [
  {
    studentId: 'STU001',
    semester: 1,
    year: 1,
    courses: [
      { code: 'CS101', name: 'Introduction to Programming', credits: 3, grade: 'A', gpa: 4.0 },
      { code: 'MATH101', name: 'Calculus I', credits: 4, grade: 'A', gpa: 4.0 },
      { code: 'ENG101', name: 'Academic Writing', credits: 2, grade: 'B+', gpa: 3.5 },
      { code: 'PHYS101', name: 'Physics I', credits: 4, grade: 'A', gpa: 4.0 },
    ],
    semesterGPA: 3.9,
    cumulativeAverage: 3.9,
    academicStanding: 'EXCELLENT',
  },
  {
    studentId: 'STU001',
    semester: 2,
    year: 1,
    courses: [
      { code: 'CS102', name: 'Data Structures', credits: 3, grade: 'A', gpa: 4.0 },
      { code: 'MATH102', name: 'Linear Algebra', credits: 4, grade: 'A', gpa: 4.0 },
      { code: 'CS103', name: 'Web Development', credits: 3, grade: 'B+', gpa: 3.5 },
      { code: 'PHYS102', name: 'Physics II', credits: 4, grade: 'A-', gpa: 3.8 },
    ],
    semesterGPA: 3.85,
    cumulativeAverage: 3.85,
    academicStanding: 'EXCELLENT',
  },
  {
    studentId: 'STU002',
    semester: 1,
    year: 1,
    courses: [
      { code: 'IT101', name: 'Fundamentals of IT', credits: 3, grade: 'A-', gpa: 3.8 },
      { code: 'MATH101', name: 'Calculus I', credits: 4, grade: 'B+', gpa: 3.5 },
      { code: 'ENG101', name: 'Academic Writing', credits: 2, grade: 'A', gpa: 4.0 },
      { code: 'NET101', name: 'Introduction to Networks', credits: 4, grade: 'A', gpa: 4.0 },
    ],
    semesterGPA: 3.8,
    cumulativeAverage: 3.8,
    academicStanding: 'EXCELLENT',
  },
  {
    studentId: 'STU003',
    semester: 1,
    year: 1,
    courses: [
      { code: 'CS101', name: 'Introduction to Programming', credits: 3, grade: 'A', gpa: 4.0 },
      { code: 'MATH101', name: 'Calculus I', credits: 4, grade: 'A', gpa: 4.0 },
      { code: 'ENG101', name: 'Academic Writing', credits: 2, grade: 'A', gpa: 4.0 },
      { code: 'STAT101', name: 'Statistics I', credits: 4, grade: 'A', gpa: 4.0 },
    ],
    semesterGPA: 4.0,
    cumulativeAverage: 4.0,
    academicStanding: 'EXCELLENT',
  },
];

export async function POST(request: NextRequest) {
  try {
    // Check authorization
    const role = request.headers.get('x-user-role');

    if (!role || (role !== 'admin' && role !== 'service')) {
      return NextResponse.json(
        { error: 'Unauthorized: Admin or service role required' },
        { status: 403 }
      );
    }

    // Parse query parameters
    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action') || 'full'; // full, students, academic, clear

    // Ensure database connection
    if (mongoose.connection.readyState !== 1) {
      await mongoose.connect(process.env.MONGODB_URI || '');
    }

    // Lazy load models only when actually used
    const { StudentProfessionalProfile, AcademicRecord } = await import('@/lib/phase1-models');

    if (action === 'clear') {
      // Clear all existing data
      await StudentProfessionalProfile.deleteMany({});
      await AcademicRecord.deleteMany({});

      return NextResponse.json({
        success: true,
        message: 'All data cleared',
      });
    }

    const results = {
      studentsCreated: 0,
      studentsFailed: 0,
      academicCreated: 0,
      academicFailed: 0,
      errors: [] as string[],
    };

    // Seed students
    if (action === 'full' || action === 'students') {
      for (const student of SAMPLE_STUDENTS) {
        try {
          await StudentProfessionalProfile.create({
            studentId: student.studentId,
            academicInfo: {
              cumulativeAverage: student.cumulativeAverage,
              program: student.programme,
              yearOfStudy: Math.ceil(student.currentSemester / 2),
              academicStanding:
                student.cumulativeAverage >= 3.7
                  ? 'EXCELLENT'
                  : student.cumulativeAverage >= 3.3
                    ? 'GOOD'
                    : student.cumulativeAverage >= 2.8
                      ? 'SATISFACTORY'
                      : student.cumulativeAverage >= 2.0
                        ? 'AT_RISK'
                        : 'PROBATION',
            },
            professionalProfile: {
              headline: student.headline,
              bio: student.bio,
              skills: student.skills,
            },
            engagement: {
              endorsements: student.endorse_endorsements,
              connections: student.connections,
            },
            privacySettings: {
              profileVisibility: student.privacyLevel,
            },
          });
          results.studentsCreated++;
        } catch (error) {
          results.studentsFailed++;
          results.errors.push(
            `Failed to create student ${student.email}: ${error instanceof Error ? error.message : ''}`
          );
        }
      }
    }

    // Seed academic records
    if (action === 'full' || action === 'academic') {
      for (const record of SAMPLE_ACADEMIC_RECORDS) {
        try {
          await AcademicRecord.create({
            studentId: record.studentId,
            semester: record.semester,
            year: record.year,
            courses: record.courses,
            semesterGPA: record.semesterGPA,
            cumulativeAverage: record.cumulativeAverage,
            academicStanding: record.academicStanding,
          });
          results.academicCreated++;
        } catch (error) {
          results.academicFailed++;
          results.errors.push(
            `Failed to create academic record for ${record.studentId}: ${error instanceof Error ? error.message : ''}`
          );
        }
      }
    }

    return NextResponse.json({
      success: true,
      message: `Seed data created successfully`,
      ...results,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: 'Failed to seed data',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    // Ensure database connection
    if (mongoose.connection.readyState !== 1) {
      await mongoose.connect(process.env.MONGODB_URI || '');
    }

    // Lazy load models only when actually used
    const { StudentProfessionalProfile, AcademicRecord } = await import('@/lib/phase1-models');

    const studentCount = await StudentProfessionalProfile.countDocuments();
    const academicCount = await AcademicRecord.countDocuments();

    return NextResponse.json({
      students: studentCount,
      academicRecords: academicCount,
      sampleData: {
        studentsCount: SAMPLE_STUDENTS.length,
        academicRecordsCount: SAMPLE_ACADEMIC_RECORDS.length,
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: 'Failed to get seed status',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
