
import {
  AdvertisementPaymentMethod,
  AdvertisementPaymentStatus,
  Prisma,
  ProductStatus,
} from "../../generated/prisma/client";
import { createAuditLog } from "../audit-logs/audit-logs.writer";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";
import { getNumericSetting } from "../settings/settings.service";
import {
  deleteProductImage,
  uploadProductImage,
} from "./marketplace.upload";

import type {
  CreateProductInput,
  ListProductsQuery,
  UpdateProductInput,
} from "./marketplace.validator";

import type { UploadApiResponse } from "cloudinary";

const ALLOWED_IMAGE_FORMATS = new Set([
  "jpg",
  "jpeg",
  "png",
  "webp",
]);

interface Pagination {
  page: number;
  limit: number;
  skip: number;
  take: number;
}

function getValidatedPagination(
  query: ListProductsQuery
): Pagination {
  // URL query parameters can arrive as strings.
  const page = Number(query.page ?? 1);
  const limit = Number(query.limit ?? 12);

  if (!Number.isInteger(page) || page < 1) {
    throw new AppError(
      "Page must be a positive integer.",
      400,
      "INVALID_PAGE"
    );
  }

  if (
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 50
  ) {
    throw new AppError(
      "Limit must be an integer between 1 and 50.",
      400,
      "INVALID_LIMIT"
    );
  }

  return {
    page,
    limit,
    skip: (page - 1) * limit,
    take: limit,
  };
}

function getPublicProductInclude() {
  return {
    images: {
      orderBy: { position: "asc" as const },
    },
    seller: {
      select: {
        id: true,
        name: true,
      },
    },
  };
}

async function removeCloudinaryImages(
  publicIds: string[]
) {
  await Promise.allSettled(
    publicIds.map((publicId) =>
      deleteProductImage(publicId)
    )
  );
}

async function uploadProductImages(
  files: Express.Multer.File[]
): Promise<UploadApiResponse[]> {
  const uploadedImages: UploadApiResponse[] = [];

  try {
    for (const file of files) {
      const image = await uploadProductImage(file.buffer);

      uploadedImages.push(image);

      if (
        !ALLOWED_IMAGE_FORMATS.has(
          image.format.toLowerCase()
        )
      ) {
        throw new AppError(
          "Only JPEG, PNG, and WebP images are allowed.",
          400
        );
      }
    }

    return uploadedImages;
  } catch (error) {
    await removeCloudinaryImages(
      uploadedImages.map((image) => image.public_id)
    );

    throw error;
  }
}

// =====================================================
// PUBLIC PRODUCTS
// =====================================================

export async function listPublicProducts(
  query: ListProductsQuery
) {
  const { page, limit, skip, take } =
    getValidatedPagination(query);

  const where: Prisma.ProductWhereInput = {
    status: ProductStatus.PUBLISHED,
    expiresAt: { gt: new Date() },
  };

  if (query.category) {
    where.category = query.category;
  }

  if (query.search) {
    where.OR = [
      {
        name: {
          contains: query.search,
          mode: "insensitive",
        },
      },
      {
        description: {
          contains: query.search,
          mode: "insensitive",
        },
      },
    ];
  }

  // These are independent read queries; a transaction is
  // not required to execute them.
  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: "desc" },
      include: getPublicProductInclude(),
    }),

    prisma.product.count({ where }),
  ]);

  return {
    products,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getPublicProductById(id: string) {
  const product = await prisma.product.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      status: true,
      publishedAt: true,
      expiresAt: true,
    },
  });

  console.log("[Marketplace product lookup]", {
    requestedId: id,
    found: Boolean(product),
    status: product?.status,
    expiresAt: product?.expiresAt,
  });

  if (
    !product ||
    product.status !== ProductStatus.PUBLISHED ||
    !product.expiresAt ||
    product.expiresAt <= new Date()
  ) {
    throw new AppError("Product not found.", 404);
  }

  return prisma.product.findUniqueOrThrow({
    where: { id },
    include: getPublicProductInclude(),
  });
}


export async function recordMarketplaceSellerContactClick(
  productId: string,
  actorId?: string | null
) {
  return prisma.$transaction(async (tx) => {
    const product = await tx.product.findFirst({
      where: {
        id: productId,
        status: ProductStatus.PUBLISHED,
        expiresAt: {
          gt: new Date(),
        },
      },
      select: {
        id: true,
        name: true,
        sellerId: true,
        whatsappNumber: true,
      },
    });

    if (!product) {
      throw new AppError("Product not found.", 404);
    }

    await createAuditLog(tx, {
      action: "MARKETPLACE_SELLER_CONTACT_CLICKED",
      entityType: "MARKETPLACE_PRODUCT",
      entityId: product.id,
      description: `Buyer clicked WhatsApp contact for "${product.name}".`,
      actorId: actorId ?? null,
      metadata: {
        productName: product.name,
        sellerId: product.sellerId,
        contactMethod: "WHATSAPP",
      },
    });

    return {
      productName: product.name,
      whatsappNumber: product.whatsappNumber,
    };
  });
}


// =====================================================
// CREATE PRODUCT
// =====================================================

export async function createProduct(
  sellerId: string,
  input: CreateProductInput,
  files: Express.Multer.File[]
) {
  const seller = await prisma.user.findUnique({
    where: { id: sellerId },
    select: {
      id: true,
      email: true,
    },
  });

  if (!seller) {
    throw new AppError("Seller not found.", 404);
  }

  if (!seller.email) {
    throw new AppError(
      "An email address is required before posting a product.",
      400
    );
  }

  if (files.length === 0) {
    throw new AppError(
      "At least one product image is required.",
      400
    );
  }

  if (files.length > 5) {
    throw new AppError(
      "A product can have at most five images.",
      400
    );
  }

  const advertisementFee = await getNumericSetting(
    "marketplace.advertisement_fee"
  );

  const listingDurationDays = await getNumericSetting(
    "marketplace.listing_duration_days"
  );

  const uploadedImages = await uploadProductImages(files);

  try {
    const product = await prisma.$transaction(async (tx) => {
      const createdProduct = await tx.product.create({
        data: {
          name: input.name,
          description: input.description,
          price: new Prisma.Decimal(input.price),
          category: input.category,
          whatsappNumber: input.whatsappNumber,
          status: ProductStatus.PENDING_PAYMENT,
          sellerId,

          images: {
            create: uploadedImages.map((image, index) => ({
              url: image.secure_url,
              publicId: image.public_id,
              format: image.format,
              width: image.width,
              height: image.height,
              bytes: image.bytes,
              position: index,
            })),
          },

          advertisementPayments: {
            create: {
              amount: new Prisma.Decimal(advertisementFee),
              currency: "KES",
              method: AdvertisementPaymentMethod.MPESA_STK,
              status: AdvertisementPaymentStatus.PENDING,
            },
          },
        },
        include: {
          images: {
            orderBy: { position: "asc" },
          },
          advertisementPayments: true,
        },
      });

      await createAuditLog(tx, {
        action: "MARKETPLACE_PRODUCT_CREATED",
        entityType: "PRODUCT",
        entityId: createdProduct.id,
        description: `Seller created product listing: ${createdProduct.name}`,
        actorId: sellerId,
        metadata: {
          productName: createdProduct.name,
          category: createdProduct.category,
          price: input.price,
          status: ProductStatus.PENDING_PAYMENT,
          advertisementFee,
          currency: "KES",
        },
      });

      return createdProduct;
    });

    return {
      product,
      advertisementFee: {
        amount: advertisementFee.toFixed(2),
        currency: "KES",
        durationDays: listingDurationDays,
        paymentStatus: "PENDING",
        message:
          "Product created. Complete the payment to publish your listing.",
      },
    };
  } catch (error) {
    await removeCloudinaryImages(
      uploadedImages.map((image) => image.public_id)
    );

    throw error;
  }
}

// =====================================================
// SELLER'S PRODUCTS
// =====================================================

export async function listMyProducts(
  sellerId: string,
  query: ListProductsQuery
) {
  const { page, limit, skip, take } =
    getValidatedPagination(query);

  const where: Prisma.ProductWhereInput = {
    sellerId,
  };

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: "desc" },
      include: {
        images: {
          orderBy: { position: "asc" },
        },
        advertisementPayments: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
    }),

    prisma.product.count({ where }),
  ]);

  return {
    products,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

// =====================================================
// UPDATE PRODUCT
// =====================================================

export async function updateProduct(
  productId: string,
  sellerId: string,
  input: UpdateProductInput,
  files: Express.Multer.File[]
) {
  const existingProduct = await prisma.product.findFirst({
    where: {
      id: productId,
      sellerId,
    },
    include: {
      images: true,
    },
  });

  if (!existingProduct) {
    throw new AppError("Product not found.", 404);
  }

  if (
    existingProduct.status === ProductStatus.SOLD ||
    existingProduct.status === ProductStatus.ARCHIVED
  ) {
    throw new AppError(
      "This product can no longer be edited.",
      400
    );
  }

  if (
    Object.keys(input).length === 0 &&
    files.length === 0
  ) {
    throw new AppError(
      "Provide product fields or images to update.",
      400
    );
  }

  if (files.length > 5) {
    throw new AppError(
      "A product can have at most five images.",
      400
    );
  }

  const uploadedImages =
    files.length > 0
      ? await uploadProductImages(files)
      : [];

  try {
    const data: Prisma.ProductUpdateInput = {};

    if (input.name !== undefined) {
      data.name = input.name;
    }

    if (input.description !== undefined) {
      data.description = input.description;
    }

    if (input.price !== undefined) {
      data.price = new Prisma.Decimal(input.price);
    }

    if (input.category !== undefined) {
      data.category = input.category;
    }

    if (input.whatsappNumber !== undefined) {
      data.whatsappNumber = input.whatsappNumber;
    }

    if (uploadedImages.length > 0) {
      data.images = {
        deleteMany: {},
        create: uploadedImages.map((image, index) => ({
          url: image.secure_url,
          publicId: image.public_id,
          format: image.format,
          width: image.width,
          height: image.height,
          bytes: image.bytes,
          position: index,
        })),
      };
    }

    const product = await prisma.$transaction(async (tx) => {
      const updatedProduct = await tx.product.update({
        where: { id: existingProduct.id },
        data,
        include: {
          images: {
            orderBy: { position: "asc" },
          },
        },
      });

      await createAuditLog(tx, {
        action: "MARKETPLACE_PRODUCT_UPDATED",
        entityType: "PRODUCT",
        entityId: updatedProduct.id,
        description: `Seller updated product listing: ${updatedProduct.name}`,
        actorId: sellerId,
        metadata: {
          productName: updatedProduct.name,
          changedFields: [
            ...Object.keys(input),
            ...(uploadedImages.length > 0 ? ["images"] : []),
          ],
          imagesReplaced: uploadedImages.length > 0,
        },
      });

      return updatedProduct;
    });

    if (uploadedImages.length > 0) {
      await removeCloudinaryImages(
        existingProduct.images.map((image) => image.publicId)
      );
    }

    return product;
  } catch (error) {
    await removeCloudinaryImages(
      uploadedImages.map((image) => image.public_id)
    );

    throw error;
  }
}

// =====================================================
// DELETE PRODUCT
// =====================================================

export async function deleteProduct(
  productId: string,
  sellerId: string
) {
  const product = await prisma.product.findFirst({
    where: {
      id: productId,
      sellerId,
    },
    include: {
      images: true,
    },
  });

  if (!product) {
    throw new AppError("Product not found.", 404);
  }

  await prisma.$transaction(async (tx) => {
    await tx.product.delete({
      where: { id: product.id },
    });

    await createAuditLog(tx, {
      action: "MARKETPLACE_PRODUCT_DELETED",
      entityType: "PRODUCT",
      entityId: product.id,
      description: `Seller deleted product listing: ${product.name}`,
      actorId: sellerId,
      metadata: {
        productName: product.name,
        category: product.category,
        price: product.price.toString(),
        previousStatus: product.status,
      },
    });
  });

  await removeCloudinaryImages(
    product.images.map((image) => image.publicId)
  );

  return {
    message: "Product deleted successfully.",
  };
}

