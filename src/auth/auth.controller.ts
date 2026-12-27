import type { Request, Response } from "express";
import { loginSchema, registerSchema } from "./auth.validation.js";
import { getCurrentUser, loginUser, registerUser } from "./auth.service.js";
import { sendSuccess } from "../common/api-response.js";
import { parse } from "../common/http.js";

export async function register(req: Request, res: Response) {
  const { email, password } = parse(registerSchema, req.body);
  sendSuccess(res, { user: await registerUser(email, password) }, 201);
}

export async function login(req: Request, res: Response) {
  const { email, password } = parse(loginSchema, req.body);
  sendSuccess(res, await loginUser(email, password));
}

export async function me(_req: Request, res: Response) {
  sendSuccess(res, { user: await getCurrentUser(res.locals.userId) });
}
