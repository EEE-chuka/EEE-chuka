
export type ExamType =
  | "CAT"
  | "END_SEMESTER"
  | "SUPPLEMENTARY";

export type ExamEntryStatus =
  | "SCHEDULED"
  | "CANCELLED"
  | "BOUNCED"
  | "RESCHEDULED";

export interface ExamUnit {
  id: string;
  code: string;
  name: string;
}

export interface ExamEntry {
  id: string;
  classListId: string;
  unitId: string;
  examType: ExamType;
  examDate: string;
  startTime: string;
  endTime: string;
  venue: string;
  status: ExamEntryStatus;
  statusNote: string | null;
  unit: ExamUnit;
}

export interface CreateExamEntryInput {
  classListId: string;
  unitId: string;
  examType: ExamType;
  examDate: string;
  startTime: string;
  endTime: string;
  venue: string;
}

export interface UpdateExamEntryInput {
  unitId?: string;
  examType?: ExamType;
  examDate?: string;
  startTime?: string;
  endTime?: string;
  venue?: string;
  status?: ExamEntryStatus;
  statusNote?: string | null;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface ApiMessageResponse {
  success: boolean;
  message?: string;
}

export type ExamTimetableView = "today" | "all";
