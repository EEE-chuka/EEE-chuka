
import "dotenv/config";

import { randomBytes } from "node:crypto";
import { prisma } from "../src/lib/prisma";
import { hashPassword } from "../src/lib/password";

async function initializeStudentPasswords() {
  if (process.env.CONFIRM_TEST_DATABASE !== "YES") {
    throw new Error(
      "Set CONFIRM_TEST_DATABASE=YES to confirm this is the intended test database."
    );
  }

  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is missing.");
  }

  const applyChanges = process.argv.includes("--apply");

  // Find all users who have student profiles.
  const students = await prisma.user.findMany({
    where: {
      studentProfile: {
        isNot: null,
      },
    },
    select: {
      id: true,
      name: true,
      passwordHash: true,
      studentProfile: {
        select: {
          eligibleStudent: {
            select: {
              registrationNumber: true,
            },
          },
        },
      },
    },
  });

  const studentsWithoutPasswords = students.filter(
    (student) => !student.passwordHash
  );

  console.log(`Student accounts found: ${students.length}`);
  console.log(
    `Accounts requiring passwords: ${studentsWithoutPasswords.length}`
  );

  if (!applyChanges) {
    console.log("\nDRY RUN: No database records were changed.");
    console.log("Run again with --apply to initialize passwords.");
    return;
  }

  if (studentsWithoutPasswords.length === 0) {
    console.log("All student accounts already have passwords.");
    return;
  }

  // Generate unique passwords and hash them.
  const updates = await Promise.all(
    studentsWithoutPasswords.map(async (student) => {
      const temporaryPassword = randomBytes(12).toString("base64url");

      const passwordHash = await hashPassword(temporaryPassword);

      return {
        id: student.id,
        registrationNumber:
          student.studentProfile!.eligibleStudent.registrationNumber,
        temporaryPassword,
        passwordHash,
      };
    })
  );

  // Update only passwordHash, inside one transaction.
  await prisma.$transaction(async (tx) => {
    for (const update of updates) {
      await tx.user.update({
        where: {
          id: update.id,
          passwordHash: null,
        },
        data: {
          passwordHash: update.passwordHash,
        },
      });
    }
  });

  // Display credentials once after successful updates.
  console.log("\nPASSWORD INITIALIZATION SUCCESSFUL\n");

  for (const update of updates) {
    console.log("--------------------------------");
    console.log(`Registration: ${update.registrationNumber}`);
    console.log(`Temporary password: ${update.temporaryPassword}`);
  }

  console.log("--------------------------------");
  console.log(
    "\nSave these temporary passwords securely. They will not be displayed again."
  );
}

initializeStudentPasswords()
  .catch((error) => {
    console.error("Initialization failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
