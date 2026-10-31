import { prisma } from "../../lib/prisma";
import cloudinary from "../../lib/cloudinary";
import { AppError } from "../../utils/AppError";
import { ExamCardStatus } from "../../generated/prisma/client";
import type { UploadApiResponse } from "cloudinary";

interface UploadExamCardInput {
  userId: string;
  file: Express.Multer.File;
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

  return examCard;
}

/**
 * Get all exam cards submitted for a class.
 *
 * Access to the class itself is handled by
 * requireClassExamCardAccess middleware.
 */

export async function getClassExamCards(
  classListId: string
) {
  const classList = await prisma.classList.findUnique({
    where: {
      id: classListId,
    },
  });

  if (!classList) {
    throw new AppError(
      "Class list not found.",
      404,
      "CLASS_LIST_NOT_FOUND"
    );
  }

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
 * - The class representative of that class
 * - SUPER_ADMIN
 */
export async function getExamCardDownloadUrl(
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
        },
      },
      classList: {
        select: {
          representativeId: true,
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

  const isOwner =
    examCard.student.userId === userId;

  const isClassRepresentative =
    examCard.classList.representativeId === userId;

  const user = await prisma.user.findUnique({
    where: {
      id: userId,
    },
    select: {
      platformRole: true,
    },
  });

  const isSuperAdmin =
    user?.platformRole === "SUPER_ADMIN";

  if (
    !isOwner &&
    !isClassRepresentative &&
    !isSuperAdmin
  ) {
    throw new AppError(
      "You do not have permission to download this exam card.",
      403,
      "EXAM_CARD_DOWNLOAD_DENIED"
    );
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