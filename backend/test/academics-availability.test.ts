import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import type { AuthenticatedUser } from "../src/modules/auth/auth.types";

if (!process.env.TEST_DATABASE_URL) {
  throw new Error("TEST_DATABASE_URL is required. Use a disposable PostgreSQL database; this suite creates and deletes its own records.");
}

process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
process.env.CLOUDINARY_CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME || "availability-test";
process.env.CLOUDINARY_API_KEY = process.env.CLOUDINARY_API_KEY || "availability-test-key";
process.env.CLOUDINARY_API_SECRET = process.env.CLOUDINARY_API_SECRET || "availability-test-secret";

let prisma: typeof import("../src/lib/prisma").prisma;
let AppError: typeof import("../src/utils/AppError").AppError;
let getClassAvailability: typeof import("../src/modules/academics/availability.service").getClassAvailability;
let updateClassAvailability: typeof import("../src/modules/academics/availability.service").updateClassAvailability;
let getClassTimetable: typeof import("../src/modules/timetable/timetable.service").getClassTimetable;
let getClassExamTimetable: typeof import("../src/modules/timetable/timetable.service").getClassExamTimetable;
let getMyExamCards: typeof import("../src/modules/exam-cards/exam-card.service").getMyExamCards;
let getClassExamCards: typeof import("../src/modules/exam-cards/exam-card.service").getClassExamCards;

const suffix = randomUUID().replace(/-/g, "").slice(0, 10);
const userIds: string[] = [];
const classListIds: string[] = [];
let facultyId = "";
let programmeIds: string[] = [];
let academicYearId = "";
let unitId = "";
let timetableEntryId = "";
let examEntryId = "";
let studentUserId = "";
const studentUserIds: string[] = [];
let representative: AuthenticatedUser;
let secondRepresentative: AuthenticatedUser;
let thirdRepresentative: AuthenticatedUser;
let student: AuthenticatedUser;
let secondStudent: AuthenticatedUser;
let thirdStudent: AuthenticatedUser;
let outsider: AuthenticatedUser;

function expectAppError(action: () => Promise<unknown>, statusCode: number, code: string) {
  return assert.rejects(action, (error: unknown) => {
    assert.ok(error instanceof AppError, "expected an AppError");
    assert.equal(error.statusCode, statusCode);
    assert.equal(error.code, code);
    return true;
  });
}

before(async () => {
  const [
    prismaModule,
    appErrorModule,
    availabilityModule,
    timetableModule,
    examCardModule,
  ] = await Promise.all([
    import("../src/lib/prisma"),
    import("../src/utils/AppError"),
    import("../src/modules/academics/availability.service"),
    import("../src/modules/timetable/timetable.service"),
    import("../src/modules/exam-cards/exam-card.service"),
  ]);

  prisma = prismaModule.prisma;
  AppError = appErrorModule.AppError;
  getClassAvailability = availabilityModule.getClassAvailability;
  updateClassAvailability = availabilityModule.updateClassAvailability;
  getClassTimetable = timetableModule.getClassTimetable;
  getClassExamTimetable = timetableModule.getClassExamTimetable;
  getMyExamCards = examCardModule.getMyExamCards;
  getClassExamCards = examCardModule.getClassExamCards;

  await prisma.$connect();

  const users = await Promise.all([
    prisma.user.create({ data: { name: "Availability Test Representative One", email: `availability-rep-one-${suffix}@example.test` } }),
    prisma.user.create({ data: { name: "Availability Test Representative Two", email: `availability-rep-two-${suffix}@example.test` } }),
    prisma.user.create({ data: { name: "Availability Test Representative Three", email: `availability-rep-three-${suffix}@example.test` } }),
    prisma.user.create({ data: { name: "Availability Test Student One", email: `availability-student-one-${suffix}@example.test` } }),
    prisma.user.create({ data: { name: "Availability Test Student Two", email: `availability-student-two-${suffix}@example.test` } }),
    prisma.user.create({ data: { name: "Availability Test Student Three", email: `availability-student-three-${suffix}@example.test` } }),
    prisma.user.create({ data: { name: "Availability Test Outsider", email: `availability-outsider-${suffix}@example.test` } }),
  ]);
  userIds.push(...users.map((user) => user.id));
  const [repRecord, secondRepRecord, thirdRepRecord, studentRecord, secondStudentRecord, thirdStudentRecord, outsiderRecord] = users;
  studentUserId = studentRecord.id;
  studentUserIds.push(studentRecord.id, secondStudentRecord.id, thirdStudentRecord.id);

  representative = { id: repRecord.id, platformRole: "USER", organizationRoles: ["CLASS_REP"] };
  secondRepresentative = { id: secondRepRecord.id, platformRole: "USER", organizationRoles: ["CLASS_REP"] };
  thirdRepresentative = { id: thirdRepRecord.id, platformRole: "USER", organizationRoles: ["CLASS_REP"] };
  student = { id: studentRecord.id, platformRole: "USER", organizationRoles: ["STUDENT"] };
  secondStudent = { id: secondStudentRecord.id, platformRole: "USER", organizationRoles: ["STUDENT"] };
  thirdStudent = { id: thirdStudentRecord.id, platformRole: "USER", organizationRoles: ["STUDENT"] };
  outsider = { id: outsiderRecord.id, platformRole: "USER", organizationRoles: [] };

  const faculty = await prisma.faculty.create({
    data: { name: `Availability Test Faculty ${suffix}`, code: `ATF${suffix.toUpperCase()}` },
  });
  facultyId = faculty.id;

  const programmes = await Promise.all([
    prisma.programme.create({
      data: { name: `Availability Test Programme One ${suffix}`, code: `ATP1${suffix.toUpperCase()}`, facultyId },
    }),
    prisma.programme.create({
      data: { name: `Availability Test Programme Two ${suffix}`, code: `ATP2${suffix.toUpperCase()}`, facultyId },
    }),
    prisma.programme.create({
      data: { name: `Availability Test Programme Three ${suffix}`, code: `ATP3${suffix.toUpperCase()}`, facultyId },
    }),
  ]);
  programmeIds = programmes.map((programme) => programme.id);

  const startYear = 3000 + Number.parseInt(suffix.slice(0, 4), 16);
  const academicYear = await prisma.academicYear.create({
    data: { name: `${startYear}/${startYear + 1}`, startYear, endYear: startYear + 1 },
  });
  academicYearId = academicYear.id;

  const classes = await Promise.all([
    prisma.classList.create({
      data: {
        programmeId: programmeIds[0],
        academicYearId,
        yearOfStudy: 1,
        semester: 1,
        representativeId: representative.id,
      },
    }),
    prisma.classList.create({
      data: {
        programmeId: programmeIds[1],
        academicYearId,
        yearOfStudy: 1,
        semester: 1,
        representativeId: secondRepresentative.id,
      },
    }),
    prisma.classList.create({
      data: {
        programmeId: programmeIds[2],
        academicYearId,
        yearOfStudy: 1,
        semester: 1,
        representativeId: thirdRepresentative.id,
      },
    }),
  ]);
  classListIds.push(...classes.map((classList) => classList.id));

  const [eligibleStudent, secondEligibleStudent, thirdEligibleStudent, representativeEligibleStudent] = await Promise.all([
    prisma.eligibleStudent.create({
      data: {
        registrationNumber: `AT1-${suffix.toUpperCase()}`,
        name: "Availability Test Student One",
        classListId: classListIds[0],
      },
    }),
    prisma.eligibleStudent.create({
      data: {
        registrationNumber: `AT2-${suffix.toUpperCase()}`,
        name: "Availability Test Student Two",
        classListId: classListIds[1],
      },
    }),
    prisma.eligibleStudent.create({
      data: {
        registrationNumber: `AT3-${suffix.toUpperCase()}`,
        name: "Availability Test Student Three",
        classListId: classListIds[2],
      },
    }),
    prisma.eligibleStudent.create({
      data: {
        registrationNumber: `AR-${suffix.toUpperCase()}`,
        name: "Availability Test Representative One",
        classListId: classListIds[0],
      },
    }),
  ]);
  await Promise.all([
    prisma.studentProfile.create({
      data: { userId: studentUserId, eligibleStudentId: eligibleStudent.id },
    }),
    prisma.studentProfile.create({
      data: { userId: secondStudent.id, eligibleStudentId: secondEligibleStudent.id },
    }),
    prisma.studentProfile.create({
      data: { userId: thirdStudent.id, eligibleStudentId: thirdEligibleStudent.id },
    }),
    prisma.studentProfile.create({
      data: { userId: representative.id, eligibleStudentId: representativeEligibleStudent.id },
    }),
  ]);

  const unit = await prisma.unit.create({
    data: { code: `AT-${suffix.toUpperCase()}`, name: "Availability Test Unit", classListId: classListIds[0] },
  });
  unitId = unit.id;

  const [timetableEntry, examEntry] = await Promise.all([
    prisma.timetableEntry.create({
      data: {
        classListId: classListIds[0],
        unitId,
        dayOfWeek: "MONDAY",
        startTime: "08:00",
        endTime: "10:00",
        venue: "Test Room",
      },
    }),
    prisma.examEntry.create({
      data: {
        classListId: classListIds[0],
        unitId,
        examType: "CAT",
        examDate: new Date("2099-10-01T00:00:00.000Z"),
        startTime: "09:00",
        endTime: "10:00",
        venue: "Test Room",
      },
    }),
  ]);
  timetableEntryId = timetableEntry.id;
  examEntryId = examEntry.id;
});

after(async () => {
  if (!prisma) return;
  if (studentUserIds.length || representative?.id) {
    await prisma.studentProfile.deleteMany({
      where: { userId: { in: [...studentUserIds, representative?.id ?? ""].filter(Boolean) } },
    });
  }
  if (examEntryId) await prisma.examEntry.deleteMany({ where: { id: examEntryId } });
  if (timetableEntryId) await prisma.timetableEntry.deleteMany({ where: { id: timetableEntryId } });
  if (unitId) await prisma.unit.deleteMany({ where: { id: unitId } });
  if (classListIds.length) {
    await prisma.classAcademicAvailability.deleteMany({ where: { classListId: { in: classListIds } } });
    await prisma.eligibleStudent.deleteMany({ where: { classListId: { in: classListIds } } });
    await prisma.classList.deleteMany({ where: { id: { in: classListIds } } });
  }
  if (programmeIds.length) {
    await prisma.programme.deleteMany({ where: { id: { in: programmeIds } } });
  }
  if (facultyId) await prisma.faculty.deleteMany({ where: { id: facultyId } });
  if (academicYearId) await prisma.academicYear.deleteMany({ where: { id: academicYearId } });
  if (userIds.length) await prisma.user.deleteMany({ where: { id: { in: userIds } } });
  await prisma.$disconnect();
});

test("class academic availability defaults to disabled and remains isolated per class", async () => {
  const [first, second, third] = await Promise.all([
    getClassAvailability(representative, classListIds[0]),
    getClassAvailability(secondRepresentative, classListIds[1]),
    getClassAvailability(thirdRepresentative, classListIds[2]),
  ]);

  assert.equal(first.classTimetableEnabled, false);
  assert.equal(first.catTimetableEnabled, false);
  assert.equal(first.examTimetableEnabled, false);
  assert.equal(first.examCardsEnabled, false);
  assert.equal(second.classTimetableEnabled, false);
  assert.equal(second.catTimetableEnabled, false);
  assert.equal(second.examTimetableEnabled, false);
  assert.equal(second.examCardsEnabled, false);
  assert.equal(third.classTimetableEnabled, false);
  assert.equal(third.catTimetableEnabled, false);
  assert.equal(third.examTimetableEnabled, false);
  assert.equal(third.examCardsEnabled, false);
});

test("only the assigned Class Rep or Super Admin can update class availability", async () => {
  await expectAppError(
    () => updateClassAvailability(outsider, classListIds[0], { classTimetableEnabled: true }),
    403,
    "CLASS_ACCESS_DENIED",
  );

  await expectAppError(
    () => updateClassAvailability(secondRepresentative, classListIds[0], { classTimetableEnabled: true }),
    403,
    "CLASS_ACCESS_DENIED",
  );

  await expectAppError(
    () => updateClassAvailability(thirdRepresentative, classListIds[0], { classTimetableEnabled: true }),
    403,
    "CLASS_ACCESS_DENIED",
  );

  const updated = await updateClassAvailability(representative, classListIds[0], {
    classTimetableEnabled: true,
    catTimetableEnabled: true,
  });
  assert.equal(updated.classTimetableEnabled, true);
  assert.equal(updated.catTimetableEnabled, true);
  assert.equal(updated.examTimetableEnabled, false);
  assert.equal(updated.examCardsEnabled, false);
});

test("students can read only their own class availability across three classes", async () => {
  const [first, second, third] = await Promise.all([
    getClassAvailability(student, classListIds[0]),
    getClassAvailability(secondStudent, classListIds[1]),
    getClassAvailability(thirdStudent, classListIds[2]),
  ]);
  assert.equal(first.classTimetableEnabled, true);
  assert.equal(second.classTimetableEnabled, false);
  assert.equal(third.classTimetableEnabled, false);

  await expectAppError(
    () => getClassAvailability(student, classListIds[1]),
    403,
    "CLASS_ACCESS_DENIED",
  );
  await expectAppError(
    () => getClassAvailability(thirdStudent, classListIds[0]),
    403,
    "CLASS_ACCESS_DENIED",
  );
});

test("students cannot view unpublished schedules while class managers can preview them", async () => {
  await updateClassAvailability(representative, classListIds[0], {
    classTimetableEnabled: false,
    catTimetableEnabled: false,
    examTimetableEnabled: false,
  });

  await expectAppError(
    () => getClassTimetable(student, classListIds[0]),
    404,
    "CLASS_TIMETABLE_UNAVAILABLE",
  );

  await expectAppError(
    () => getClassExamTimetable(student, classListIds[0]),
    404,
    "EXAM_TIMETABLE_UNAVAILABLE",
  );
  await expectAppError(
    () => getClassTimetable(secondStudent, classListIds[1]),
    404,
    "CLASS_TIMETABLE_UNAVAILABLE",
  );
  await expectAppError(
    () => getClassExamTimetable(thirdStudent, classListIds[2]),
    404,
    "EXAM_TIMETABLE_UNAVAILABLE",
  );

  // The main Class Rep must still be able to review unpublished entries
  // while preparing the timetable and examination schedule.
  assert.equal((await getClassTimetable(representative, classListIds[0])).length, 1);
  assert.equal((await getClassExamTimetable(representative, classListIds[0])).length, 1);

  await updateClassAvailability(representative, classListIds[0], {
    classTimetableEnabled: true,
    catTimetableEnabled: true,
    examTimetableEnabled: true,
  });

  assert.equal((await getClassTimetable(student, classListIds[0])).length, 1);
  assert.equal((await getClassExamTimetable(student, classListIds[0])).length, 1);
  await expectAppError(
    () => getClassTimetable(secondStudent, classListIds[1]),
    404,
    "CLASS_TIMETABLE_UNAVAILABLE",
  );
  await expectAppError(
    () => getClassExamTimetable(thirdStudent, classListIds[2]),
    404,
    "EXAM_TIMETABLE_UNAVAILABLE",
  );
});

test("exam-card listing and personal retrieval are denied while exam-card service is disabled", async () => {
  await expectAppError(
    () => getClassExamCards(representative, classListIds[0]),
    403,
    "EXAM_CARDS_UNAVAILABLE",
  );

  await expectAppError(
    () => getMyExamCards(studentUserId),
    403,
    "EXAM_CARDS_UNAVAILABLE",
  );
  await expectAppError(
    () => getMyExamCards(secondStudent.id),
    403,
    "EXAM_CARDS_UNAVAILABLE",
  );
  await expectAppError(
    () => getClassExamCards(secondRepresentative, classListIds[1]),
    403,
    "EXAM_CARDS_UNAVAILABLE",
  );

  await updateClassAvailability(representative, classListIds[0], { examCardsEnabled: true });

  const classCards = await getClassExamCards(representative, classListIds[0]);
  const personalCards = await getMyExamCards(studentUserId);
  assert.deepEqual(classCards, []);
  assert.deepEqual(personalCards, []);
  await expectAppError(
    () => getMyExamCards(secondStudent.id),
    403,
    "EXAM_CARDS_UNAVAILABLE",
  );
});
