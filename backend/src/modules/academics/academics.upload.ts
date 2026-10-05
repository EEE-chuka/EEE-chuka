import * as XLSX from "xlsx";
import { AppError } from "../../utils/AppError";

import {
  eligibleStudentRowSchema,
} from "./academics.validator";

export function parseEligibleStudentsFile(
  buffer: Buffer
) {
  const workbook = XLSX.read(buffer, {
    type: "buffer",
  });

  const firstSheetName = workbook.SheetNames[0];

  if (!firstSheetName) {
    throw new AppError(
      "The uploaded file does not contain a worksheet.",
      400,
      "EMPTY_FILE"
    );
  }

  const worksheet = workbook.Sheets[firstSheetName];

  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
    worksheet,
    {
      defval: "",
      raw: false,
    }
  );

  if (rows.length === 0) {
    throw new AppError(
      "The uploaded file contains no student records.",
      400,
      "EMPTY_FILE"
    );
  }

  const students = [];
  const errors = [];

  for (let index = 0; index < rows.length; index++) {
    const row = rows[index];

    const normalizedRow = {
      registrationNumber:
        String(row.registrationNumber ?? "").trim(),

      name: String(row.name ?? "").trim(),
    };

    const result =
      eligibleStudentRowSchema.safeParse(normalizedRow);

    if (!result.success) {
      errors.push({
        row: index + 2,
        errors: result.error.flatten().fieldErrors,
      });

      continue;
    }

    students.push(result.data);
  }

  if (errors.length > 0) {
    throw new AppError(
      "The uploaded file contains invalid rows.",
      400,
      "INVALID_FILE_ROWS"
    );
  }

  return students;
}