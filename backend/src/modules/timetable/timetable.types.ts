
import {
  DayOfWeek,
  ExamType,
  TimetableEntryStatus,
} from "../../generated/prisma/client";

export type TimetableDisplayStatus =
  | "UPCOMING"
  | "ONGOING"
  | "COMPLETED"
  | "BOUNCED"
  | "CANCELLED"
  | "RESCHEDULED";

export interface CreateTimetableEntryInput {
  classListId: string;
  unitId: string;
  dayOfWeek: DayOfWeek;
  startTime: string;
  endTime: string;
  venue?: string;
  lecturer?: string;
}

export interface UpdateTimetableEntryInput {
  unitId?: string;
  dayOfWeek?: DayOfWeek;
  startTime?: string;
  endTime?: string;
  venue?: string;
  lecturer?: string;
  status?: TimetableEntryStatus;
  statusNote?: string;
}

export interface TimetableEntryWithDisplayStatus {
  id: string;
  classListId: string;
  unitId: string;
  dayOfWeek: DayOfWeek;
  startTime: string;
  endTime: string;
  venue: string | null;
  lecturer: string | null;
  status: TimetableEntryStatus;
  statusNote: string | null;
  displayStatus: TimetableDisplayStatus;
  unit: {
    id: string;
    code: string;
    name: string;
  };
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
  status?: TimetableEntryStatus;
  statusNote?: string;
}
