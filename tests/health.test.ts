
import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../src/app.js";

describe("Health Check API", () => {
  it("should return healthy status when database is connected", async () => {
    const response = await request(app).get("/health");

    expect(response.status).toBe(200);
    expect(response.body.data.status).toBe("OK");
    expect(response.body.data.database).toBe("connected");
    expect(response.body.success).toBe(true);
    expect(response.body.data.timestamp).toBeDefined();

    expect(
      new Date(response.body.data.timestamp).toISOString(),
    ).toBe(response.body.data.timestamp);
  });
});
