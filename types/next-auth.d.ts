import "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: string;
      studentId?: string;
      sessionVersion?: number;
    } & DefaultSession["user"];
  }

  interface User {
    role?: string;
    studentId?: string;
    sessionVersion?: number;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    role?: string;
    studentId?: string;
    sessionVersion?: number;
  }
}
