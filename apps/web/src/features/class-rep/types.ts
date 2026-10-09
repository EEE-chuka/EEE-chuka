export interface EligibleStudent {
  id: string;
  name: string;
  registrationNumber: string;
}

export interface ClassList {
  id: string;
  departmentId?: string;
  programmeId?: string;
  academicYearId?: string;
  yearOfStudy?: number;
  semester?: number;
  eligibleStudents?: EligibleStudent[];
  [key: string]: unknown;
}

export interface ExamCard {
  id: string;
  status: "SUBMITTED" | "PROCESSED";
  student?: {
    id?: string;
    name?: string;
    registrationNumber?: string;
  };
  studentId?: string;
  name?: string;
  registrationNumber?: string;
  createdAt?: string;
  updatedAt?: string;
  [key: string]: unknown;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}