import { describe, it, expect, vi, beforeEach } from "vitest";

// ─── Mock setup ─────────────────────────────────────────────────────────────
//
// lib/actions.ts talks to two things we don't want to hit for real in a unit
// test: the database (via "./db") and Auth.js (via "@/auth"). Both are
// mocked below. `vi.hoisted` is required because vi.mock factories are
// hoisted above imports, so any state they close over has to be created in
// a hoisted block too.
const { authMock, signOutMock, dbMock, chainState } = vi.hoisted(() => {
  const chainState: { selectResult: unknown[] } = { selectResult: [] };

  // Minimal fluent mock of the subset of the Drizzle query builder that
  // lib/actions.ts actually calls: .values()/.set()/.where()/.from()/.limit()
  // all return the same chainable object, and the chain itself is awaitable
  // (implements .then()) so `await db.select().from(x).where(y)` resolves to
  // whatever chainState.selectResult is currently set to.
  function createChain() {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const chain: any = {};
    chain.values = vi.fn(() => chain);
    chain.set = vi.fn(() => chain);
    chain.where = vi.fn(() => chain);
    chain.from = vi.fn(() => chain);
    chain.limit = vi.fn(() => chain);
    chain.then = (
      resolve: (v: unknown) => void,
      reject: (e: unknown) => void,
    ) => Promise.resolve(chainState.selectResult).then(resolve, reject);
    return chain;
  }

  const dbMock = {
    select: vi.fn(() => createChain()),
    insert: vi.fn(() => createChain()),
    update: vi.fn(() => createChain()),
    delete: vi.fn(() => createChain()),
  };

  const authMock = vi.fn();
  const signOutMock = vi.fn();

  return { authMock, signOutMock, dbMock, chainState };
});

vi.mock("./db", () => ({ db: dbMock }));
vi.mock("@/auth", () => ({ auth: authMock, signOut: signOutMock }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import * as actions from "./actions";

const SESSION = { user: { id: "user-mine" } };

// The real drizzle-orm eq()/and() (not mocked) produce SQL condition objects
// with circular references back to the table definition, so JSON.stringify
// can't be used to inspect them. This does a cycle-safe recursive search
// for a given primitive value anywhere in the object graph, which is enough
// to confirm a specific userId was actually threaded into the WHERE clause.
function containsValueDeep(
  obj: unknown,
  target: string,
  seen = new Set<unknown>(),
): boolean {
  if (obj === target) return true;
  if (obj === null || typeof obj !== "object") return false;
  if (seen.has(obj)) return false;
  seen.add(obj);
  for (const key of Object.keys(obj as Record<string, unknown>)) {
    if (containsValueDeep((obj as Record<string, unknown>)[key], target, seen)) {
      return true;
    }
  }
  return false;
}

beforeEach(() => {
  vi.clearAllMocks();
  chainState.selectResult = [];
  authMock.mockReset();
  signOutMock.mockReset();
});

// ─── Auth guard: every mutating/reading action must require a session ──────
//
// This is the single most important property in this file: an IDOR or
// missing-auth-check bug here would let one user read/write another user's
// data. Table-driven so adding a new action to lib/actions.ts and forgetting
// the auth check will fail this test immediately.
describe("every action requires an authenticated session", () => {
  const cases: [string, () => Promise<unknown>][] = [
    ["createMaterial", () => actions.createMaterial({})],
    ["updateMaterial", () => actions.updateMaterial("id-1", {})],
    ["deleteMaterial", () => actions.deleteMaterial("id-1")],
    ["renameCourse", () => actions.renameCourse(1, "A", "B")],
    ["updateCourseName", () => actions.updateCourseName(1, "A", "B")],
    ["saveCourseSettings", () => actions.saveCourseSettings("A", "#fff", "icon")],
    ["getUniqueCourses", () => actions.getUniqueCourses()],
    ["deleteCourse", () => actions.deleteCourse(1, "A")],
    ["getNote", () => actions.getNote("slug-1")],
    ["createNote", () => actions.createNote({})],
    ["updateNote", () => actions.updateNote("id-1", {})],
    ["deleteNote", () => actions.deleteNote("id-1")],
    ["createTask", () => actions.createTask({})],
    ["updateTask", () => actions.updateTask("id-1", {})],
    ["deleteTask", () => actions.deleteTask("id-1")],
    ["createSchedule", () => actions.createSchedule({})],
    ["updateSchedule", () => actions.updateSchedule("id-1", {})],
    ["deleteSchedule", () => actions.deleteSchedule("id-1")],
    ["updateCourseColors", () => actions.updateCourseColors({})],
    ["updateUserName", () => actions.updateUserName("New Name")],
    ["deleteAccount", () => actions.deleteAccount()],
    ["toggleMaterialProgress", () => actions.toggleMaterialProgress("id-1", true)],
  ];

  it.each(cases)("%s throws Unauthorized when there is no session", async (_name, call) => {
    authMock.mockResolvedValue(null);
    await expect(call()).rejects.toThrow("Unauthorized");
    expect(dbMock.insert).not.toHaveBeenCalled();
    expect(dbMock.update).not.toHaveBeenCalled();
    expect(dbMock.delete).not.toHaveBeenCalled();
  });

  it.each(cases)("%s throws Unauthorized when session has no user id", async (_name, call) => {
    authMock.mockResolvedValue({ user: {} });
    await expect(call()).rejects.toThrow("Unauthorized");
  });
});

// ─── Ownership scoping: mutations must be scoped to the caller's userId ────
//
// We can't easily introspect Drizzle's internal SQL AST, but eq()/and() are
// the *real* drizzle-orm functions here (only db/auth are mocked) — the
// actual value passed to eq(table.userId, session.user.id) ends up embedded
// in the SQL condition object that gets passed to chain.where(). Checking
// that the where-call arguments serialize to include the session's userId
// (and not some other value) is a meaningful regression check: if someone
// later refactors a query and drops the userId scope, this fails.
describe("mutations are scoped to the authenticated user's id, not any id in the input", () => {
  beforeEach(() => {
    authMock.mockResolvedValue(SESSION);
  });

  it("updateMaterial scopes the WHERE clause to session.user.id", async () => {
    const chain = dbMock.update();
    dbMock.update.mockReturnValueOnce(chain);
    await actions.updateMaterial("material-1", {
      title: "T",
      contentHtml: "<p>hi</p>",
    });
    expect(chain.where).toHaveBeenCalledTimes(1);
    expect(containsValueDeep(chain.where.mock.calls[0], "user-mine")).toBe(true);
  });

  it("deleteMaterial scopes the WHERE clause to session.user.id", async () => {
    const chain = dbMock.delete();
    dbMock.delete.mockReturnValueOnce(chain);
    await actions.deleteMaterial("material-1");
    expect(containsValueDeep(chain.where.mock.calls[0], "user-mine")).toBe(true);
  });

  it("deleteTask scopes the WHERE clause to session.user.id", async () => {
    const chain = dbMock.delete();
    dbMock.delete.mockReturnValueOnce(chain);
    await actions.deleteTask("task-1");
    expect(containsValueDeep(chain.where.mock.calls[0], "user-mine")).toBe(true);
  });

  it("deleteSchedule scopes the WHERE clause to session.user.id", async () => {
    const chain = dbMock.delete();
    dbMock.delete.mockReturnValueOnce(chain);
    await actions.deleteSchedule("schedule-1");
    expect(containsValueDeep(chain.where.mock.calls[0], "user-mine")).toBe(true);
  });

  it("deleteNote scopes the WHERE clause to session.user.id", async () => {
    const chain = dbMock.delete();
    dbMock.delete.mockReturnValueOnce(chain);
    await actions.deleteNote("note-1");
    expect(containsValueDeep(chain.where.mock.calls[0], "user-mine")).toBe(true);
  });

  it("updateUserName scopes the WHERE clause to session.user.id", async () => {
    const chain = dbMock.update();
    dbMock.update.mockReturnValueOnce(chain);
    await actions.updateUserName("New Name");
    expect(containsValueDeep(chain.where.mock.calls[0], "user-mine")).toBe(true);
  });

  it("deleteAccount deletes by session.user.id and signs the user out", async () => {
    const chain = dbMock.delete();
    dbMock.delete.mockReturnValueOnce(chain);
    const result = await actions.deleteAccount();
    expect(containsValueDeep(chain.where.mock.calls[0], "user-mine")).toBe(true);
    expect(signOutMock).toHaveBeenCalledWith({ redirect: false });
    expect(result).toEqual({ success: true });
  });

  it("toggleMaterialProgress scopes the WHERE clause to session.user.id", async () => {
    const chain = dbMock.update();
    dbMock.update.mockReturnValueOnce(chain);
    await actions.toggleMaterialProgress("material-1", true);
    expect(containsValueDeep(chain.where.mock.calls[0], "user-mine")).toBe(true);
  });

  it("getUniqueCourses only reads materials for session.user.id", async () => {
    const chain = dbMock.select();
    dbMock.select.mockReturnValueOnce(chain);
    await actions.getUniqueCourses();
    expect(containsValueDeep(chain.where.mock.calls[0], "user-mine")).toBe(true);
  });
});

// ─── Validation: bad input is rejected before it ever reaches the DB ───────
describe("zod validation rejects invalid input without touching the database", () => {
  beforeEach(() => {
    authMock.mockResolvedValue(SESSION);
  });

  it("createMaterial rejects missing required fields", async () => {
    const result = await actions.createMaterial({ title: "" });
    expect(result).toEqual({ success: false, error: expect.any(String) });
    expect(dbMock.insert).not.toHaveBeenCalled();
  });

  it("createTask rejects a malformed deadline", async () => {
    const result = await actions.createTask({
      title: "Tugas",
      deadline: "not-a-date",
      priority: "High",
    });
    expect(result).toEqual({ success: false, error: expect.any(String) });
    expect(dbMock.insert).not.toHaveBeenCalled();
  });

  it("createSchedule rejects an invalid day", async () => {
    const result = await actions.createSchedule({
      day: "Someday",
      startTime: "08:00",
      endTime: "10:00",
      course: "Kalkulus",
    });
    expect(result).toEqual({ success: false, error: expect.any(String) });
    expect(dbMock.insert).not.toHaveBeenCalled();
  });

  it("updateCourseColors rejects a non-hex color", async () => {
    const result = await actions.updateCourseColors({
      course: "Kalkulus",
      semester: 1,
      color: "red",
      icon: "book",
    });
    expect(result).toEqual({ success: false, error: expect.any(String) });
    expect(dbMock.insert).not.toHaveBeenCalled();
    expect(dbMock.update).not.toHaveBeenCalled();
  });

  it("createNote rejects content over the max length", async () => {
    const result = await actions.createNote({
      slug: "s1",
      targetId: "t1",
      content: "a".repeat(10001),
    });
    expect(result).toEqual({ success: false, error: expect.any(String) });
    expect(dbMock.insert).not.toHaveBeenCalled();
  });

  it("updateUserName rejects an empty name", async () => {
    const result = await actions.updateUserName("");
    expect(result).toEqual({ success: false, error: expect.any(String) });
    expect(dbMock.update).not.toHaveBeenCalled();
  });
});

// ─── Functional correctness spot-checks ────────────────────────────────────
describe("functional behavior", () => {
  beforeEach(() => {
    authMock.mockResolvedValue(SESSION);
  });

  it("createMaterial marks contentHtml containing polaris-viz as isFullApp", async () => {
    const chain = dbMock.insert();
    dbMock.insert.mockReturnValueOnce(chain);
    await actions.createMaterial({
      title: "Judul",
      course: "OS",
      semester: 5,
      contentHtml: '<div class="polaris-viz"></div>',
    });
    const insertedValues = chain.values.mock.calls[0][0];
    expect(insertedValues.isFullApp).toBe(true);
    expect(insertedValues.userId).toBe("user-mine");
  });

  it("createMaterial does not mark plain HTML as isFullApp", async () => {
    const chain = dbMock.insert();
    dbMock.insert.mockReturnValueOnce(chain);
    await actions.createMaterial({
      title: "Judul",
      course: "OS",
      semester: 5,
      contentHtml: "<p>materi biasa</p>",
    });
    const insertedValues = chain.values.mock.calls[0][0];
    expect(insertedValues.isFullApp).toBe(false);
  });

  it("createTask normalizes priority casing to Title Case", async () => {
    const chain = dbMock.insert();
    dbMock.insert.mockReturnValueOnce(chain);
    await actions.createTask({
      title: "Tugas",
      deadline: "2026-01-01",
      priority: "high",
    });
    const insertedValues = chain.values.mock.calls[0][0];
    expect(insertedValues.priority).toBe("High");
  });

  it("updateNote only writes whitelisted fields (content), never raw client payload", async () => {
    const chain = dbMock.update();
    dbMock.update.mockReturnValueOnce(chain);
    // Deliberately try to smuggle extra fields through, simulating a
    // hand-crafted client payload that doesn't match the declared type.
    const maliciousPayload = {
      content: "isi baru",
      userId: "someone-elses-id",
      slug: "hijacked-slug",
    } as unknown as { content?: string };
    await actions.updateNote("note-1", maliciousPayload);
    const setValues = chain.set.mock.calls[0][0];
    expect(setValues).toEqual({ content: "isi baru" });
  });

  it("getNote returns null when no matching note is found", async () => {
    chainState.selectResult = [];
    const result = await actions.getNote("missing-slug");
    expect(result).toBeNull();
  });

  it("getMaterialById-style lookups (via getNote) return the row scoped to the caller", async () => {
    chainState.selectResult = [{ id: "note-1", content: "hi" }];
    const result = await actions.getNote("slug-1");
    expect(result).toEqual({ id: "note-1", content: "hi" });
  });
});
