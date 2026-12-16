
import type { RequestHandler } from "express";
import {
  createTaskSchema,
  updateTaskSchema,
} from "./task.validation.js";
import * as taskService from "./task.service.js";

export const create: RequestHandler = async (req, res) => {
  const result = createTaskSchema.safeParse(req.body);
  if (!result.success) {
    res.status(400).json({ message: "Invalid input", errors: result.error.flatten() });
    return;
  }

  const task = await taskService.createTask(res.locals.userId, result.data);
  res.status(201).json({ task });
};

export const getAll: RequestHandler = async (_req, res) => {
  const tasks = await taskService.getTasks(res.locals.userId);
  res.json({ tasks });
};

export const getOne: RequestHandler = async (req, res) => {
  const task = await taskService.getTaskById(res.locals.userId, String(req.params.id));

  if (!task) {
    res.status(404).json({ message: "Task not found" });
    return;
  }

  res.json({ task });
};

export const update: RequestHandler = async (req, res) => {
  const result = updateTaskSchema.safeParse(req.body);
  if (!result.success) {
    res.status(400).json({ message: "Invalid input", errors: result.error.flatten() });
    return;
  }

  const task = await taskService.updateTask(
    res.locals.userId,
    String(req.params.id),
    result.data,
  );

  if (!task) {
    res.status(404).json({ message: "Task not found" });
    return;
  }

  res.json({ task });
};

export const remove: RequestHandler = async (req, res) => {
  const deleted = await taskService.deleteTask(
    res.locals.userId,
    String(req.params.id),
  );

  if (!deleted) {
    res.status(404).json({ message: "Task not found" });
    return;
  }

  res.status(204).send();
};
