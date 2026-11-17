
import { prisma } from "../../lib/prisma";

interface DashboardOverviewRow {
  totalUsers: bigint;
  totalStudents: bigint;
  totalAdministrators: bigint;

  totalFaculties: bigint;
  totalProgrammes: bigint;
  totalClassLists: bigint;
  totalUnits: bigint;
  totalResources: bigint;
  publishedResources: bigint;

  totalProducts: bigint;
  publishedListings: bigint;
  pendingListings: bigint;
  awaitingPaymentListings: bigint;

  totalTransactions: bigint;
  successfulTransactions: bigint;
  pendingTransactions: bigint;
  failedTransactions: bigint;

  maintenanceMode: boolean;
}

function toNumber(value: bigint): number {
  return Number(value);
}

/**
 * Retrieve the aggregated overview for the Super Admin dashboard.
 *
 * Performance:
 * - Executes one SQL statement.
 * - Uses database-side COUNT aggregates.
 * - Does not retrieve complete database records.
 * - Returns only the fields needed by the dashboard.
 */
export async function getSuperAdminDashboardOverview() {
  const rows = await prisma.$queryRaw<DashboardOverviewRow[]>`
    SELECT

      -- USERS
      (SELECT COUNT(*) FROM "User")
        AS "totalUsers",

      (SELECT COUNT(*) FROM "StudentProfile")
        AS "totalStudents",

      (
        SELECT COUNT(*)
        FROM "User"
        WHERE "platformRole" IN (
          'ADMIN'::"PlatformRole",
          'SUPER_ADMIN'::"PlatformRole"
        )
      ) AS "totalAdministrators",

      -- ACADEMICS
      (SELECT COUNT(*) FROM "Faculty")
        AS "totalFaculties",

      (SELECT COUNT(*) FROM "Programme")
        AS "totalProgrammes",

      (SELECT COUNT(*) FROM "ClassList")
        AS "totalClassLists",

      (SELECT COUNT(*) FROM "Unit")
        AS "totalUnits",

      (SELECT COUNT(*) FROM "AcademicResource")
        AS "totalResources",

      (
        SELECT COUNT(*)
        FROM "AcademicResource"
        WHERE "published" = TRUE
      ) AS "publishedResources",

      -- MARKETPLACE
      (SELECT COUNT(*) FROM "Product")
        AS "totalProducts",

      (
        SELECT COUNT(*)
        FROM "Product"
        WHERE "status" = 'PUBLISHED'::"ProductStatus"
      ) AS "publishedListings",

      (
        SELECT COUNT(*)
        FROM "Product"
        WHERE "status" = 'PENDING_REVIEW'::"ProductStatus"
      ) AS "pendingListings",

      (
        SELECT COUNT(*)
        FROM "Product"
        WHERE "status" = 'PENDING_PAYMENT'::"ProductStatus"
      ) AS "awaitingPaymentListings",

      -- PAYMENTS
      (
        (SELECT COUNT(*) FROM "AdvertisementPayment") +
        (SELECT COUNT(*) FROM "InquiryPayment")
      ) AS "totalTransactions",

      (
        (SELECT COUNT(*) FROM "AdvertisementPayment"
          WHERE "status" = 'CONFIRMED'::"AdvertisementPaymentStatus") +
        (SELECT COUNT(*) FROM "InquiryPayment"
          WHERE "status" = 'CONFIRMED'::"InquiryPaymentStatus")
      ) AS "successfulTransactions",

      (
        (SELECT COUNT(*) FROM "AdvertisementPayment"
          WHERE "status" = 'PENDING'::"AdvertisementPaymentStatus") +
        (SELECT COUNT(*) FROM "InquiryPayment"
          WHERE "status" = 'PENDING'::"InquiryPaymentStatus")
      ) AS "pendingTransactions",

      (
        (SELECT COUNT(*) FROM "AdvertisementPayment"
          WHERE "status" = 'FAILED'::"AdvertisementPaymentStatus") +
        (SELECT COUNT(*) FROM "InquiryPayment"
          WHERE "status" = 'FAILED'::"InquiryPaymentStatus")
      ) AS "failedTransactions",

      -- SYSTEM
      COALESCE(
        (
          SELECT "value" = 'true'::jsonb
          FROM "SystemSetting"
          WHERE "key" = 'platform.maintenance_mode'
        ),
        FALSE
      ) AS "maintenanceMode"
  `;

  const result = rows[0];

  if (!result) {
    throw new Error(
      "Unable to retrieve Super Admin dashboard overview."
    );
  }

  return {
    overview: {
      totalUsers: toNumber(result.totalUsers),
      totalStudents: toNumber(result.totalStudents),
      totalAdministrators: toNumber(result.totalAdministrators),
    },

    academics: {
      totalFaculties: toNumber(result.totalFaculties),
      totalProgrammes: toNumber(result.totalProgrammes),
      totalClassLists: toNumber(result.totalClassLists),
      totalUnits: toNumber(result.totalUnits),
      totalResources: toNumber(result.totalResources),
      publishedResources: toNumber(result.publishedResources),
    },

    marketplace: {
      totalProducts: toNumber(result.totalProducts),
      publishedListings: toNumber(result.publishedListings),
      pendingListings: toNumber(result.pendingListings),
      awaitingPaymentListings: toNumber(
        result.awaitingPaymentListings
      ),
    },

    payments: {
      totalTransactions: toNumber(result.totalTransactions),
      successfulTransactions: toNumber(
        result.successfulTransactions
      ),
      pendingTransactions: toNumber(result.pendingTransactions),
      failedTransactions: toNumber(result.failedTransactions),
    },

    system: {
      maintenanceMode: result.maintenanceMode,
    },
  };
}
