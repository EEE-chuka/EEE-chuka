import * as XLSX from "xlsx";

import { AppError } from "../../utils/AppError";

export interface ParsedEligibleStudentRow {
  registrationNumber: string;
  name: string;
}

export function parseEligibleStudentsFile(
  buffer: Buffer
): ParsedEligibleStudentRow[] {
  const workbook = XLSX.read(buffer, {
    type: "buffer",
  });

  const sheetName = workbook.SheetNames[0];

  if (!sheetName) {
    throw new AppError(
      "The uploaded file does not contain a worksheet.",
      400,
      "EMPTY_FILE"
    );
  }

  const worksheet = workbook.Sheets[sheetName];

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

  return rows.map((row) => ({
    registrationNumber: String(
      row.registrationNumber ?? ""
    ).trim(),

    name: String(row.name ?? "").trim(),
  }));
}