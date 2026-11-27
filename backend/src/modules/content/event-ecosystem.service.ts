import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";
import { sendStkPush, normalizeKenyanPhoneNumber, queryStkPush } from "../payments/daraja.gateway";

type Actor = { id: string; platformRole: string; organizationRoles: string[] };
const canManage = (u: Actor) =>
  ["ADMIN", "SUPER_ADMIN"].includes(u.platformRole) ||
  u.organizationRoles.includes("CLUB_LEADER") ||
  u.organizationRoles.includes("CLASS_REP");

function assertManager(u: Actor) {
  if (!canManage(u)) throw new AppError("You do not have permission to manage this event.", 403, "FORBIDDEN");
}
async function getEvent(eventId: string) {
  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event) throw new AppError("Event not found.", 404, "EVENT_NOT_FOUND");
  return event;
}
function positiveAmount(value: unknown, field = "amount") {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0 || Math.round(n * 100) !== n * 100)
    throw new AppError(`A valid positive ${field} is required.`, 400, "INVALID_AMOUNT");
  return n;
}
async function refreshAccountStatus(tx: any, accountId: string) {
  const account = await tx.eventFinancialAccount.findUnique({
    where: { id: accountId },
    include: { payments: { include: { refunds: { where: { status: "PROCESSED" }, select: { amount: true } } } } },
  });
  if (!account) return;
  const paid = account.payments
    .filter((p: any) => p.status === "CONFIRMED" || p.status === "REFUNDED")
    .reduce((sum: number, p: any) => sum + Number(p.amount) - p.refunds.reduce((r: number, refund: any) => r + Number(refund.amount), 0), 0);
  const refunded = account.payments.reduce((sum: number, p: any) => sum + p.refunds.reduce((r: number, refund: any) => r + Number(refund.amount), 0), 0);
  const target = Number(account.targetAmount);
  const status = paid >= target ? "PAID" : paid > 0 ? "PARTIALLY_PAID" : refunded > 0 ? "REFUNDED" : account.dueAt && account.dueAt < new Date() ? "OVERDUE" : "PENDING";
  await tx.eventFinancialAccount.update({ where: { id: accountId }, data: { status } });
}
function qrSignature(registrationId: string) {
  const secret = process.env.EVENT_QR_SECRET || process.env.JWT_SECRET;
  if (!secret) throw new AppError("Event QR signing is not configured.", 500, "EVENT_QR_NOT_CONFIGURED");
  return createHmac("sha256", secret).update(registrationId).digest("hex");
}
function verifyQr(registrationId: string, signature: string) {
  const expected = Buffer.from(qrSignature(registrationId), "hex");
  let supplied: Buffer;
  try { supplied = Buffer.from(signature, "hex"); } catch { return false; }
  return expected.length === supplied.length && timingSafeEqual(expected, supplied);
}

export async function configureEventFinance(eventId: string, input: any, actor: Actor) {
  assertManager(actor); await getEvent(eventId);
  const targetAmount = positiveAmount(input.targetAmount, "target amount");
  const mode = input.mode === "SAVINGS_GOAL" ? "SAVINGS_GOAL" : "REGISTRATION_FEE";
  const minimumDeposit = input.minimumDeposit == null || input.minimumDeposit === "" ? null : positiveAmount(input.minimumDeposit, "minimum deposit");
  if (minimumDeposit && minimumDeposit > targetAmount) throw new AppError("Minimum deposit cannot exceed the target amount.", 400);
  const dueAt = input.dueAt ? new Date(input.dueAt) : null;
  if (dueAt && Number.isNaN(dueAt.getTime())) throw new AppError("Invalid payment due date.", 400);
  const existing = await prisma.eventFinancialConfig.findUnique({ where: { eventId } });
  if (existing && (existing.mode !== mode || Number(existing.targetAmount) !== targetAmount)) {
    const paymentCount = await prisma.eventPayment.count({ where: { account: { eventId } } });
    if (paymentCount > 0) throw new AppError("Collection mode and target amount cannot be changed after participants have started paying.", 409, "EVENT_FINANCE_LOCKED");
  }
  const saved = await prisma.eventFinancialConfig.upsert({
    where: { eventId },
    create: { eventId, mode, targetAmount, currency: "KES", minimumDeposit, allowInstallments: input.allowInstallments !== false, dueAt, refundPolicy: input.refundPolicy || null, allowSavings: input.allowSavings === true },
    update: { mode, targetAmount, minimumDeposit, allowInstallments: input.allowInstallments !== false, dueAt, refundPolicy: input.refundPolicy || null, allowSavings: input.allowSavings === true },
  });
  await prisma.eventFinancialAccount.updateMany({
    where: { eventId },
    data: { targetAmount, minimumDeposit, allowInstallments: input.allowInstallments !== false, dueAt },
  });
  return saved;
}

export async function getMyEventFinance(eventId: string, actor: Actor) {
  await getEvent(eventId);
  const [config, accounts] = await Promise.all([
    prisma.eventFinancialConfig.findUnique({ where: { eventId } }),
    prisma.eventFinancialAccount.findMany({
      where: { eventId, userId: actor.id },
      include: { payments: { orderBy: { createdAt: "desc" } } },
      orderBy: { createdAt: "desc" },
    }),
  ]);
  return { config, accounts };
}

export async function getEventFinanceReport(eventId: string, actor: Actor) {
  assertManager(actor); await getEvent(eventId);
  const [config, accounts, payments, refunds] = await Promise.all([
    prisma.eventFinancialConfig.findUnique({ where: { eventId } }),
    prisma.eventFinancialAccount.findMany({ where: { eventId }, include: { user: { select: { id: true, name: true, email: true } }, payments: true } }),
    prisma.eventPayment.findMany({ where: { account: { eventId } }, include: { account: { include: { user: { select: { name: true, email: true } } } } }, orderBy: { createdAt: "desc" } }),
    prisma.eventPaymentRefund.findMany({ where: { payment: { account: { eventId } } }, orderBy: { createdAt: "desc" } }),
  ]);
  const confirmed = payments.filter((p: any) => p.status === "CONFIRMED").reduce((s: number, p: any) => s + Number(p.amount), 0);
  const pending = payments.filter((p: any) => p.status === "PENDING").reduce((s: number, p: any) => s + Number(p.amount), 0);
  return { config, accounts, payments, refunds, totals: { confirmed, pending, accounts: accounts.length } };
}

async function ensureAccount(eventId: string, userId: string, registrationId: string, config: any) {
  return prisma.eventFinancialAccount.upsert({
    where: { eventId_userId_mode: { eventId, userId, mode: config.mode } },
    create: { eventId, userId, registrationId, mode: config.mode, targetAmount: config.targetAmount, minimumDeposit: config.minimumDeposit, currency: config.currency, allowInstallments: config.allowInstallments, dueAt: config.dueAt },
    update: { registrationId },
  });
}

export async function startEventStkPayment(eventId: string, input: any, actor: Actor) {
  const event = await getEvent(eventId);
  if (event.publicationStatus !== "PUBLISHED" || event.cancelledAt) throw new AppError("Event is not accepting payments.", 409);
  const registration = await prisma.eventRegistration.findUnique({ where: { eventId_userId: { eventId, userId: actor.id } } });
  if (!registration || registration.status !== "REGISTERED") throw new AppError("Register for this event before making a payment.", 403);
  const config = await prisma.eventFinancialConfig.findUnique({ where: { eventId } });
  if (!config) throw new AppError("Event payments are not configured.", 409);
  const amount = positiveAmount(input.amount);
  if (!Number.isSafeInteger(amount)) throw new AppError("M-Pesa STK payments must be whole Kenyan shillings.", 400, "INVALID_STK_AMOUNT");
  const minimum = Number(config.minimumDeposit || 0);
  if (amount < minimum) throw new AppError(`The minimum payment is KES ${minimum}.`, 400);
  if (!config.allowInstallments && amount < Number(config.targetAmount)) throw new AppError("This event requires payment in full.", 400);
  const account = await ensureAccount(eventId, actor.id, registration.id, config);
  const paid = await prisma.eventPayment.aggregate({ where: { accountId: account.id, status: { in: ["CONFIRMED", "PENDING"] } }, _sum: { amount: true } });
  const outstanding = Math.max(0, Number(config.targetAmount) - Number(paid._sum.amount || 0));
  if (amount > outstanding) throw new AppError("Payment exceeds the outstanding balance.", 400);
  const pending = await prisma.eventPayment.create({ data: { accountId: account.id, amount, currency: config.currency, method: "MPESA_STK", status: "PENDING", phoneNumber: normalizeKenyanPhoneNumber(String(input.phoneNumber || "")) } });
  try {
    const stk = await sendStkPush({ phoneNumber: String(input.phoneNumber), amount: Math.ceil(amount), accountReference: `EVT${eventId.slice(-8)}`, transactionDescription: `Event payment ${event.title}` });
    const payment = await prisma.eventPayment.update({ where: { id: pending.id }, data: { checkoutRequestId: stk.checkoutRequestId, merchantRequestId: stk.merchantRequestId } });
    return { payment, message: stk.message };
  } catch (error) {
    await prisma.eventPayment.update({ where: { id: pending.id }, data: { status: "FAILED" } }).catch(() => undefined);
    throw error;
  }
}

export async function submitManualEventPayment(eventId: string, input: any, actor: Actor) {
  const event = await getEvent(eventId);
  if (event.publicationStatus !== "PUBLISHED" || event.cancelledAt) {
    throw new AppError("Event is not accepting payments.", 409);
  }
  const registration = await prisma.eventRegistration.findUnique({ where: { eventId_userId: { eventId, userId: actor.id } } });
  if (!registration || registration.status !== "REGISTERED") throw new AppError("Register for this event before submitting payment.", 403);
  const config = await prisma.eventFinancialConfig.findUnique({ where: { eventId } });
  if (!config) throw new AppError("Event payments are not configured.", 409);
  const amount = positiveAmount(input.amount);
  const method = ["MPESA_MANUAL", "BANK_TRANSFER", "CASH", "OTHER"].includes(input.method) ? input.method : null;
  if (!method) throw new AppError("Select a supported manual payment method.", 400);
  const account = await ensureAccount(eventId, actor.id, registration.id, config);
  const paid = await prisma.eventPayment.aggregate({ where: { accountId: account.id, status: { in: ["CONFIRMED", "PENDING"] } }, _sum: { amount: true } });
  const outstanding = Math.max(0, Number(config.targetAmount) - Number(paid._sum.amount || 0));
  if (amount > outstanding) throw new AppError("Payment exceeds the outstanding balance.", 400);
  if (config.minimumDeposit && amount < Number(config.minimumDeposit)) throw new AppError(`The minimum payment is KES ${config.minimumDeposit}.`, 400);
  if (!config.allowInstallments && amount < outstanding) throw new AppError("This event requires payment in full.", 400);
  return prisma.eventPayment.create({ data: { accountId: account.id, amount, currency: config.currency, method, status: "PENDING", transactionCode: input.transactionCode ? String(input.transactionCode).trim() : null } });
}
export async function reviewEventPayment(paymentId: string, input: any, actor: Actor) {
  assertManager(actor);
  const payment = await prisma.eventPayment.findUnique({ where: { id: paymentId }, include: { account: true } });
  if (!payment) throw new AppError("Payment not found.", 404);
  if (payment.method === "MPESA_STK") throw new AppError("STK payments are confirmed by the Daraja callback, not manual review.", 409);
  if (payment.status !== "PENDING") throw new AppError("Only pending payments can be reviewed.", 409);
  if (input.status !== "CONFIRMED" && input.status !== "FAILED") throw new AppError("Choose CONFIRMED or FAILED.", 400);
  return prisma.$transaction(async (tx: any) => {
    const updated = await tx.eventPayment.update({ where: { id: paymentId }, data: { status: input.status, verifiedAt: new Date(), verifiedById: actor.id, paidAt: input.status === "CONFIRMED" ? new Date() : null } });
    await refreshAccountStatus(tx, payment.accountId);
    return updated;
  });
}

export async function processEventDarajaCallback(payload: any) {
  const callback = payload?.Body?.stkCallback;
  const checkoutRequestId = callback?.CheckoutRequestID;
  if (!checkoutRequestId) throw new AppError("Invalid Daraja callback.", 400);
  const payment = await prisma.eventPayment.findUnique({ where: { checkoutRequestId }, include: { account: true } });
  if (!payment) return { accepted: false, message: "Unknown event payment checkout request." };
  if (payment.status !== "PENDING") return { accepted: true, message: "Event payment already processed." };
  if (Number(callback.ResultCode) !== 0) {
    await prisma.eventPayment.updateMany({ where: { id: payment.id, status: "PENDING" }, data: { status: "FAILED" } });
    return { accepted: true, message: "Event payment was not completed." };
  }
  const items = callback.CallbackMetadata?.Item || [];
  const value = (name: string) => items.find((item: any) => item.Name === name)?.Value;
  const receipt = value("MpesaReceiptNumber");
  const amount = Number(value("Amount"));
  const phone = value("PhoneNumber");
  if (!receipt || amount !== Number(payment.amount) || Number(phone) !== Number(payment.phoneNumber)) throw new AppError("Daraja callback details do not match the event payment.", 400, "EVENT_PAYMENT_MISMATCH");
  let queryResult: Awaited<ReturnType<typeof queryStkPush>>;
  try {
    queryResult = await queryStkPush(checkoutRequestId);
  } catch {
    throw new AppError("Unable to verify the event payment with Daraja. It remains pending.", 502, "EVENT_DARAJA_VERIFICATION_FAILED");
  }
  if (queryResult.ResponseCode !== "0" || Number(queryResult.ResultCode) !== 0) {
    throw new AppError("Daraja has not confirmed successful event payment.", 409, "EVENT_PAYMENT_NOT_VERIFIED");
  }
  return prisma.$transaction(async (tx: any) => {
    const updated = await tx.eventPayment.updateMany({ where: { id: payment.id, status: "PENDING" }, data: { status: "CONFIRMED", mpesaReceiptNumber: String(receipt), transactionCode: String(receipt), paidAt: new Date(), verifiedAt: new Date() } });
    if (updated.count) await refreshAccountStatus(tx, payment.accountId);
    return { accepted: true, message: "Event payment confirmed." };
  });
}

export async function requestEventRefund(paymentId: string, input: any, actor: Actor) {
  const payment = await prisma.eventPayment.findUnique({ where: { id: paymentId }, include: { account: true } });
  if (!payment || (payment.account.userId !== actor.id && !canManage(actor))) throw new AppError("Payment not found.", 404);
  if (payment.status !== "CONFIRMED") throw new AppError("Only confirmed payments can be refunded.", 409);
  const amount = positiveAmount(input.amount ?? payment.amount, "refund amount");
  if (!String(input.reason || "").trim()) throw new AppError("A refund reason is required.", 400);
  const prior = await prisma.eventPaymentRefund.aggregate({
    where: { paymentId, status: { in: ["PENDING", "APPROVED", "PROCESSED"] } },
    _sum: { amount: true },
  });
  if (amount + Number(prior._sum.amount || 0) > Number(payment.amount)) throw new AppError("Total requested refunds cannot exceed the payment amount.", 400);
  return prisma.eventPaymentRefund.create({ data: { paymentId, amount, reason: String(input.reason).trim(), requestedById: actor.id } });
}
export async function reviewEventRefund(refundId: string, input: any, actor: Actor) {
  assertManager(actor);
  const refund = await prisma.eventPaymentRefund.findUnique({ where: { id: refundId } });
  if (!refund) throw new AppError("Refund request not found.", 404);
  if (refund.status !== "PENDING") throw new AppError("Refund request has already been reviewed.", 409);
  if (!["APPROVED", "REJECTED"].includes(input.status)) throw new AppError("Choose APPROVED or REJECTED.", 400);
  return prisma.eventPaymentRefund.update({ where: { id: refundId }, data: { status: input.status, reviewedById: actor.id, reviewedAt: new Date(), reference: input.reference || null } });
}

export async function processEventRefund(refundId: string, input: any, actor: Actor) {
  assertManager(actor);
  const refund = await prisma.eventPaymentRefund.findUnique({ where: { id: refundId }, include: { payment: { include: { account: true } } } });
  if (!refund) throw new AppError("Refund request not found.", 404);
  if (refund.status !== "APPROVED") throw new AppError("Only approved refunds can be marked as processed.", 409);
  if (!String(input.reference || "").trim()) throw new AppError("A refund transaction reference is required.", 400);
  return prisma.$transaction(async (tx: any) => {
    const updated = await tx.eventPaymentRefund.update({
      where: { id: refundId },
      data: { status: "PROCESSED", reference: String(input.reference).trim(), processedAt: new Date() },
    });
    const allRefunds = await tx.eventPaymentRefund.aggregate({
      where: { paymentId: refund.paymentId, status: "PROCESSED" },
      _sum: { amount: true },
    });
    if (Number(allRefunds._sum.amount || 0) >= Number(refund.payment.amount)) {
      await tx.eventPayment.update({ where: { id: refund.paymentId }, data: { status: "REFUNDED" } });
    }
    await refreshAccountStatus(tx, refund.payment.accountId);
    return updated;
  });
}

export async function checkInEventRegistration(eventId: string, input: any, actor: Actor) {
  assertManager(actor); await getEvent(eventId);
  const registrationId = String(input.registrationId || "");
  if (!registrationId || !verifyQr(registrationId, String(input.signature || ""))) throw new AppError("Invalid event check-in QR code.", 400, "INVALID_QR_CODE");
  const registration = await prisma.eventRegistration.findFirst({ where: { id: registrationId, eventId, status: "REGISTERED" } });
  if (!registration) throw new AppError("Active registration not found.", 404);
  const existingAttendance = await prisma.eventAttendance.findUnique({
    where: { eventId_userId: { eventId, userId: registration.userId } },
  });
  if (existingAttendance) return { ...existingAttendance, alreadyCheckedIn: true };
  const attendance = await prisma.eventAttendance.upsert({
    where: { eventId_userId: { eventId, userId: registration.userId } },
    create: { eventId, registrationId, userId: registration.userId, method: "QR_CODE", checkedInById: actor.id },
    update: {},
  });
  await prisma.eventRegistration.update({ where: { id: registrationId }, data: { checkedInAt: attendance.checkedInAt } });
  return { ...attendance, alreadyCheckedIn: false };
}

export async function manualEventCheckIn(eventId: string, input: any, actor: Actor) {
  assertManager(actor); await getEvent(eventId);
  const registration = await prisma.eventRegistration.findFirst({ where: { eventId, id: input.registrationId, status: "REGISTERED" } });
  if (!registration) throw new AppError("Active registration not found.", 404);
  const attendance = await prisma.eventAttendance.upsert({
    where: { eventId_userId: { eventId, userId: registration.userId } },
    create: { eventId, registrationId: registration.id, userId: registration.userId, method: "MANUAL", checkedInById: actor.id, notes: input.notes || null },
    update: { notes: input.notes || undefined },
  });
  await prisma.eventRegistration.update({ where: { id: registration.id }, data: { checkedInAt: attendance.checkedInAt } });
  return attendance;
}

export async function getEventAttendance(eventId: string, actor: Actor) {
  assertManager(actor); await getEvent(eventId);
  return prisma.eventAttendance.findMany({ where: { eventId }, include: { user: { select: { id: true, name: true, email: true } }, registration: true }, orderBy: { checkedInAt: "desc" } });
}

export async function getMyEventPass(eventId: string, actor: Actor) {
  const event = await getEvent(eventId);
  const registration = await prisma.eventRegistration.findUnique({ where: { eventId_userId: { eventId, userId: actor.id } } });
  if (!registration || registration.status !== "REGISTERED") throw new AppError("No active registration found.", 404);
  return { event: { id: event.id, title: event.title, startsAt: event.startsAt, venue: event.venue }, registration, qr: { registrationId: registration.id, signature: qrSignature(registration.id) } };
}

export async function configureEventCertificates(eventId: string, input: any, actor: Actor) {
  assertManager(actor); await getEvent(eventId);
  const percent = Number(input.minimumAttendancePercent ?? 100);
  if (!Number.isInteger(percent) || percent < 0 || percent > 100) throw new AppError("Attendance percentage must be between 0 and 100.", 400);
  return prisma.eventCertificateConfig.upsert({
    where: { eventId },
    create: { eventId, enabled: input.enabled === true, requireAttendance: input.requireAttendance !== false, minimumAttendancePercent: percent, certificateTitle: input.certificateTitle || "Certificate of Participation", issuerName: input.issuerName || null, signerName: input.signerName || null, signatureUrl: input.signatureUrl || null, backgroundUrl: input.backgroundUrl || null },
    update: { enabled: input.enabled === true, requireAttendance: input.requireAttendance !== false, minimumAttendancePercent: percent, certificateTitle: input.certificateTitle || "Certificate of Participation", issuerName: input.issuerName || null, signerName: input.signerName || null, signatureUrl: input.signatureUrl || null, backgroundUrl: input.backgroundUrl || null },
  });
}

export async function issueEventCertificates(eventId: string, input: any, actor: Actor) {
  assertManager(actor); await getEvent(eventId);
  const config = await prisma.eventCertificateConfig.findUnique({ where: { eventId } });
  if (!config?.enabled) throw new AppError("Certificates are not enabled for this event.", 409);
  const registrations = await prisma.eventRegistration.findMany({
    where: { eventId, status: "REGISTERED", ...(Array.isArray(input.registrationIds) ? { id: { in: input.registrationIds } } : {}) },
    include: { attendance: true, user: { select: { id: true } } },
  });
  const issued: any[] = [];
  for (const reg of registrations) {
    if (config.requireAttendance && !reg.attendance) continue;
    const certificateNumber = `EH-${new Date().getFullYear()}-${randomBytes(5).toString("hex").toUpperCase()}`;
    const verificationCode = randomBytes(16).toString("hex");
    const certificate = await prisma.eventCertificate.upsert({
      where: { registrationId: reg.id },
      create: { eventId, registrationId: reg.id, userId: reg.userId, certificateNumber, verificationCode, issuedById: actor.id },
      update: {},
    });
    issued.push(certificate);
  }
  return { issued, skipped: registrations.length - issued.length };
}

export async function verifyEventCertificate(code: string) {
  const certificate = await prisma.eventCertificate.findUnique({ where: { verificationCode: code }, include: { event: { select: { title: true, startsAt: true, endsAt: true } }, user: { select: { name: true } } } });
  if (!certificate) throw new AppError("Certificate not found.", 404);
  return { valid: certificate.status === "ISSUED", certificateNumber: certificate.certificateNumber, status: certificate.status, issuedAt: certificate.issuedAt, participant: certificate.user.name, event: certificate.event, revokedAt: certificate.revokedAt, revocationReason: certificate.revocationReason };
}

export async function revokeEventCertificate(certificateId: string, input: any, actor: Actor) {
  assertManager(actor);
  return prisma.eventCertificate.update({ where: { id: certificateId }, data: { status: "REVOKED", revokedAt: new Date(), revocationReason: String(input.reason || "Revoked by event organizer").trim() } });
}

export async function createEventAlbum(eventId: string, input: any, actor: Actor) {
  assertManager(actor); await getEvent(eventId);
  if (!String(input.title || "").trim()) throw new AppError("Album title is required.", 400);
  return prisma.eventAlbum.create({ data: { eventId, title: String(input.title).trim(), description: input.description || null, coverImageUrl: input.coverImageUrl || null, isPublished: input.isPublished === true, createdById: actor.id } });
}
export async function listEventAlbums(eventId: string, actor?: Actor) {
  await getEvent(eventId);
  return prisma.eventAlbum.findMany({ where: { eventId, ...(actor && canManage(actor) ? {} : { isPublished: true }) }, include: { resources: { where: { isPublished: true }, orderBy: { sortOrder: "asc" } } }, orderBy: { createdAt: "desc" } });
}
export async function updateEventAlbum(albumId: string, input: any, actor: Actor) {
  assertManager(actor);
  const album = await prisma.eventAlbum.findUnique({ where: { id: albumId } });
  if (!album) throw new AppError("Album not found.", 404);
  return prisma.eventAlbum.update({ where: { id: albumId }, data: { ...(input.title !== undefined ? { title: String(input.title).trim() } : {}), ...(input.description !== undefined ? { description: input.description || null } : {}), ...(input.coverImageUrl !== undefined ? { coverImageUrl: input.coverImageUrl || null } : {}), ...(input.isPublished !== undefined ? { isPublished: input.isPublished === true } : {}) } });
}

export async function createEventReminder(eventId: string, input: any, actor: Actor) {
  await getEvent(eventId);
  const registration = await prisma.eventRegistration.findUnique({ where: { eventId_userId: { eventId, userId: actor.id } } });
  if (!registration || registration.status !== "REGISTERED") throw new AppError("Register for the event before setting a reminder.", 403);
  const remindAt = new Date(input.remindAt);
  if (Number.isNaN(remindAt.getTime()) || remindAt <= new Date()) throw new AppError("Reminder time must be in the future.", 400);
  return prisma.eventReminder.upsert({ where: { eventId_userId_remindAt: { eventId, userId: actor.id, remindAt } }, create: { eventId, userId: actor.id, remindAt }, update: {} });
}
export async function listEventRegistrations(eventId: string, actor: Actor) {
  assertManager(actor); await getEvent(eventId);
  return prisma.eventRegistration.findMany({ where: { eventId }, include: { user: { select: { id: true, name: true, email: true } }, attendance: true, financialAccount: { include: { payments: true } } }, orderBy: { createdAt: "asc" } });
}
