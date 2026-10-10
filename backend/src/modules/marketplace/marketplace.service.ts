
import {
  AdvertisementPaymentMethod,
  AdvertisementPaymentStatus,
  Prisma,
  ProductStatus,
} from "../../generated/prisma/client";

import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";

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

const ADVERTISEMENT_FEE = new Prisma.Decimal("50.00");
const LISTING_DURATION_DAYS = 7;

const ALLOWED_IMAGE_FORMATS = new Set([
  "jpg",
  "jpeg",
  "png",
  "webp",
]);

function getPagination(page: number, limit: number) {
  return {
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

async function removeCloudinaryImages(publicIds: string[]) {
  await Promise.allSettled(
    publicIds.map((publicId) => deleteProductImage(publicId))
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

      if (!ALLOWED_IMAGE_FORMATS.has(image.format.toLowerCase())) {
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
  const page = query.page ?? 1;
  const limit = query.limit ?? 12;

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

  const [products, total] = await prisma.$transaction([
    prisma.product.findMany({
      where,
      ...getPagination(page, limit),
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
  const product = await prisma.product.findFirst({
    where: {
      id,
      status: ProductStatus.PUBLISHED,
      expiresAt: { gt: new Date() },
    },
    include: getPublicProductInclude(),
  });

  if (!product) {
    throw new AppError("Product not found.", 404);
  }

  return product;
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

  const uploadedImages = await uploadProductImages(files);

  try {
    const product = await prisma.product.create({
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
            amount: ADVERTISEMENT_FEE,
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

    return {
      product,
      advertisementFee: {
        amount: "50.00",
        currency: "KES",
        durationDays: LISTING_DURATION_DAYS,
        paymentStatus: "PENDING",
        message:
          "Product created. Complete the advertisement payment before it can be published.",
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
  const page = query.page ?? 1;
  const limit = query.limit ?? 12;

  const where: Prisma.ProductWhereInput = {
    sellerId,
  };

  const [products, total] = await prisma.$transaction([
    prisma.product.findMany({
      where,
      ...getPagination(page, limit),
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

    const product = await prisma.product.update({
      where: { id: existingProduct.id },
      data,
      include: {
        images: {
          orderBy: { position: "asc" },
        },
      },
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

  await prisma.product.delete({
    where: { id: product.id },
  });

  await removeCloudinaryImages(
    product.images.map((image) => image.publicId)
  );

  return {
    message: "Product deleted successfully.",
  };
}
