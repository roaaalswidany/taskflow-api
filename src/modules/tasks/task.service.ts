
import { prisma } from "../../config/db.js";

type CreateTaskData = {
  title: string;
  description?: string | undefined;
  dueDate?: Date | undefined;
};

type UpdateTaskData = {
  title?: string | undefined;
  description?: string | null | undefined;
  status?: "TODO" | "IN_PROGRESS" | "DONE" | undefined;
  dueDate?: Date | null | undefined;
};

export async function createTask(userId: string, data: CreateTaskData) {
  return prisma.task.create({
    data: {
      title: data.title,
      description: data.description ?? null,
      dueDate: data.dueDate ?? null,
      user: {
        connect: { id: userId },
      },
    },
  });
}

export async function getTasks(userId: string) {
  return prisma.task.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });
}

export async function getTaskById(userId: string, taskId: string) {
  return prisma.task.findFirst({
    where: { id: taskId, userId },
  });
}

export async function updateTask(
  userId: string,
  taskId: string,
  data: UpdateTaskData,
) {
  const existingTask = await prisma.task.findFirst({
    where: { id: taskId, userId },
  });

  if (!existingTask) return null;

  return prisma.task.update({
    where: { id: taskId },
    data: {
      ...(data.title !== undefined && { title: data.title }),
      ...(data.description !== undefined && {
        description: data.description,
      }),
      ...(data.status !== undefined && { status: data.status }),
      ...(data.dueDate !== undefined && { dueDate: data.dueDate }),
    },
  });
}

export async function deleteTask(userId: string, taskId: string) {
  const result = await prisma.task.deleteMany({
    where: { id: taskId, userId },
  });

  return result.count > 0;
}
