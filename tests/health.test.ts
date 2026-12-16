
import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../src/app.js";

describe("Health Check API", () => {
  it("should return healthy status when database is connected", async () => {
    const response = await request(app).get("/health");

    expect(response.status).toBe(200);
    expect(response.body.status).toBe("OK");
    expect(response.body.database).toBe("connected");
    expect(response.body.message).toBe("TaskFlow API is running");
    expect(response.body.timestamp).toBeDefined();

    expect(
      new Date(response.body.timestamp).toISOString(),
    ).toBe(response.body.timestamp);
  });
});
