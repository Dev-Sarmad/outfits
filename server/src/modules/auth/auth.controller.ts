import type { CookieOptions, Request, Response, NextFunction } from "express";
import {
  loginUserService,
  logoutService,
  refreshTokenService,
  registerUserService,
} from "./auth.service.ts";
import { ApiResponse } from "../../shared/responses/ApiResponse.ts";
import { ApiError } from "../../shared/errors/ApiError.ts";

const authCookieOptions: CookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
};
const register = async (
  request: Request,
  response: Response,
  next: NextFunction,
) => {
  try {
    const user = await registerUserService(request.body);
    return response
      .status(201)
      .json(new ApiResponse(201, "User created successfully", user));
  } catch (error) {
    next(error);
  }
};

const login = async (
  request: Request,
  response: Response,
  next: NextFunction,
) => {
  try {
    const { accessToken, refreshToken, safeUser } = await loginUserService(
      request.body,
    );
    return response
      .cookie("accessToken", accessToken, authCookieOptions)
      .cookie("refreshToken", refreshToken, authCookieOptions)
      .json(new ApiResponse(200, "User Logged In", { safeUser }));
  } catch (error) {
    next(error);
  }
};

const logout = async (
  request: Request,
  response: Response,
  next: NextFunction,
) => {
  try {
    const userId = request.user?._id.toString();
    if (!userId) {
      throw new ApiError(401, "Unauthorized", "You need to log in first.");
    }
    await logoutService(userId);
    response.clearCookie("accessToken", authCookieOptions);
    response.clearCookie("refreshToken", authCookieOptions);
    return response.json(
      new ApiResponse(200, "logout successfull", {
        message: "User successfully looggedout",
      }),
    );
  } catch (error) {
    next(error);
  }
};

const refreshAccessToken = async (
  request: Request,
  response: Response,
  next: NextFunction,
) => {
  try {
    const incomingRefreshToken =
      request.cookies?.refreshToken || request.body?.refreshToken;
    const { accessToken, refreshToken } =
      await refreshTokenService(incomingRefreshToken);
    return response
      .cookie("accessToken", accessToken, authCookieOptions)
      .cookie("refreshToken", refreshToken, authCookieOptions)
      .json(new ApiResponse(200, "Access token refreshed", null));
  } catch (error) {
    next(error);
  }
};

const authcheck = async (
  request: Request,
  response: Response,
  next: NextFunction,
) => {
  try {
    return response.json(new ApiResponse(200, "Authenticated", request.user));
  } catch (error) {
    next(error);
  }
};
export { register, login, logout, refreshAccessToken, authcheck };
