
import * as XLSX from "xlsx";
import { PDFParse } from "pdf-parse";

import { AppError } from "../../utils/AppError";
import { eligibleStudentRowSchema } from "./academics.validator";

export interface ParsedEligibleStudentRow {
  registrationNumber: string;
  name: string;
}

export async function parseEligibleStudentsFile(
  buffer: Buffer,
  originalName: string
): Promise<ParsedEligibleStudentRow[]> {
  const extension = originalName
    .slice(originalName.lastIndexOf("."))
    .toLowerCase();

  let rows: Record<string, unknown>[] = [];

  // =====================================================
  // PDF FILE
  // =====================================================

  if (extension === ".pdf") {
    const parser = new PDFParse({
      data: new Uint8Array(buffer),
    });

    try {
      const result = await parser.getText();

      const lines: string[] = result.text
        .split(/\r?\n/)
        .map((line: string) => line.trim())
        .filter((line: string) => line.length > 0);

      if (lines.length < 2) {
        throw new AppError(
          "The PDF contains no readable student records. Scanned PDFs may require OCR.",
          400,
          "EMPTY_FILE"
        );
      }

      const splitLine = (line: string): string[] => {
        if (line.includes("\t")) {
          return line
            .split("\t")
            .map((value: string) => value.trim());
        }

        if (line.includes(",")) {
          return line
            .split(",")
            .map((value: string) => value.trim());
        }

        return line
          .split(/\s{2,}/)
          .map((value: string) => value.trim());
      };

      const headers = splitLine(lines[0]);

      rows = lines.slice(1).map((line: string) => {
        const values = splitLine(line);

        return Object.fromEntries(
          headers.map((header: string, index: number) => [
            header,
            values[index] ?? "",
          ])
        );
      });
    } finally {
      await parser.destroy();
    }
  }

  // =====================================================
  // CSV AND XLSX FILES
  // =====================================================

  else if (extension === ".csv" || extension === ".xlsx") {
    const workbook = XLSX.read(buffer, {
      type: "buffer",
      raw: false,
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

    rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
      worksheet,
      {
        defval: "",
        raw: false,
      }
    );
  }

  // =====================================================
  // UNSUPPORTED FILE TYPE
  // =====================================================

  else {
    throw new AppError(
      "Only CSV, XLSX, and PDF files are supported.",
      400,
      "UNSUPPORTED_FILE_TYPE"
    );
  }

  // =====================================================
  // EMPTY FILE CHECK
  // =====================================================

  if (rows.length === 0) {
    throw new AppError(
      "The uploaded file contains no student records.",
      400,
      "EMPTY_FILE"
    );
  }

  // =====================================================
  // NORMALIZE AND VALIDATE STUDENT ROWS
  // =====================================================

  const students: ParsedEligibleStudentRow[] = [];

  const errors: Array<{
    row: number;
    errors: Record<string, string[] | undefined>;
  }> = [];

  rows.forEach((row, index) => {
    const result = eligibleStudentRowSchema.safeParse(row);

    if (!result.success) {
      errors.push({
        row: index + 2,
        errors: result.error.flatten().fieldErrors,
      });

      return;
    }

    students.push({
      registrationNumber: result.data.registrationNumber,
      name: result.data.name,
    });
  });

  // =====================================================
  // REPORT INVALID ROWS
  // =====================================================

  if (errors.length > 0) {
    throw new AppError(
      `The uploaded file contains invalid rows: ${JSON.stringify(errors)}`,
      400,
      "INVALID_FILE_ROWS"
    );
  }

  return students;
}
