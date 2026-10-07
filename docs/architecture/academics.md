Academics Architecture
1. Purpose
The Academics module is the academic management and learning-resource area of Engineering Hub.
It must support:
- Public discovery of departments and programmes.
- Student academic profiles.
- Student academic dashboards.
- Class and exam timetables.
- Academic notifications.
- Class representative and assistant workflows.
- Class-list management for attendance.
- Student exam-card submission.
- Exam-card tracking and downloads by class representatives.
- Current and historical academic units.
- Shared faculty resources.
- File upload, storage, viewing and downloading.
- Different exam types: CAT and Main Exam.
The frontend should preserve the useful structure of the previous Engineers at Chuka project while adopting the Engineering Hub visual system.
2. User flows
First-time user
Academics
   ↓
Departments
   ↓
Select Department / Programme
   ↓
Login / Create Account
   ↓
Create or complete Academic Profile
   ↓
Academic Dashboard
Departments and other public academic information should remain accessible without authentication.
Existing student
Academics
   ↓
Authenticated user with academic profile
   ↓
Academic Dashboard
The dashboard should use the student's academic profile to determine the relevant programme, academic year, year of study, semester, units, timetable and examinations.
3. Roles
The initial academic roles are:
- STUDENT
- CLASS_REP
- CLASS_REP_ASSISTANT
Student
A student can:
- View their academic dashboard.
- View their relevant timetable.
- View exam timetables.
- View academic notifications.
- Browse units and resources.
- Search historical units/resources.
- Upload their own exam card.
- View the status of their exam-card submission.
- Download/view available academic resources.
Class Representative
A class representative can perform the student functions plus class-management functions for the class they are assigned to:
- Upload class lists.
- Edit/update class-list records.
- Download class lists.
- View students in their class.
- View exam-card submissions for their class.
- Filter submitted and non-submitted exam cards.
- Download submitted exam cards.
- Update current units.
- Update class schedules.
- Update room/location.
- Update delivery mode.
- Manage resources for the current class/unit context, subject to backend permissions.
Class Representative Assistant
A class representative assistant has a similar operational area, but exact permissions should be explicitly controlled by the backend rather than assumed to be identical to a class representative.
4. Academic profile
A student's academic profile determines what academic information is relevant to them.
Conceptually:
Student
  ↓
Academic Profile
  ├── Department
  ├── Programme
  ├── Academic Year
  ├── Year of Study
  └── Semester
Example:
Programme: Bachelor of Science in Electrical and Electronic Engineering
Academic Year: 2026/2027
Year of Study: 2
Semester: 1
The profile should be used to automatically select the student's relevant timetable and academic information.
5. Unit vs Unit Offering
A unit and an offering of that unit must be treated as different concepts.
Unit
A unit represents the persistent identity of a course.
Example:
Code: EENG 271
Name: Electrical Instrumentation and Measurement
The unit can exist across multiple academic years.
Unit Offering
A unit offering represents that unit being taught in a particular academic context.
Example:
Unit: EENG 271
Academic Year: 2026/2027
Year of Study: 2
Semester: 1
Lecturer: Dr. Machoka
The same unit may have different offerings in different academic years.
This allows historical academic data to remain searchable without duplicating the unit itself.
6. Unit schedule
The current unit offering can have one or more schedule entries.
A schedule should contain at least:
Day
Start Time
End Time
Room / Location
Mode
Example:
Monday
5:00 AM - 7:00 AM
SRPL 102
Physical
The mode should support at least:
- PHYSICAL
- ONLINE
Additional modes can be added later if required.
The timetable should be generated from the unit offerings and their schedule records rather than maintaining a completely separate duplicate timetable dataset.
7. Student timetable
The student timetable is determined from:
Student
  ↓
Academic Profile
  ↓
Programme
  ↓
Academic Year
  ↓
Year of Study
  ↓
Semester
  ↓
Current Unit Offerings
  ↓
Schedules
The timetable UI should support:
- Day-by-day schedule.
- Time.
- Unit code.
- Unit name.
- Lecturer.
- Mode.
- Location.
- TODAY indicator.
- IN SESSION state.
- NEXT UP state.
The dashboard should also surface the student's current or next class without requiring the student to open the full timetable.
8. Exams
Examinations must be separate from normal class schedules.
An exam record should conceptually contain:
Unit
Academic Year
Semester
Year of Study
Exam Type
Date
Start Time
End Time
Room / Location
Mode
Exam type
The system must explicitly support:
CAT
MAIN_EXAM
Examples:
CAT 1
CAT 2
Main Examination
The backend may represent these as stable enum values:
CAT
MAIN_EXAM
while the frontend displays human-friendly labels.
If the university later introduces other assessment types, the enum can be extended without changing the overall exam architecture.
9. Exam timetable
Exam timetables should be generated from exam records relevant to the student's academic profile.
The student should be able to distinguish:
- CATs
- Main Exams
The UI should clearly show the exam type.
Example:
EENG 271
Electrical Instrumentation and Measurement

CAT
14 October 2026
9:00 AM - 10:00 AM
SRPL 102
or:
EENG 271
Electrical Instrumentation and Measurement

MAIN EXAM
20 November 2026
9:00 AM - 12:00 PM
Exam Hall 1
10. Class lists and attendance
The class-list upload feature is intended for class representatives and authorized assistants.
It is used for class/attendance management.
The existing class-list API foundation includes:
GET  /api/academics/class-lists
POST /api/academics/class-lists
GET  /api/academics/class-lists/:id
POST /api/academics/class-lists/:id/eligible-students
POST /api/academics/class-lists/:id/eligible-students/upload
The upload workflow should support CSV/XLSX as defined by the existing API contract.
The frontend must enforce the role-based experience, while the backend must enforce the actual authorization.
Students should not be able to upload or modify the class list.
11. Exam-card submission
Exam-card submission is a separate student-to-class-representative workflow.
Student
A student can:
Upload own exam card
       ↓
Submission recorded
       ↓
Status = SUBMITTED
A student should only be able to access their own exam-card submission.
Class representative
The class representative can view submissions for their assigned class.
The dashboard should provide:
All
Submitted
Not Submitted
Example:
Total students: 64
Submitted: 57
Not submitted: 7
The class representative should be able to:
- Search by registration number/name.
- Filter submitted students.
- Filter students who have not submitted.
- Download submitted exam cards.
- See submission date/time where useful.
A student must never be able to access another student's exam card.
12. File handling
Files should not be stored directly inside database records.
Use:
Database
   ↓
File metadata + storage key
   ↓
File storage
A resource/file record should conceptually contain:
id
unitId
category
title
description
fileName
fileType
fileSize
storageKey
uploadedBy
createdAt
updatedAt
Exam-card files should use the same general storage architecture but must have stricter access control.
The backend should generate controlled access/download URLs where appropriate.
13. Academic resources
Resources are shared across the faculty rather than being restricted to one student's year.
However, resources should be organized so students can easily discover material by:
- Academic year.
- Year of study.
- Semester.
- Programme/department where relevant.
- Unit.
- Resource category.
Conceptually:
Faculty
  ↓
Academic Year
  ↓
Year of Study
  ↓
Semester
  ↓
Unit
  ↓
Resources
Historical academic years must remain searchable.
14. Resource categories
Initial categories:
LECTURE_NOTES
PAST_PAPERS
CATS
REFERENCE_MATERIALS
LABORATORY_MATERIALS
SOLUTIONS
OTHER
The frontend should use human-friendly labels.
For example:
LECTURE_NOTES          → Lecture Notes
PAST_PAPERS            → Past Papers
CATS                   → CATs
REFERENCE_MATERIALS    → Reference Materials
LABORATORY_MATERIALS   → Laboratory Materials
SOLUTIONS              → Solutions
OTHER                  → Other Resources
15. Do not display empty resource categories
This is a deliberate product requirement.
If a unit has:
Lecture Notes: 7
Past Papers: 12
CATs: 0
Laboratory Materials: 4
Solutions: 0
References: 2
Other: 0
the UI should display only:
Lecture Notes
Past Papers
Laboratory Materials
Reference Materials
It should not show empty cards such as:
CATs
No resources available
The backend should return actual available resources, and the frontend should derive which categories have content.
Conceptually:
resources
   ↓
group by category
   ↓
category has resources?
   ├── YES → render
   └── NO  → do not render
This prevents empty states from dominating the resource interface.
16. Resource library
The resource library should provide unit discovery and historical search.
Example:
TECHNICAL LIBRARY

Study Resources
Electrical & Electronic Engineering

[ Search by unit code or unit name ]

Academic Year [2026/2027]
Year of Study [All]
Semester [All]
Search examples:
EENG 271
Electrical Instrumentation
A historical search should be able to find a unit that was offered in previous academic years.
The same persistent unit can therefore have:
EENG 271
├── 2026/2027 · Year 2 · Semester 1
├── 2025/2026 · Year 2 · Semester 1
├── 2024/2025 · Year 2 · Semester 1
└── Earlier offerings...
17. Unit resource page
Opening a unit should provide:
EENG 222
Electrical Building Services

Year 2 · Semester 1 · 2026/2027

Study Materials
Explore this unit
Then display only populated resource categories.
A category can show a resource count where useful.
Example:
CORE MATERIAL
Lecture Notes
7 resources

ASSESSMENT
Past Papers
12 resources

PRACTICAL
Laboratory Materials
4 resources
Opening a category displays the actual files.
18. Academic dashboard
The student dashboard should prioritize information that matters immediately.
Suggested structure:
Academic Dashboard

Student identity / academic profile

┌──────────────────────┐
│ NEXT CLASS           │
│ Unit                 │
│ Time                 │
│ Room                 │
│ Mode                 │
└──────────────────────┘

┌──────────────────────┐
│ UPCOMING EXAM        │
│ Unit                 │
│ Exam Type            │
│ Date / Time           │
│ Location             │
└──────────────────────┘

IMPORTANT NOTIFICATIONS

QUICK LINKS
- Class Timetable
- Exam Timetable
- Units
- Resources
- Exam Card
The dashboard should also provide an obvious path to the full timetable and full exam timetable.
19. Class representative dashboard
The class representative dashboard should expose management tools relevant to the assigned class.
Suggested areas:
My Class
│
├── Class Overview
├── Class List
├── Attendance
├── Exam Cards
│   ├── Submitted
│   └── Not Submitted
├── Current Units
├── Timetable
└── Resources
The class representative should only manage data for classes they are authorized to manage.
20. Notifications
Academic notifications should be separate from news.
Examples:
- Registration deadline.
- CAT timetable released.
- Main examination timetable released.
- Exam-card submission deadline.
- Unit/resource update.
- Class timetable change.
- Room change.
Notifications can eventually be targeted by:
Faculty
Department
Programme
Academic Year
Year of Study
Semester
Class
21. Access-control principle
The frontend can hide controls based on the user's role, but authorization must always be enforced by the backend.
Never rely on:
if (role === "CLASS_REP")
in the frontend as the actual security boundary.
The backend must verify:
authenticated user
+
role
+
class ownership/assignment
+
resource ownership where applicable
before allowing sensitive operations.
22. Core relationship model
The overall academic model is:
Department
   ↓
Programme
   ↓
Academic Profile
   ↓
Academic Year
   ↓
Year of Study
   ↓
Semester
   ↓
Unit
   ↓
Unit Offering
   ├── Schedule
   ├── Resources
   │     └── Files
   └── Exams
         └── Exam Type
              ├── CAT
              └── MAIN_EXAM
Student-specific workflows:
Student
   ├── Academic Profile
   └── Exam Card Submission
             ↓
       Class Representative
Class management:
Class Representative / Assistant
   ├── Class List
   ├── Attendance data
   ├── Exam Card submissions
   ├── Current Unit information
   ├── Schedule information
   └── Authorized Resources
23. Current backend foundation
The existing Academics API already provides:
GET  /api/academics/departments
POST /api/academics/departments

GET  /api/academics/programmes
POST /api/academics/programmes

GET  /api/academics/academic-years
POST /api/academics/academic-years

GET  /api/academics/class-lists
POST /api/academics/class-lists

GET  /api/academics/class-lists/:id

POST /api/academics/class-lists/:id/eligible-students

POST /api/academics/class-lists/:id/eligible-students/upload
Academics is currently public at the API level; authentication and role-based authorization will be added as the system develops.
24. Next API/domain work
Before implementing the complete Academics frontend, backend and frontend should agree on the data model and API contract for:
1. Academic profiles.
2. Units.
3. Unit offerings.
4. Unit schedules.
5. Exams and exam types.
6. Resources.
7. File storage.
8. Exam-card submissions.
9. Academic notifications.
10. Roles and permissions.
The frontend should be built against the agreed contract rather than assuming database structure.
25. Product principle
Engineering Hub should always prefer:
Real database data
       ↓
Meaningful UI
over:
UI category
       ↓
Empty placeholder
If there is no resource, the resource category should not appear.
If there is no upcoming exam, the dashboard should show a useful empty state rather than fake data.
If there is no event, the homepage should not manufacture an event.
The database remains the source of truth.