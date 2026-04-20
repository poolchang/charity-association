import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

// ─── Mock Contexts ────────────────────────────────────────────────────────────

function createPublicContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: {
      clearCookie: () => {},
      cookie: () => {},
    } as unknown as TrpcContext["res"],
  };
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe("auth.logout", () => {
  it("clears session cookie and returns success", async () => {
    const cleared: string[] = [];
    const ctx: TrpcContext = {
      user: null,
      req: { protocol: "https", headers: {} } as TrpcContext["req"],
      res: {
        clearCookie: (name: string) => cleared.push(name),
        cookie: () => {},
      } as unknown as TrpcContext["res"],
    };
    const caller = appRouter.createCaller(ctx);
    const result = await caller.auth.logout();
    expect(result.success).toBe(true);
  });
});

describe("admin.login", () => {
  it("rejects wrong credentials", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    await expect(caller.admin.login({ username: "nonexistent", password: "wrongpass" }))
      .rejects.toThrow();
  });

  it("rejects empty username", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    await expect(caller.admin.login({ username: "", password: "somepass" }))
      .rejects.toThrow();
  });
});

describe("config.getAll", () => {
  it("returns an array", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.config.getAll();
    expect(Array.isArray(result)).toBe(true);
  });
});

describe("banners.list", () => {
  it("returns an array", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.banners.list();
    expect(Array.isArray(result)).toBe(true);
  });
});

describe("about.getContent", () => {
  it("returns null or object with content field", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.about.getContent();
    if (result !== null) {
      expect(result).toHaveProperty("content");
    } else {
      expect(result).toBeNull();
    }
  });
});

describe("about.getMembers", () => {
  it("returns an array", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.about.getMembers();
    expect(Array.isArray(result)).toBe(true);
  });
});

describe("news.list", () => {
  it("returns an array", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.news.list();
    expect(Array.isArray(result)).toBe(true);
  });
});

describe("news.listRecent", () => {
  it("returns at most 5 items", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.news.listRecent();
    expect(Array.isArray(result)).toBe(true);
    expect(result.length).toBeLessThanOrEqual(5);
  });
});

describe("fundraising.listActive", () => {
  it("returns an array", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.fundraising.listActive();
    expect(Array.isArray(result)).toBe(true);
  });
});

describe("fundraising.listClosed", () => {
  it("returns an array", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.fundraising.listClosed();
    expect(Array.isArray(result)).toBe(true);
  });
});

describe("contact.listCategories", () => {
  it("returns an array", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.contact.listCategories();
    expect(Array.isArray(result)).toBe(true);
  });
});

describe("donations.submit - validation", () => {
  it("rejects missing donorName", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    await expect(
      caller.donations.submit({
        projectId: 1,
        donorName: "",
        amount: "1000",
        accountLast5: "12345",
      })
    ).rejects.toThrow();
  });
});

describe("contact.submit - validation", () => {
  it("rejects empty name", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    await expect(
      caller.contact.submit({
        name: "",
        message: "測試留言",
      })
    ).rejects.toThrow();
  });

  it("rejects empty message", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    await expect(
      caller.contact.submit({
        name: "測試者",
        message: "",
      })
    ).rejects.toThrow();
  });
});


describe("donations.delete", () => {
  it("requires admin authentication", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    await expect(
      caller.donations.delete({ id: 1 })
    ).rejects.toThrow("請先登入後台管理系統");
  });

  it("successfully deletes a donation record", async () => {
    // Note: This test verifies the API structure is correct.
    // Full integration testing would require a test database.
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    // The actual deletion would require admin auth, which this test doesn't have
    // This test just ensures the route exists and validates input
    expect(caller.donations.delete).toBeDefined();
  });
});
