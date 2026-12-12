import jwt from "jsonwebtoken";
import {
  clearRefreshToken,
  findUserByEmail,
  findUserDocumentById,
  registerUser,
} from "./auth.repository.ts";
import { comparePassword, hashPassword } from "../../utils/hash.ts";
import type { LoginUserInput, RegisterUserInput } from "./auth.validation.ts";
import { ApiError } from "../../shared/errors/ApiError.ts";
import { generateAccessAndRefreshToken } from "../../utils/jwt.ts";
import { config } from "../../config/config.ts";
export const registerUserService = async (data: RegisterUserInput) => {
  const existingUser = await findUserByEmail(data.email);
  if (existingUser) {
    throw new ApiError(409, "User registration falied", 
      "A user with this email already exists",
    );
  }
  data.password = await hashPassword(data.password);

  const user = await registerUser(data);
  const { password, refreshToken, ...safeUser } = user.toObject();
  return safeUser;
};

export const loginUserService = async (data: LoginUserInput) => {
  const user = await findUserByEmail(data.email);
  if (!user) {
    throw new ApiError(404, "User not found", 
      "User with this email not found",
    );
  }
  const isPasswordValid = await comparePassword(data.password, user.password);
  if (!isPasswordValid) {
    throw new ApiError(401, "Invalid credentials", "Password is incorrect");
  }
  const { accessToken, refreshToken } =
    await generateAccessAndRefreshToken(user);

  const { password, refreshToken: _, ...safeUser } = user.toObject();

  return { accessToken, refreshToken, safeUser };
};

export const logoutService = async (userId: string) => {
  await clearRefreshToken(userId);
};

export const refreshTokenService = async (incomingRefreshToken?: string) => {
  if (!incomingRefreshToken) {
    throw new ApiError(401, "Unauthorized", "Refresh token is missing");
  }

  let decoded: { userId: string };
  try {
    decoded = jwt.verify(
      incomingRefreshToken,
      config.REFRESH_TOKEN_SECRET,
    ) as { userId: string };
  } catch {
    throw new ApiError(401, "Unauthorized", "Invalid or expired refresh token");
  }

  const user = await findUserDocumentById(decoded.userId);
  if (!user || user.refreshToken !== incomingRefreshToken) {
    throw new ApiError(401, "Unauthorized", "Refresh token is invalid or revoked");
  }

  const { accessToken, refreshToken } =
    await generateAccessAndRefreshToken(user);
  return { accessToken, refreshToken };
};