const request = require("supertest");
const app = require("../src/app");
const todoService = require("../src/services/todoService");

beforeEach(() => {
  todoService._reset();
});

describe("GET /health", () => {
  it("returns 200 with status ok", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
  });
});

describe("GET /metrics", () => {
  it("returns prometheus metrics", async () => {
    const res = await request(app).get("/metrics");
    expect(res.status).toBe(200);
    expect(res.text).toMatch(/http_requests_total/);
  });
});

describe("GET /api/todos", () => {
  it("returns empty array when no todos", async () => {
    const res = await request(app).get("/api/todos");
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it("returns all todos", async () => {
    todoService.create("Buy milk");
    todoService.create("Walk dog");
    const res = await request(app).get("/api/todos");
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
  });
});

describe("POST /api/todos", () => {
  it("creates a new todo", async () => {
    const res = await request(app)
      .post("/api/todos")
      .send({ title: "Write tests" });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ title: "Write tests", completed: false });
    expect(res.body.id).toBeDefined();
  });

  it("creates a todo with priority", async () => {
    const res = await request(app)
      .post("/api/todos")
      .send({ title: "High priority task", priority: "high" });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      title: "High priority task",
      priority: "high",
      completed: false,
    });
  });

  it("creates a todo with low priority", async () => {
    const res = await request(app)
      .post("/api/todos")
      .send({ title: "Low priority task", priority: "low" });
    expect(res.status).toBe(201);
    expect(res.body.priority).toBe("low");
  });

  it("creates a todo with medium priority", async () => {
    const res = await request(app)
      .post("/api/todos")
      .send({ title: "Medium priority task", priority: "medium" });
    expect(res.status).toBe(201);
    expect(res.body.priority).toBe("medium");
  });

  it("rejects invalid priority", async () => {
    const res = await request(app)
      .post("/api/todos")
      .send({ title: "Invalid priority", priority: "urgent" });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/INVALID_PRIORITY/);
  });

  it("creates todo without priority (backward compatible)", async () => {
    const res = await request(app)
      .post("/api/todos")
      .send({ title: "No priority specified" });
    expect(res.status).toBe(201);
    expect(res.body.priority).toBeNull();
  });

  it("rejects priority that is not a string", async () => {
    const res = await request(app)
      .post("/api/todos")
      .send({ title: "Bad type", priority: 123 });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/INVALID_PRIORITY/);
  });

  it("returns 400 when title is missing", async () => {
    const res = await request(app).post("/api/todos").send({});
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("VALIDATION_ERROR");
  });

  it("returns 400 when title is empty string", async () => {
    const res = await request(app).post("/api/todos").send({ title: "  " });
    expect(res.status).toBe(400);
  });

  it("returns 400 when title is not a string", async () => {
    const res = await request(app).post("/api/todos").send({ title: 123 });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("VALIDATION_ERROR");
  });
});

describe("PUT /api/todos/:id", () => {
  it("updates an existing todo", async () => {
    const todo = todoService.create("Draft PR");
    const res = await request(app)
      .put(`/api/todos/${todo.id}`)
      .send({ completed: true });
    expect(res.status).toBe(200);
    expect(res.body.completed).toBe(true);
  });

  it("updates todo priority", async () => {
    const todo = todoService.create("Task to prioritize", "low");
    const res = await request(app)
      .put(`/api/todos/${todo.id}`)
      .send({ priority: "high" });
    expect(res.status).toBe(200);
    expect(res.body.priority).toBe("high");
  });

  it("rejects invalid priority on update", async () => {
    const todo = todoService.create("Task", "low");
    const res = await request(app)
      .put(`/api/todos/${todo.id}`)
      .send({ priority: "invalid" });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/INVALID_PRIORITY/);
  });

  it("clears priority by setting to null", async () => {
    const todo = todoService.create("Task", "high");
    const res = await request(app)
      .put(`/api/todos/${todo.id}`)
      .send({ priority: null });
    expect(res.status).toBe(200);
    expect(res.body.priority).toBeNull();
  });

  it("returns 404 for unknown id", async () => {
    const res = await request(app)
      .put("/api/todos/nonexistent")
      .send({ completed: true });
    expect(res.status).toBe(404);
  });
});

describe("todoService.getById", () => {
  it("returns null for non-existent id", () => {
    expect(todoService.getById("missing")).toBeNull();
  });
});

describe("DELETE /api/todos/:id", () => {
  it("deletes an existing todo", async () => {
    const todo = todoService.create("Delete me");
    const res = await request(app).delete(`/api/todos/${todo.id}`);
    expect(res.status).toBe(204);
  });

  it("returns 404 for unknown id", async () => {
    const res = await request(app).delete("/api/todos/nonexistent");
    expect(res.status).toBe(404);
  });
});
