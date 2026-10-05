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

### Error

{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Error message"
  }
}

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

Body:

{
  "registrationNumber": "EEE/001/2026",
  "name": "John Doe"
}

---

## Bulk Student Upload

### POST
/api/academics/class-lists/:id/eligible-students/upload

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
EEE/001/2026,John Doe
EEE/002/2026,Jane Doe

Success response:

{
  "success": true,
  "data": {
    "count": 2
  }
}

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
404 - Resource not found
409 - Duplicate/conflict
500 - Server error

---

# Authentication

Academics endpoints are currently public.

Authentication and authorization will be added later.

Some endpoints, especially class-list/student uploads, will eventually require appropriate authorization.

---

# Frontend

Store the API URL in an environment variable:

NEXT_PUBLIC_API_URL=https://evergreen-nimbly-skater.ngrok-free.dev/api

Do not hard-code the API URL in frontend components.