
import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../src/app.js";

describe("Tasks API", () => {
  const userOne = {
    email: "tasks.user1@example.com",
    password: "TestPass123!",
  };

  const userTwo = {
    email: "tasks.user2@example.com",
    password: "TestPass123!",
  };

  async function registerAndLogin(user: typeof userOne) {
    await request(app)
      .post("/api/auth/register")
      .send(user);

    const response = await request(app)
      .post("/api/auth/login")
      .send(user);

    return response.body.data.token as string;
  }

  async function createTask(token: string, title = "Test Task") {
    const response = await request(app)
      .post("/api/tasks")
      .set("Authorization", `Bearer ${token}`)
      .send({ title });

    return response;
  }

  describe("Task CRUD", () => {
    it("should create a task", async () => {
      const token = await registerAndLogin(userOne);

      const response = await createTask(token, "First Task");

      expect(response.status).toBe(201);
      expect(response.body.data.task.title).toBe("First Task");
      expect(response.body.data.task.status).toBe("TODO");
    });

    it("should get all tasks belonging to the user", async () => {
      const token = await registerAndLogin(userOne);

      await createTask(token, "Task One");
      await createTask(token, "Task Two");

      const response = await request(app)
        .get("/api/tasks")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.data.tasks).toHaveLength(2);
    });

    it("should get a task by ID", async () => {
      const token = await registerAndLogin(userOne);
      const created = await createTask(token, "Task Details");
      const taskId = created.body.data.task.id;

      const response = await request(app)
        .get(`/api/tasks/${taskId}`)
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.data.task.id).toBe(taskId);
    });

    it("should update a task", async () => {
      const token = await registerAndLogin(userOne);
      const created = await createTask(token, "Old Title");
      const taskId = created.body.data.task.id;

      const response = await request(app)
        .patch(`/api/tasks/${taskId}`)
        .set("Authorization", `Bearer ${token}`)
        .send({
          title: "Updated Title",
          status: "IN_PROGRESS",
        });

      expect(response.status).toBe(200);
      expect(response.body.data.task.title).toBe("Updated Title");
      expect(response.body.data.task.status).toBe("IN_PROGRESS");
    });

    it("should clear task description", async () => {
      const token = await registerAndLogin(userOne);

      const created = await request(app)
        .post("/api/tasks")
        .set("Authorization", `Bearer ${token}`)
        .send({
          title: "Task With Description",
          description: "This description should be cleared",
        });

      const taskId = created.body.data.task.id;

      const response = await request(app)
        .patch(`/api/tasks/${taskId}`)
        .set("Authorization", `Bearer ${token}`)
        .send({ description: null });

      expect(response.status).toBe(200);
      expect(response.body.data.task.description).toBeNull();
    });

    it("should clear task due date", async () => {
      const token = await registerAndLogin(userOne);

      const created = await request(app)
        .post("/api/tasks")
        .set("Authorization", `Bearer ${token}`)
        .send({
          title: "Task With Due Date",
          dueDate: "2027-01-15T10:00:00.000Z",
        });

      const taskId = created.body.data.task.id;

      const response = await request(app)
        .patch(`/api/tasks/${taskId}`)
        .set("Authorization", `Bearer ${token}`)
        .send({ dueDate: null });

      expect(response.status).toBe(200);
      expect(response.body.data.task.dueDate).toBeNull();
    });

    it("should delete a task", async () => {
      const token = await registerAndLogin(userOne);
      const created = await createTask(token);
      const taskId = created.body.data.task.id;

      const response = await request(app)
        .delete(`/api/tasks/${taskId}`)
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(204);

      const getResponse = await request(app)
        .get(`/api/tasks/${taskId}`)
        .set("Authorization", `Bearer ${token}`);

      expect(getResponse.status).toBe(404);
    });
  });

  describe("Authentication and Validation", () => {
    it("should reject requests without a token", async () => {
      const response = await request(app)
        .get("/api/tasks");

      expect(response.status).toBe(401);
    });

    it("should reject invalid task creation data", async () => {
      const token = await registerAndLogin(userOne);

      const response = await request(app)
        .post("/api/tasks")
        .set("Authorization", `Bearer ${token}`)
        .send({ title: "" });

      expect(response.status).toBe(400);
    });

    it("should reject empty task updates", async () => {
      const token = await registerAndLogin(userOne);
      const created = await createTask(token);

      const response = await request(app)
        .patch(`/api/tasks/${created.body.data.task.id}`)
        .set("Authorization", `Bearer ${token}`)
        .send({});

      expect(response.status).toBe(400);
    });

    it("should reject malformed authorization header", async () => {
      const response = await request(app)
        .get("/api/tasks")
        .set("Authorization", "Basic invalid-token");

      expect(response.status).toBe(401);
      expect(response.body.error.message).toBe("Authentication required");
    });

    it("should reject invalid JWT", async () => {
      const response = await request(app)
        .get("/api/tasks")
        .set("Authorization", "Bearer invalid.jwt.token");

      expect(response.status).toBe(401);
      expect(response.body.error.message).toBe("Invalid or expired token");
    });

    it("should reject expired JWT", async () => {
      const jwt = await import("jsonwebtoken");
      const { env } = await import("../src/config/env.js");

      const expiredToken = jwt.default.sign(
        { sub: "00000000-0000-4000-8000-000000000001" },
        env.JWT_SECRET,
        { expiresIn: -1 },
      );

      const response = await request(app)
        .get("/api/tasks")
        .set("Authorization", `Bearer ${expiredToken}`);

      expect(response.status).toBe(401);
      expect(response.body.error.message).toBe("Invalid or expired token");
    });

    it("should reject JWT without a valid subject", async () => {
      const jwt = await import("jsonwebtoken");
      const { env } = await import("../src/config/env.js");

      const tokenWithoutSubject = jwt.default.sign(
        { role: "user" },
        env.JWT_SECRET,
      );

      const response = await request(app)
        .get("/api/tasks")
        .set("Authorization", `Bearer ${tokenWithoutSubject}`);

      expect(response.status).toBe(401);
      expect(response.body.error.message).toBe("Invalid token");
    });
  });

  describe("User Data Isolation", () => {
    it("should prevent users from accessing other users' tasks", async () => {
      const tokenOne = await registerAndLogin(userOne);
      const tokenTwo = await registerAndLogin(userTwo);

      const created = await createTask(tokenTwo, "Private Task");
      const taskId = created.body.data.task.id;

      const response = await request(app)
        .get(`/api/tasks/${taskId}`)
        .set("Authorization", `Bearer ${tokenOne}`);

      expect(response.status).toBe(404);
    });

    it("should prevent users from updating other users' tasks", async () => {
      const tokenOne = await registerAndLogin(userOne);
      const tokenTwo = await registerAndLogin(userTwo);

      const created = await createTask(tokenTwo, "Private Task");
      const taskId = created.body.data.task.id;

      const response = await request(app)
        .patch(`/api/tasks/${taskId}`)
        .set("Authorization", `Bearer ${tokenOne}`)
        .send({ title: "Unauthorized Update" });

      expect(response.status).toBe(404);
    });

    it("should prevent users from deleting other users' tasks", async () => {
      const tokenOne = await registerAndLogin(userOne);
      const tokenTwo = await registerAndLogin(userTwo);

      const created = await createTask(tokenTwo, "Private Task");
      const taskId = created.body.data.task.id;

      const response = await request(app)
        .delete(`/api/tasks/${taskId}`)
        .set("Authorization", `Bearer ${tokenOne}`);

      expect(response.status).toBe(404);

      const ownerResponse = await request(app)
        .get(`/api/tasks/${taskId}`)
        .set("Authorization", `Bearer ${tokenTwo}`);

      expect(ownerResponse.status).toBe(200);
      expect(ownerResponse.body.data.task.title).toBe("Private Task");
    });
  });
});
