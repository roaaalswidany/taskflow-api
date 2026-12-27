import type { Request, RequestHandler } from "express";
import { createTaskSchema, listTasksSchema, taskIdSchema, updateTaskSchema } from "./task.validation.js";
import * as taskService from "./task.service.js";
import { sendSuccess } from "../../common/api-response.js";
import { AppError } from "../../common/app-error.js";
import { parse } from "../../common/http.js";

const notFound = () => new AppError(404, "TASK_NOT_FOUND", "Task not found");
const taskId = (req: Request) => parse(taskIdSchema, req.params.id);

export const create: RequestHandler = async (req, res) => {
  const task = await taskService.createTask(res.locals.userId, parse(createTaskSchema, req.body));
  sendSuccess(res, { task }, 201);
};

export const getAll: RequestHandler = async (req, res) => {
  sendSuccess(res, await taskService.getTasks(res.locals.userId, parse(listTasksSchema, req.query)));
};

export const getOne: RequestHandler = async (req, res) => {
  const task = await taskService.getTaskById(res.locals.userId, taskId(req));
  if (!task) throw notFound();
  sendSuccess(res, { task });
};

export const update: RequestHandler = async (req, res) => {
  const id = taskId(req);
  const task = await taskService.updateTask(res.locals.userId, id, parse(updateTaskSchema, req.body));
  if (!task) throw notFound();
  sendSuccess(res, { task });
};

export const remove: RequestHandler = async (req, res) => {
  if (!(await taskService.deleteTask(res.locals.userId, taskId(req)))) throw notFound();
  res.status(204).send();
};
