
import { prisma } from "../../lib/prisma";
import cloudinary from "../../lib/cloudinary";
import { AppError } from "../../utils/AppError";
import {
  ExamCardStatus,
} from "../../generated/prisma/client";
import type { UploadApiResponse } from "cloudinary";
import type { AuthenticatedUser } from "../auth/auth.types";
import { loadClassAccessContext } from "../auth/class-access.service";
import { isClassServiceEnabled } from "../academics/availability.service";
import * as archiver from "archiver";
import { PassThrough, Readable } from "node:stream";
interface UploadExamCardInput {
  userId: string;
  file: Express.Multer.File;
}

/**
 * Ensure the authenticated user has permission to view
 * exam cards belonging to a class.
 */
async function requireExamCardViewPermission(
  user: AuthenticatedUser,
  classListId: string
) {
  const access = await loadClassAccessContext(
    user,
    classListId
  );

  if (
    !access.isSuperAdmin &&
    !access.isMainRepresentative &&
    !access.permissions.includes("VIEW_EXAM_CARDS")
  ) {
    throw new AppError(
      "You do not have permission to view exam cards for this class.",
      403,
      "EXAM_CARD_ACCESS_DENIED"
    );
  }

  if (!(await isClassServiceEnabled(classListId, "examCardsEnabled"))) {
    throw new AppError(
      "Exam-card services are not currently available for this class.",
      403,
      "EXAM_CARDS_UNAVAILABLE"
    );
  }

  return access;
}

/**
 * Upload an exam card for a student.
 */
export async function uploadExamCard({
  userId,
  file,
}: UploadExamCardInput) {
  const student = await prisma.studentProfile.findUnique({
    where: {
      userId,
    },
    include: {
      eligibleStudent: {
        include: {
          classList: true,
        },
      },
    },
  });

  if (!student) {
    throw new AppError(
      "Student profile not found.",
      404,
      "STUDENT_PROFILE_NOT_FOUND"
    );
  }

  const classListId = student.eligibleStudent.classListId;

  if (!(await isClassServiceEnabled(classListId, "examCardsEnabled"))) {
    throw new AppError("Exam-card submissions are not currently available for your class.", 403, "EXAM_CARDS_UNAVAILABLE");
  }

  const existingExamCard = await prisma.examCard.findUnique({
    where: {
      studentId_classListId: {
        studentId: student.id,
        classListId,
      },
    },
  });

  if (existingExamCard) {
    throw new AppError(
      "You have already uploaded an exam card for this class.",
      409,
      "EXAM_CARD_ALREADY_EXISTS"
    );
  }

  const uploadResult = await uploadExamCardToCloudinary(file);

  const examCard = await prisma.examCard.create({
    data: {
      studentId: student.id,
      classListId,
      fileName: file.originalname,
      cloudinaryPublicId: uploadResult.public_id,
      cloudinaryUrl: uploadResult.secure_url,
      status: ExamCardStatus.SUBMITTED,
    },
  });

  return examCard;
}

/**
 * Upload the exam card PDF to Cloudinary.
 */
function uploadExamCardToCloudinary(
  file: Express.Multer.File
): Promise<UploadApiResponse> {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        resource_type: "raw",
        folder: "engineering-hub/exam-cards",
        type: "authenticated",
      },
      (error, result) => {
        if (error || !result) {
          reject(
            new AppError(
              "Failed to upload exam card to storage.",
              500,
              "EXAM_CARD_STORAGE_UPLOAD_FAILED"
            )
          );
          return;
        }

        resolve(result);
      }
    );

    stream.end(file.buffer);
  });
}

/**
 * Get all exam cards belonging to the authenticated student.
 */
export async function getMyExamCards(userId: string) {
  const student = await prisma.studentProfile.findUnique({
    where: {
      userId,
    },
  });

  if (!student) {
    throw new AppError(
      "Student profile not found.",
      404,
      "STUDENT_PROFILE_NOT_FOUND"
    );
  }

  const eligibleStudent = await prisma.eligibleStudent.findUnique({
    where: { id: student.eligibleStudentId },
    select: { classListId: true },
  });
  if (!eligibleStudent || !(await isClassServiceEnabled(eligibleStudent.classListId, "examCardsEnabled"))) {
    throw new AppError("Exam-card services are not currently available for your class.", 403, "EXAM_CARDS_UNAVAILABLE");
  }

  return prisma.examCard.findMany({
    where: {
      studentId: student.id,
    },
    include: {
      classList: {
        include: {
          programme: true,
          academicYear: true,
        },
      },
    },
    orderBy: {
      uploadedAt: "desc",
    },
  });
}

/**
 * Get a specific exam card belonging to the authenticated student.
 */
export async function getExamCardById(
  userId: string,
  examCardId: string
) {
  const examCard = await prisma.examCard.findUnique({
    where: {
      id: examCardId,
    },
    include: {
      student: {
        select: {
          userId: true,
          eligibleStudent: {
            select: {
              registrationNumber: true,
              name: true,
            },
          },
        },
      },
      classList: {
        include: {
          programme: true,
          academicYear: true,
        },
      },
    },
  });

  if (!examCard) {
    throw new AppError(
      "Exam card not found.",
      404,
      "EXAM_CARD_NOT_FOUND"
    );
  }

  if (examCard.student.userId !== userId) {
    throw new AppError(
      "You do not have permission to access this exam card.",
      403,
      "EXAM_CARD_ACCESS_DENIED"
    );
  }

  const ownerProfile = await prisma.studentProfile.findUnique({
    where: { userId },
    select: { eligibleStudent: { select: { classListId: true } } },
  });
  if (!ownerProfile || !(await isClassServiceEnabled(ownerProfile.eligibleStudent.classListId, "examCardsEnabled"))) {
    throw new AppError("Exam-card services are not currently available for your class.", 403, "EXAM_CARDS_UNAVAILABLE");
  }

  return examCard;
}

/**
 * Get all exam cards submitted for a class.
 *
 * Access is controlled by the VIEW_EXAM_CARDS permission.
 * Main Class Reps and Super Admins have full access.
 */
export async function getClassExamCards(
  user: AuthenticatedUser,
  classListId: string
) {
  await requireExamCardViewPermission(user, classListId);

  const examCards = await prisma.examCard.findMany({
    where: {
      classListId,
    },
    include: {
      student: {
        include: {
          eligibleStudent: {
            select: {
              registrationNumber: true,
              name: true,
            },
          },
        },
      },
    },
    orderBy: {
      uploadedAt: "asc",
    },
  });

  return examCards.map((examCard) => ({
    ...examCard,
    student: {
      ...examCard.student,
      name: examCard.student.eligibleStudent.name,
      registrationNumber:
        examCard.student.eligibleStudent.registrationNumber,
    },
  }));
}

/**
 * Generate a short-lived secure download URL for an exam card.
 *
 * Allowed users:
 * - The student who owns the exam card
 * - Main Class Rep
 * - Assistant with VIEW_EXAM_CARDS
 * - SUPER_ADMIN
 */
export async function getExamCardDownloadUrl(
  user: AuthenticatedUser,
  examCardId: string
) {
  const examCard = await prisma.examCard.findUnique({
    where: {
      id: examCardId,
    },
    include: {
      student: {
        select: {
          userId: true,
        },
      },
      classList: {
        select: {
          id: true,
        },
      },
    },
  });

  if (!examCard) {
    throw new AppError(
      "Exam card not found.",
      404,
      "EXAM_CARD_NOT_FOUND"
    );
  }

  const isOwner = examCard.student.userId === user.id;

  if (!isOwner) {
    await requireExamCardViewPermission(
      user,
      examCard.classList.id
    );
  } else {
    const ownerProfile = await prisma.studentProfile.findUnique({
      where: { userId: user.id },
      select: { eligibleStudent: { select: { classListId: true } } },
    });
    if (!ownerProfile || !(await isClassServiceEnabled(ownerProfile.eligibleStudent.classListId, "examCardsEnabled"))) {
      throw new AppError("Exam-card services are not currently available for your class.", 403, "EXAM_CARDS_UNAVAILABLE");
    }
  }

  const downloadUrl =
    cloudinary.utils.private_download_url(
      examCard.cloudinaryPublicId,
      "pdf",
      {
        resource_type: "raw",
        type: "authenticated",
        attachment: true,
        expires_at:
          Math.floor(Date.now() / 1000) + 300,
      }
    );

  return {
    downloadUrl,
    expiresIn: 300,
  };
}

/**
 * Generate a ZIP archive containing all submitted exam cards
 * for a class.
 *
 * Access is controlled by VIEW_EXAM_CARDS permission.
 */
export async function downloadClassExamCardsZip(
  user: AuthenticatedUser,
  classListId: string
) {
  await requireExamCardViewPermission(user, classListId);

  const examCards = await prisma.examCard.findMany({
    where: {
      classListId,
      status: ExamCardStatus.SUBMITTED,
    },
    include: {
      student: {
        include: {
          eligibleStudent: {
            select: {
              registrationNumber: true,
              name: true,
            },
          },
        },
      },
    },
    orderBy: {
      uploadedAt: "asc",
    },
  });

  if (examCards.length === 0) {
    throw new AppError(
      "No submitted exam cards are available for this class.",
      404,
      "NO_EXAM_CARDS_FOUND"
    );
  }

const archive = new archiver.ZipArchive({
  zlib: { level: 6 },
});

  const output = new PassThrough();

archive.on("error", (error: Error) => {
  output.destroy(error);
});

  archive.pipe(output);

  // Fetch and append each authenticated Cloudinary file.
  void (async () => {
    for (const examCard of examCards) {
      const downloadUrl =
        cloudinary.utils.private_download_url(
          examCard.cloudinaryPublicId,
          "pdf",
          {
            resource_type: "raw",
            type: "authenticated",
            attachment: true,
            expires_at: Math.floor(Date.now() / 1000) + 300,
          }
        );

      const response = await fetch(downloadUrl);

      if (!response.ok || !response.body) {
        throw new Error(
          `Failed to retrieve exam card for ${examCard.student.eligibleStudent.registrationNumber}.`
        );
      }

      const fileStream = Readable.fromWeb(
        response.body as import("node:stream/web").ReadableStream<Uint8Array>
      );

      const registrationNumber =
        examCard.student.eligibleStudent.registrationNumber;

      const safeFileName = registrationNumber.replace(
        /[^a-zA-Z0-9_-]/g,
        "_"
      );

      archive.append(fileStream, {
        name: `${safeFileName}.pdf`,
      });
    }

    await archive.finalize();
  })().catch((error) => {
    archive.destroy(
      error instanceof Error
        ? error
        : new Error("Failed to generate exam cards ZIP archive.")
    );
  });

  return {
    stream: output,
    fileCount: examCards.length,
  };
}
