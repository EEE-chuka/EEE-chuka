# Engineering Hub API Contract

This document describes the API that the Engineering Hub frontend should use.

---

# Base URL

## Local development

http://localhost:5001/api

## Remote development

The remote URL is provided by ngrok and may change when the tunnel is restarted.

Current remote URL:

TBD

When ngrok is running, the frontend developer should use:

NEXT_PUBLIC_API_URL=https://evergreen-nimbly-skater.ngrok-free.dev/api

Do not hard-code the API URL inside frontend components.

---

# Authentication

Protected endpoints require:

Authorization: Bearer <token>

Example:

Authorization: Bearer eyJ...

---

# Response Format

## Success

{
  "success": true,
  "data": {}
}

## Success with message

{
  "success": true,
  "message": "Operation successful.",
  "data": {}
}

## Error

{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Error message"
  }
}

---

# Roles

## Platform roles

USER
ADMIN
SUPER_ADMIN

## Organization roles

STUDENT
CLASS_REP
CLUB_LEADER
TREASURER

SUPER_ADMIN can access all protected areas.

---

# Authentication API

## Student Onboarding

POST /auth/student/onboard

Creates a student account using an eligible student's registration number.

Body:

{
  "name": "John Doe",
  "registrationNumber": "EB24/12345/25"
}

---

## Student Login

POST /auth/student/login

Body:

{
  "name": "John Doe",
  "registrationNumber": "EB24/12345/25"
}

Returns an authentication token.

---

## Normal Registration

POST /auth/register

Body:

{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password"
}

---

## Normal Login

POST /auth/login

Body:

{
  "email": "john@example.com",
  "password": "password"
}

Returns an authentication token.

---

## Current User

GET /auth/me

Requires authentication.

Returns the currently authenticated user.

---

# Academics API

## Departments

GET /academics/departments

Returns all departments.

---

POST /academics/departments

Requires ADMIN.

Body:

{
  "name": "Electrical and Electronic Engineering",
  "code": "EEE"
}

---

## Programmes

GET /academics/programmes

Returns all programmes.

---

POST /academics/programmes

Requires ADMIN.

Body:

{
  "name": "Bachelor of Science in Electrical and Electronic Engineering",
  "code": "BSEEE",
  "departmentId": "department-id"
}

---

## Academic Years

GET /academics/academic-years

Returns all academic years.

---

POST /academics/academic-years

Requires ADMIN.

Body:

{
  "name": "2026/2027",
  "startYear": 2026,
  "endYear": 2027
}

---

## Class Lists

GET /academics/class-lists

Returns all class lists.

---

POST /academics/class-lists

Requires ADMIN.

Body:

{
  "programmeId": "programme-id",
  "academicYearId": "academic-year-id",
  "yearOfStudy": 2,
  "semester": 1
}

---

GET /academics/class-lists/:id

Returns one class list and its eligible students.

---

## Eligible Students

POST /academics/class-lists/:id/eligible-students

Requires:

- Authentication
- CLASS_REP assigned to the class
- SUPER_ADMIN can bypass

Body:

{
  "registrationNumber": "EB24/12345/25",
  "name": "John Doe"
}

---

# Bulk Student Upload

POST /academics/class-lists/:id/eligible-students/upload

Requires:

- Authentication
- CLASS_REP assigned to the class

Content-Type:

multipart/form-data

Field:

file

Accepted:

- .csv
- .xlsx

Maximum size:

5 MB

Required columns:

registrationNumber
name

---

# User Roles API

## Assign Organization Role

POST /users/:userId/organization-roles

Requires ADMIN or SUPER_ADMIN.

Body:

{
  "role": "CLASS_REP"
}

Available roles:

- STUDENT
- CLASS_REP
- CLUB_LEADER
- TREASURER

---

## Remove Organization Role

DELETE /users/:userId/organization-roles/:role

Requires ADMIN or SUPER_ADMIN.

---

## Update Platform Role

PATCH /users/:userId/platform-role

Requires SUPER_ADMIN.

Body:

{
  "platformRole": "ADMIN"
}

Available roles:

- USER
- ADMIN
- SUPER_ADMIN

---

# Academic Resources API

Academic resources include:

- Notes
- Past papers
- CATs
- Assignments
- Other academic materials

There are two types of uploads:

DIGITAL
- PDF uploaded directly
- The PDF is the student-facing digital resource

IMAGE
- Photo/scanned document
- OCR converts it into digital text
- Admin reviews the extracted text
- Students never receive the original image

---

# Resource Types

NOTES
PAST_PAPER
CAT
ASSIGNMENT
OTHER

---

# Upload Resource

POST /resources

Requires:

- Authentication
- ADMIN

Content-Type:

multipart/form-data

Field:

file

Other fields:

title
description
resourceType
sourceType
unitId
academicYearId
semester

Example:

title = "Transformer Notes"

description = "Introduction to transformers"

resourceType = "NOTES"

sourceType = "DIGITAL"

unitId = "unit-id"

academicYearId = "academic-year-id"

semester = 1

Accepted files:

PDF
JPEG
PNG
WebP

Maximum size:

10 MB

---

# Admin - Get All Resources

GET /resources

Requires ADMIN.

Returns all resources, including unpublished resources.

Used by the admin dashboard.

---

# Student - Get Published Resources

GET /resources/published

Requires authentication.

Returns only resources that have been published.

For IMAGE resources, the response contains the cleaned digital text.

The original uploaded image is not returned.

---

# Student - Get Published Resource

GET /resources/published/:id

Requires authentication.

Returns one published resource.

The frontend should display the digital version only.

---

# Admin - Get Resource

GET /resources/:id

Requires ADMIN.

Returns the complete resource information for administration and review.

---

# Process Image With OCR

POST /resources/:id/ocr

Requires ADMIN.

Used only for IMAGE resources.

The backend:

1. Reads the uploaded image.
2. Runs OCR.
3. Saves the extracted text.
4. Keeps the resource unpublished.

The admin must review the OCR result before publishing.

---

# Edit OCR Text

PATCH /resources/:id/text

Requires ADMIN.

Body:

{
  "extractedText": "Corrected digital text..."
}

This allows the administrator to correct OCR mistakes.

After editing, the resource remains unpublished.

---

# Publish Resource

PATCH /resources/:id/publish

Requires ADMIN.

Publishes the resource so students can see it.

IMAGE resources cannot be published until digital text has been processed.

---

# Unpublish Resource

PATCH /resources/:id/unpublish

Requires ADMIN.

Removes the resource from the student-facing resource list.

The resource itself is not deleted.

---

# Delete Original Source

DELETE /resources/:id/original

Requires ADMIN.

For IMAGE resources:

- Deletes the original uploaded image.
- Keeps the extracted digital text.
- The student-facing resource remains available.

For DIGITAL resources:

- This operation is not allowed.
- The uploaded PDF is itself the digital version.

---

# Delete Resource

DELETE /resources/:id

Requires ADMIN.

Deletes the entire academic resource.

This removes:

- Database record
- Original uploaded file, if it still exists

---

# Resource Workflow

## Digital PDF

Admin
  ↓
Upload PDF
  ↓
Resource created
  ↓
Admin publishes
  ↓
Student sees PDF

---

## Image / Scan

Admin
  ↓
Upload image
  ↓
Resource created
  ↓
Run OCR
  ↓
Extracted text created
  ↓
Admin reviews/corrects text
  ↓
Publish
  ↓
Student sees digital text

The original image is never returned by the student API.

---

# Exam Cards API

Exam cards are PDF files uploaded by students.

Maximum size:

5 MB

---

## Upload Exam Card

POST /exam-cards

Requires:

- Authentication
- STUDENT

Content-Type:

multipart/form-data

Field:

file

Accepted file:

.pdf

A student can upload one exam card for their class.

---

## Get My Exam Cards

GET /exam-cards/my

Requires:

- Authentication
- STUDENT

Returns the logged-in student's exam cards.

---

## Get One Exam Card

GET /exam-cards/:id

Requires:

- Authentication
- STUDENT

Returns one exam card belonging to the logged-in student.

---

## Get Class Exam Cards

GET /exam-cards/class/:classListId

Requires:

- Authentication
- CLASS_REP assigned to the class
- SUPER_ADMIN

Returns exam cards submitted by students in that class.

---

## Download Exam Card

GET /exam-cards/:id/download

Requires authentication.

The user must be:

- The student who owns the exam card
- The CLASS_REP for that class
- SUPER_ADMIN

Returns a temporary secure download URL.

---

# Exam Card Status

SUBMITTED
PROCESSED

---

# Health Check

GET /health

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

422 - Processing error

500 - Server error

---

# Frontend Configuration

The frontend must store the API URL in an environment variable.

Local:

NEXT_PUBLIC_API_URL=http://localhost:5001/api

Remote:

NEXT_PUBLIC_API_URL=https://evergreen-nimbly-skater.ngrok-free.dev/api

Do not hard-code the API URL in frontend components.

Protected requests must include:

Authorization: Bearer <token>

---

# Important

This document is the source of truth for the frontend API.

When a completed backend feature introduces a new endpoint or changes an existing endpoint, update this document.