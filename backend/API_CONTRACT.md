# Engineering Hub API Contract

## Base URL

Local:

http://localhost:5001/api

Remote development:

https://evergreen-nimbly-skater.ngrok-free.dev/api

> The ngrok URL may change.

---

## Response Format

### Success

{
  "success": true,
  "data": {}
}

### Success with message

{
  "success": true,
  "message": "Operation successful.",
  "data": {}
}

### Error

{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Error message"
  }
}

---

# Authentication

Protected endpoints require:

Authorization: Bearer <token>

---

## Student Onboarding

### POST

/api/auth/student/onboard

Used by eligible students to create their student account.

Body:

{
  "name": "John Doe",
  "registrationNumber": "EB24/12345/25"
}

The registration number must belong to an eligible student.

---

## Student Login

### POST

/ api/auth/student/login

Body:

{
  "name": "John Doe",
  "registrationNumber": "EB24/12345/25"
}

Returns an authentication token.

---

## Normal Registration

### POST

/api/auth/register

Body:

{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password"
}

Used for normal platform users who are not onboarding through the student system.

---

## Normal Login

### POST

/api/auth/login

Body:

{
  "email": "john@example.com",
  "password": "password"
}

Returns an authentication token.

---

## Current User

### GET

/api/auth/me

Requires authentication.

Returns the currently authenticated user.

---

# Roles

There are two types of roles.

## Platform Roles

USER
ADMIN
SUPER_ADMIN

## Organization Roles

STUDENT
CLASS_REP
CLUB_LEADER
TREASURER

A user can have multiple organization roles.

SUPER_ADMIN has access to all protected areas.

---

# Academics API

## Departments

### GET

/api/academics/departments

Returns all departments.

### POST

/api/academics/departments

Body:

{
  "name": "Electrical and Electronic Engineering",
  "code": "EEE"
}

---

## Programmes

### GET

/api/academics/programmes

Returns all programmes with their department.

### POST

/api/academics/programmes

Body:

{
  "name": "Bachelor of Science in Electrical and Electronic Engineering",
  "code": "BSEEE",
  "departmentId": "department-id"
}

---

## Academic Years

### GET

/api/academics/academic-years

Returns all academic years.

### POST

/api/academics/academic-years

Body:

{
  "name": "2026/2027",
  "startYear": 2026,
  "endYear": 2027
}

---

## Class Lists

### GET

/api/academics/class-lists

Returns all class lists.

### POST

/api/academics/class-lists

Body:

{
  "programmeId": "programme-id",
  "academicYearId": "academic-year-id",
  "yearOfStudy": 2,
  "semester": 1
}

### GET

/api/academics/class-lists/:id

Returns one class list including eligible students.

---

## Eligible Students

### POST

/api/academics/class-lists/:id/eligible-students

Requires:

- Authentication
- CLASS_REP assigned to that class
- SUPER_ADMIN can bypass this restriction

Body:

{
  "registrationNumber": "EB24/12345/25",
  "name": "John Doe"
}

---

# Bulk Student Upload

### POST

/api/academics/class-lists/:id/eligible-students/upload

Requires:

- Authentication
- CLASS_REP assigned to that class

Content-Type:

multipart/form-data

Form field:

file

Accepted files:

.csv
.xlsx

Maximum size:

5 MB

Required columns:

registrationNumber
name

Example CSV:

registrationNumber,name
EB24/001/25,John Doe
EB24/002/25,Jane Doe

---













# User Roles API

## Assign Organization Role

### POST

/api/users/:userId/organization-roles

Requires ADMIN or SUPER_ADMIN.

Body:

{
  "role": "CLASS_REP"
}

Available roles:

STUDENT
CLASS_REP
CLUB_LEADER
TREASURER

---

## Remove Organization Role

### DELETE

/api/users/:userId/organization-roles/:role

Requires ADMIN or SUPER_ADMIN.

---

## Update Platform Role

### PATCH

/api/users/:userId/platform-role

Requires SUPER_ADMIN.

Body:

{
  "platformRole": "ADMIN"
}

Available roles:

USER
ADMIN
SUPER_ADMIN

---

# Exam Cards API

Exam cards are uploaded as PDF files.

Maximum file size:

5 MB

---

## Upload Exam Card

### POST

/api/exam-cards

Requires:

- Authentication
- STUDENT role

Content-Type:

multipart/form-data

Form field:

file

Accepted file:

.pdf

A student can only upload one exam card for their class.

---

## Get My Exam Cards

### GET

/api/exam-cards/my

Requires:

- Authentication
- STUDENT role

Returns the exam cards belonging to the logged-in student.

---

## Get One Exam Card

### GET

/api/exam-cards/:id

Requires:

- Authentication
- STUDENT role

Returns one exam card belonging to the logged-in student.

---

## Get Class Exam Cards

### GET

/api/exam-cards/class/:classListId

Requires:

- Authentication
- CLASS_REP assigned to that class
- SUPER_ADMIN

Returns exam cards submitted by students in that class.

---

## Download Exam Card

### GET

/api/exam-cards/:id/download

Requires authentication.

The user must be:

- The student who owns the exam card
- The representative of that class
- SUPER_ADMIN

Returns a temporary secure download URL.

---

## Exam Card Status

Exam cards currently have two statuses:

SUBMITTED
PROCESSED

---

# Health Check

### GET

/api/health

Response:

{
  "success": true,
  "message": "Engineering Hub API is healthy",
  "timestamp": "..."
}

---

# HTTP Status Codes

200 - Success

201 - Created

400 - Validation error

401 - Authentication required

403 - Forbidden

404 - Resource not found

409 - Duplicate/conflict

500 - Server error

---

# Frontend

Store the API URL in an environment variable.

Local:

NEXT_PUBLIC_API_URL=http://localhost:5001/api

Remote:

NEXT_PUBLIC_API_URL=https://evergreen-nimbly-skater.ngrok-free.dev/api

Do not hard-code the API URL in frontend components.

For protected requests, send:

Authorization: Bearer <token>

---

# Important

This document describes the current API.

New endpoints and major API changes should be added to this document when they are completed.