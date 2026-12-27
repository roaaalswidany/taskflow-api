
import request from "supertest";
import app from "../src/app.js";
import { describe, it, expect, vi } from "vitest";

describe("Authentication API", () => {
  const testUser = {
    email: "auth.test@example.com",
    password: "TestPass123!",
  };

  describe("POST /api/auth/register", () => {
    it("should register a new user", async () => {
      const response = await request(app)
        .post("/api/auth/register")
        .send(testUser);

      expect(response.status).toBe(201);
      expect(response.body.data.user).toHaveProperty("id");
      expect(response.body.data.user.email).toBe(testUser.email);
      expect(response.body.data.user).not.toHaveProperty("password");
      expect(response.body.data.user).not.toHaveProperty("passwordHash");
    });

    it("should reject duplicate email", async () => {
      await request(app)
        .post("/api/auth/register")
        .send(testUser);

      const response = await request(app)
        .post("/api/auth/register")
        .send(testUser);

      expect(response.status).toBe(409);
      expect(response.body.error.message).toBe("Email already exists");
    });

    it("should reject invalid registration data", async () => {
      const response = await request(app)
        .post("/api/auth/register")
        .send({
          email: "invalid-email",
          password: "123",
        });

      expect(response.status).toBe(400);
      expect(response.body.error.message).toBe("Invalid input");
    });

    it("should return 500 when registration service fails unexpectedly", async () => {
      const service = await import("../src/auth/auth.service.js");

      const spy = vi
        .spyOn(service, "registerUser")
        .mockRejectedValueOnce(new Error("Unexpected database error"));

      try {
        const response = await request(app)
          .post("/api/auth/register")
          .send({
            email: "unexpected@example.com",
            password: "TestPass123!",
          });

        expect(response.status).toBe(500);
        expect(response.body.error.message).toBe("An unexpected error occurred");
      } finally {
        spy.mockRestore();
      }
    });
  });

  describe("POST /api/auth/login", () => {
    it("should login with valid credentials", async () => {
      await request(app)
        .post("/api/auth/register")
        .send(testUser);

      const response = await request(app)
        .post("/api/auth/login")
        .send(testUser);

      expect(response.status).toBe(200);
      expect(response.body.data.user.email).toBe(testUser.email);
      expect(response.body).toHaveProperty("data.token");
      expect(typeof response.body.data.token).toBe("string");
    });

    it("should reject incorrect password", async () => {
      await request(app)
        .post("/api/auth/register")
        .send(testUser);

      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: testUser.email,
          password: "WrongPassword123!",
        });

      expect(response.status).toBe(401);
      expect(response.body.error.message).toBe("Invalid email or password");
    });

    it("should reject invalid login data", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: "invalid-email",
          password: "",
        });

      expect(response.status).toBe(400);
      expect(response.body.error.message).toBe("Invalid input");
    });

    it("should return 500 when login service fails unexpectedly", async () => {
      const service = await import("../src/auth/auth.service.js");

      const spy = vi
        .spyOn(service, "loginUser")
        .mockRejectedValueOnce(new Error("Unexpected database error"));

      try {
        const response = await request(app)
          .post("/api/auth/login")
          .send({
            email: "unexpected@example.com",
            password: "TestPass123!",
          });

        expect(response.status).toBe(500);
        expect(response.body.error.message).toBe("An unexpected error occurred");
      } finally {
        spy.mockRestore();
      }
    });
  });
});
