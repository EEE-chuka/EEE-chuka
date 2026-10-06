import jwt from "jsonwebtoken";
import { AppError } from "../utils/AppError";


function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error("JWT_SECRET is not defined");
  }

  return secret;
}

export interface AuthTokenPayload {
  userId: string;
}

export function generateToken(userId: string): string {
  return jwt.sign(
    {
      userId,
    },
    getJwtSecret(),
    {
      expiresIn: "7d",
    }
  );
}

export function verifyToken(token: string): AuthTokenPayload {
  try {
    return jwt.verify(
      token,
      getJwtSecret()
    ) as AuthTokenPayload;
  } catch {
    throw new AppError(
      "Invalid or expired authentication token.",
      401,
      "INVALID_AUTH_TOKEN"
    );
  }
}