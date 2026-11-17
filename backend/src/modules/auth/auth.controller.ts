import { Request, Response } from "express";
import { onboardStudent, getCurrentUser, loginStudent,
    registerUser, loginUser
 } from "./auth.service";
import { updateUserEmail } from "./auth.service";


export async function onboardStudentController(
  req: Request,
  res: Response
) {
  const result = await onboardStudent(req.body);

  res.status(201).json({
    success: true,
    message: "Student account created successfully.",
    data: result,
  });
}

import type { AuthenticatedRequest } from "./auth.types";

export async function getCurrentUserController(
  req: AuthenticatedRequest,
  res: Response
) {
  const user = await getCurrentUser(req.user!.id);

  res.status(200).json({
    success: true,
    data: user,
  });
}
export async function loginStudentController(
  req: Request,
  res: Response
) {
  const result = await loginStudent(req.body);

  res.status(200).json({
    success: true,
    message: "Student logged in successfully.",
    data: result,
  });
}
export async function registerUserController(
  req: Request,
  res: Response
) {
  const result = await registerUser(req.body);

  res.status(201).json({
    success: true,
    message: "Account created successfully.",
    data: result,
  });
}
export async function loginUserController(
  req: Request,
  res: Response
) {
  const result = await loginUser(req.body);

  res.status(200).json({
    success: true,
    message: "Logged in successfully.",
    data: result,
  });
}

export async function updateUserEmailController(
  req: AuthenticatedRequest,
  res: Response
) {
  const user = await updateUserEmail(
    req.user!.id,
    req.body.email
  );

  res.status(200).json({
    success: true,
    message: "Email address saved successfully.",
    data: user,
  });
}