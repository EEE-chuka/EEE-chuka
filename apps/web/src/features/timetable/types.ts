
export type TimetableView = "today" | "week";

export type DayOfWeek =
  | "MONDAY"
  | "TUESDAY"
  | "WEDNESDAY"
  | "THURSDAY"
  | "FRIDAY"
  | "SATURDAY"
  | "SUNDAY";

export type TimetableEntryStatus =
  | "SCHEDULED"
  | "CANCELLED"
  | "BOUNCED"
  | "RESCHEDULED";

export type TimetableDisplayStatus =
  | "UPCOMING"
  | "ONGOING"
  | "COMPLETED"
  | "BOUNCED"
  | "CANCELLED"
  | "RESCHEDULED";

export interface TimetableUnit {
  id: string;
  code: string;
  name: string;
}

export interface TimetableEntry {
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
  unit: TimetableUnit;
}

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

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface ApiMessageResponse {
  success: boolean;
  message?: string;
}
