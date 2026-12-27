import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../src/app.js";

async function login() {
  const user = { email: "hard@example.com", password: "TestPass123!" };
  await request(app).post("/api/auth/register").send(user);
  const res = await request(app).post("/api/auth/login").send(user);
  return { Authorization: `Bearer ${res.body.data.token}` };
}

describe("Hardening and queries", () => {
  it("returns the current user without the hash", async () => {
    const res = await request(app).get("/api/auth/me").set(await login());
    expect(res.body.data.user.email).toBe("hard@example.com");
    expect(res.body.data.user).not.toHaveProperty("passwordHash");
  });

  it("searches, filters, sorts and paginates", async () => {
    const auth = await login();
    for (const title of ["Report B", "Report A", "Other"])
      await request(app).post("/api/tasks").set(auth).send({ title });
    const res = await request(app)
      .get("/api/tasks?search=report&status=TODO&sortBy=title&order=asc&limit=1&page=2").set(auth);
    expect(res.body.data.tasks[0].title).toBe("Report B");
    expect(res.body.data.pagination).toEqual({ page: 2, limit: 1, total: 2, totalPages: 2 });
  });

  it("rejects bad sort fields and bad ids", async () => {
    const auth = await login();
    expect((await request(app).get("/api/tasks?sortBy=userId").set(auth)).status).toBe(400);
    expect((await request(app).get("/api/tasks/abc").set(auth)).status).toBe(400);
  });

  it("handles malformed JSON and unknown routes", async () => {
    const bad = await request(app).post("/api/auth/login").set("Content-Type", "application/json").send("{");
    expect(bad.body.error.code).toBe("MALFORMED_JSON");
    expect((await request(app).get("/nope")).body.error.code).toBe("ROUTE_NOT_FOUND");
  });
});
