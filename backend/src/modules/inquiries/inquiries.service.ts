
import { ProductInquiryStatus } from "../../generated/prisma/client";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";
import { createAuditLog } from "../audit-logs/audit-logs.writer";



interface CreateInquiryInput {
  title: string;
  description: string;
  category:
    | "MERCHANDISE"
    | "ELECTRONICS"
    | "ACCESSORIES"
    | "BOOKS"
    | "SERVICES"
    | "OTHER";
  contactName: string;
  contactPhone: string;
  whatsappNumber?: string;
}

interface ListInquiriesInput {
  page: number;
  limit: number;
  category?: CreateInquiryInput["category"];
}

export async function createInquiry(
  buyerId: string,
  input: CreateInquiryInput,
) {
  return prisma.$transaction(async (tx) => {
    const inquiry = await tx.productInquiry.create({
      data: {
        title: input.title,
        description: input.description,
        category: input.category,
        contactName: input.contactName,
        contactPhone: input.contactPhone,
        whatsappNumber: input.whatsappNumber,
        buyerId,
      },
      select: {
        id: true,
        title: true,
        description: true,
        category: true,
        status: true,
        createdAt: true,
      },
    });

    await createAuditLog(tx, {
      action: "INQUIRY_CREATED",
      entityType: "PRODUCT_INQUIRY",
      entityId: inquiry.id,
      description: `Buyer created an inquiry: ${inquiry.title}`,
      actorId: buyerId,
      metadata: {
        category: inquiry.category,
        status: inquiry.status,
      },
    });

    return inquiry;
  });
}

export async function listOpenInquiries(input: ListInquiriesInput) {
  const where = {
    status: ProductInquiryStatus.OPEN,
    ...(input.category ? { category: input.category } : {}),
  };

  const [items, total] = await prisma.$transaction([
    prisma.productInquiry.findMany({
      where,
      select: {
        id: true,
        title: true,
        description: true,
        category: true,
        status: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
      skip: (input.page - 1) * input.limit,
      take: input.limit,
    }),
    prisma.productInquiry.count({ where }),
  ]);

  return {
    items,
    pagination: {
      page: input.page,
      limit: input.limit,
      total,
      totalPages: Math.ceil(total / input.limit),
    },
  };
}

export async function closeInquiry(inquiryId: string, buyerId: string) {
  const inquiry = await prisma.productInquiry.findUnique({
    where: { id: inquiryId },
    select: { id: true, buyerId: true, status: true, title: true },
  });

  if (!inquiry) {
    throw new AppError("Inquiry not found.", 404, "INQUIRY_NOT_FOUND");
  }

  if (inquiry.buyerId !== buyerId) {
    throw new AppError(
      "You can only close your own inquiries.",
      403,
      "FORBIDDEN",
    );
  }

  if (inquiry.status !== ProductInquiryStatus.OPEN) {
    throw new AppError(
      "Only open inquiries can be closed.",
      409,
      "INQUIRY_NOT_OPEN",
    );
  }

  return prisma.$transaction(async (tx) => {
    const closedInquiry = await tx.productInquiry.update({
      where: { id: inquiryId },
      data: { status: ProductInquiryStatus.CLOSED },
      select: {
        id: true,
        status: true,
        updatedAt: true,
      },
    });

    await createAuditLog(tx, {
      action: "INQUIRY_CLOSED",
      entityType: "PRODUCT_INQUIRY",
      entityId: inquiry.id,
      description: `Buyer closed inquiry: ${inquiry.title}`,
      actorId: buyerId,
      metadata: {
        previousStatus: ProductInquiryStatus.OPEN,
        newStatus: ProductInquiryStatus.CLOSED,
      },
    });

    return closedInquiry;
  });
}

export async function getInquiryContact(
  inquiryId: string,
  requesterId: string,
) {
  const inquiry = await prisma.productInquiry.findUnique({
    where: { id: inquiryId },
    select: {
      id: true,
      title: true,
      buyerId: true,
      contactName: true,
      contactPhone: true,
      whatsappNumber: true,
    },
  });

  if (!inquiry) {
    throw new AppError(
      "Inquiry not found.",
      404,
      "INQUIRY_NOT_FOUND",
    );
  }

  // Buyers can access their own contact details.
  // Other users must have a verified unlock.
  if (inquiry.buyerId !== requesterId) {
    const unlock = await prisma.inquiryUnlock.findUnique({
      where: {
        inquiryId_sellerId: {
          inquiryId,
          sellerId: requesterId,
        },
      },
      select: {
        id: true,
      },
    });

    if (!unlock) {
      throw new AppError(
        "You must complete payment to unlock this buyer's contact details.",
        403,
        "INQUIRY_CONTACT_LOCKED",
      );
    }

    await prisma.$transaction(async (tx) => {
      await createAuditLog(tx, {
        action: "INQUIRY_CONTACT_ACCESSED",
        entityType: "PRODUCT_INQUIRY",
        entityId: inquiry.id,
        description: `Seller accessed contact details for inquiry: ${inquiry.title}`,
        actorId: requesterId,
        metadata: {
          inquiryId: inquiry.id,
          unlockId: unlock.id,
          accessType: "PAID_SELLER_ACCESS",
        },
      });
    });
  }

  return {
    inquiryId: inquiry.id,
    title: inquiry.title,
    contactName: inquiry.contactName,
    contactPhone: inquiry.contactPhone,
    whatsappNumber: inquiry.whatsappNumber,
  };
}

