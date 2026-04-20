import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import * as db from "./db";
import { notifyOwner } from "./_core/notification";
import { storagePut } from "./storage";

const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET || "charity-secret-key");
const ADMIN_COOKIE = "charity_admin_session";

// ─── Admin Auth Middleware ────────────────────────────────────────────────────

async function verifyAdminToken(req: { headers: Record<string, string | string[] | undefined> }) {
  const cookieHeader = req.headers?.cookie as string | undefined;
  if (!cookieHeader) return null;
  const cookies = Object.fromEntries(cookieHeader.split(";").map(c => {
    const [k, ...v] = c.trim().split("=");
    return [k, v.join("=")];
  }));
  const token = cookies[ADMIN_COOKIE];
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    return payload as { adminId: number; username: string };
  } catch {
    return null;
  }
}

const adminProcedure = publicProcedure.use(async ({ ctx, next }) => {
  const admin = await verifyAdminToken(ctx.req as { headers: Record<string, string | string[] | undefined> });
  if (!admin) throw new TRPCError({ code: "UNAUTHORIZED", message: "請先登入後台管理系統" });
  return next({ ctx: { ...ctx, admin } });
});

// ─── Seed Default Data ────────────────────────────────────────────────────────

async function seedDefaultData() {
  // Seed default admin if none exists
  const admins = await db.getAllAdminUsers();
  if (admins.length === 0) {
    const hash = await bcrypt.hash("admin123", 10);
    await db.createAdminUser({ username: "admin", passwordHash: hash, displayName: "系統管理員" });
  }
  // Seed default site config
  const configs = await db.getAllSiteConfigs();
  if (configs.length === 0) {
    const defaults: Record<string, string> = {
      siteName: "中華唯心慈善關懷協會",
      fbUrl: "https://www.facebook.com/",
      phone: "02-1234-5678",
      email: "contact@charity.org.tw",
      address: "台灣台北市",
      copyright: "© 2024 中華唯心慈善關懷協會 版權所有",
      seoKeywords: "慈善,公益,捐款,協會",
      seoDescription: "中華唯心慈善關懷協會致力於推動公益慈善事業",
      logoUrl: "",
      logoWidth: "180",
      logoHeight: "60",
    };
    for (const [key, value] of Object.entries(defaults)) {
      await db.setSiteConfig(key, value);
    }
  }
  // Seed default contact categories
  const cats = await db.getAllContactCategories();
  if (cats.length === 0) {
    await db.createContactCategory("入會諮詢");
    await db.createContactCategory("捐款問題");
    await db.createContactCategory("活動洽詢");
    await db.createContactCategory("其他");
  }
}

// Run seed on startup
seedDefaultData().catch(console.error);

// ─── Router ───────────────────────────────────────────────────────────────────

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  // ─── Admin Auth ─────────────────────────────────────────────────────────────
  admin: router({
    login: publicProcedure
      .input(z.object({ username: z.string(), password: z.string() }))
      .mutation(async ({ input, ctx }) => {
        const admin = await db.getAdminByUsername(input.username);
        if (!admin) throw new TRPCError({ code: "UNAUTHORIZED", message: "帳號或密碼錯誤" });
        const valid = await bcrypt.compare(input.password, admin.passwordHash);
        if (!valid) throw new TRPCError({ code: "UNAUTHORIZED", message: "帳號或密碼錯誤" });
        const token = await new SignJWT({ adminId: admin.id, username: admin.username })
          .setProtectedHeader({ alg: "HS256" })
          .setExpirationTime("8h")
          .sign(JWT_SECRET);
        const isSecure = ctx.req.protocol === "https" || (ctx.req.headers as Record<string, string>)["x-forwarded-proto"] === "https";
        ctx.res.cookie(ADMIN_COOKIE, token, {
          httpOnly: true,
          secure: isSecure,
          sameSite: isSecure ? "none" : "lax",
          maxAge: 8 * 60 * 60 * 1000,
          path: "/",
        });
        return { success: true, username: admin.username, displayName: admin.displayName };
      }),

    logout: publicProcedure.mutation(({ ctx }) => {
      ctx.res.clearCookie(ADMIN_COOKIE, { path: "/" });
      return { success: true };
    }),

    me: publicProcedure.query(async ({ ctx }) => {
      const admin = await verifyAdminToken(ctx.req as { headers: Record<string, string | string[] | undefined> });
      return admin;
    }),

    listUsers: adminProcedure.query(() => db.getAllAdminUsers()),

    createUser: adminProcedure
      .input(z.object({ username: z.string().min(3), password: z.string().min(6), displayName: z.string().optional() }))
      .mutation(async ({ input }) => {
        const existing = await db.getAdminByUsername(input.username);
        if (existing) throw new TRPCError({ code: "CONFLICT", message: "帳號已存在" });
        const hash = await bcrypt.hash(input.password, 10);
        await db.createAdminUser({ username: input.username, passwordHash: hash, displayName: input.displayName });
        return { success: true };
      }),

    updatePassword: adminProcedure
      .input(z.object({ id: z.number(), password: z.string().min(6) }))
      .mutation(async ({ input }) => {
        const hash = await bcrypt.hash(input.password, 10);
        await db.updateAdminPassword(input.id, hash);
        return { success: true };
      }),

    deleteUser: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.admin.adminId === input.id) throw new TRPCError({ code: "BAD_REQUEST", message: "不能刪除自己的帳號" });
        await db.deleteAdminUser(input.id);
        return { success: true };
      }),
  }),

  // ─── Site Config ─────────────────────────────────────────────────────────────
  config: router({
    getAll: publicProcedure.query(() => db.getAllSiteConfigs()),

    set: adminProcedure
      .input(z.object({ key: z.string(), value: z.string() }))
      .mutation(async ({ input }) => {
        await db.setSiteConfig(input.key, input.value);
        return { success: true };
      }),

    setMany: adminProcedure
      .input(z.array(z.object({ key: z.string(), value: z.string() })))
      .mutation(async ({ input }) => {
        for (const item of input) {
          await db.setSiteConfig(item.key, item.value);
        }
        return { success: true };
      }),

    uploadLogo: adminProcedure
      .input(z.object({ base64: z.string(), mimeType: z.string(), width: z.string().optional(), height: z.string().optional() }))
      .mutation(async ({ input }) => {
        const buffer = Buffer.from(input.base64, "base64");
        const ext = input.mimeType.split("/")[1] || "png";
        const key = `logos/logo-${Date.now()}.${ext}`;
        const { url } = await storagePut(key, buffer, input.mimeType);
        await db.setSiteConfig("logoUrl", url);
        await db.setSiteConfig("logoKey", key);
        if (input.width) await db.setSiteConfig("logoWidth", input.width);
        if (input.height) await db.setSiteConfig("logoHeight", input.height);
        return { success: true, url };
      }),
  }),

  // ─── Banners ──────────────────────────────────────────────────────────────────
  banners: router({
    list: publicProcedure.query(() => db.getBanners()),
    listAll: adminProcedure.query(() => db.getAllBanners()),

    create: adminProcedure
      .input(z.object({ base64: z.string(), mimeType: z.string(), altText: z.string().optional(), linkUrl: z.string().optional() }))
      .mutation(async ({ input }) => {
        const buffer = Buffer.from(input.base64, "base64");
        const ext = input.mimeType.split("/")[1] || "jpg";
        const key = `banners/banner-${Date.now()}.${ext}`;
        const { url } = await storagePut(key, buffer, input.mimeType);
        const all = await db.getAllBanners();
        const maxOrder = all.length > 0 ? Math.max(...all.map(b => b.sortOrder)) : 0;
        await db.createBanner({ imageUrl: url, imageKey: key, altText: input.altText, linkUrl: input.linkUrl, sortOrder: maxOrder + 1 });
        return { success: true, url };
      }),

    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteBanner(input.id);
        return { success: true };
      }),

    updateOrder: adminProcedure
      .input(z.array(z.object({ id: z.number(), sortOrder: z.number() })))
      .mutation(async ({ input }) => {
        for (const item of input) {
          await db.updateBannerOrder(item.id, item.sortOrder);
        }
        return { success: true };
      }),
  }),

  // ─── About ────────────────────────────────────────────────────────────────────
  about: router({
    getContent: publicProcedure.query(() => db.getAboutContent()),
    getMembers: publicProcedure.query(() => db.getBoardMembers()),
    getAllMembers: adminProcedure.query(() => db.getAllBoardMembers()),

    updateContent: adminProcedure
      .input(z.object({ content: z.string() }))
      .mutation(async ({ input }) => {
        await db.upsertAboutContent(input.content);
        return { success: true };
      }),

    createMember: adminProcedure
      .input(z.object({ title: z.string(), name: z.string(), photoBase64: z.string().optional(), photoMimeType: z.string().optional(), sortOrder: z.number().optional() }))
      .mutation(async ({ input }) => {
        let photoUrl: string | undefined;
        let photoKey: string | undefined;
        if (input.photoBase64 && input.photoMimeType) {
          const buffer = Buffer.from(input.photoBase64, "base64");
          const ext = input.photoMimeType.split("/")[1] || "jpg";
          photoKey = `members/member-${Date.now()}.${ext}`;
          const result = await storagePut(photoKey, buffer, input.photoMimeType);
          photoUrl = result.url;
        }
        const all = await db.getAllBoardMembers();
        const maxOrder = all.length > 0 ? Math.max(...all.map(m => m.sortOrder)) : 0;
        await db.createBoardMember({ title: input.title, name: input.name, photoUrl, photoKey, sortOrder: input.sortOrder ?? maxOrder + 1 });
        return { success: true };
      }),

    updateMember: adminProcedure
      .input(z.object({ id: z.number(), title: z.string().optional(), name: z.string().optional(), photoBase64: z.string().optional(), photoMimeType: z.string().optional(), sortOrder: z.number().optional(), isActive: z.boolean().optional() }))
      .mutation(async ({ input }) => {
        const { id, photoBase64, photoMimeType, ...rest } = input;
        const updateData: Parameters<typeof db.updateBoardMember>[1] = { ...rest };
        if (photoBase64 && photoMimeType) {
          const buffer = Buffer.from(photoBase64, "base64");
          const ext = photoMimeType.split("/")[1] || "jpg";
          const photoKey = `members/member-${Date.now()}.${ext}`;
          const result = await storagePut(photoKey, buffer, photoMimeType);
          updateData.photoUrl = result.url;
          updateData.photoKey = photoKey;
        }
        await db.updateBoardMember(id, updateData);
        return { success: true };
      }),

    deleteMember: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteBoardMember(input.id);
        return { success: true };
      }),

    reorderMembers: adminProcedure
      .input(z.array(z.object({ id: z.number(), sortOrder: z.number() })))
      .mutation(async ({ input }) => {
        for (const item of input) {
          await db.updateBoardMember(item.id, { sortOrder: item.sortOrder });
        }
        return { success: true };
      }),
  }),

  // ─── News ─────────────────────────────────────────────────────────────────────
  news: router({
    list: publicProcedure.query(() => db.getPublishedNews()),
    listRecent: publicProcedure.query(() => db.getPublishedNews(5)),
    listAll: adminProcedure.query(() => db.getAllNews()),

    getById: publicProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        const news = await db.getNewsById(input.id);
        if (!news) throw new TRPCError({ code: "NOT_FOUND" });
        const photos = await db.getNewsPhotos(input.id);
        const attachments = await db.getNewsAttachments(input.id);
        return { ...news, photos, attachments };
      }),

    create: adminProcedure
      .input(z.object({
        title: z.string().min(1),
        content: z.string().optional(),
        isPublished: z.boolean().optional(),
        publishedAt: z.string().optional(),
        thumbnailBase64: z.string().optional(),
        thumbnailMimeType: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        let thumbnailUrl: string | undefined;
        let thumbnailKey: string | undefined;
        if (input.thumbnailBase64 && input.thumbnailMimeType) {
          const buffer = Buffer.from(input.thumbnailBase64, "base64");
          const ext = input.thumbnailMimeType.split("/")[1] || "jpg";
          thumbnailKey = `news/thumb-${Date.now()}.${ext}`;
          const result = await storagePut(thumbnailKey, buffer, input.thumbnailMimeType);
          thumbnailUrl = result.url;
        }
        const result = await db.createNews({
          title: input.title,
          content: input.content,
          thumbnailUrl,
          thumbnailKey,
          isPublished: input.isPublished ?? true,
          publishedAt: input.publishedAt ? new Date(input.publishedAt) : new Date(),
        });
        return { success: true, result };
      }),

    update: adminProcedure
      .input(z.object({
        id: z.number(),
        title: z.string().optional(),
        content: z.string().optional(),
        isPublished: z.boolean().optional(),
        publishedAt: z.string().optional(),
        thumbnailBase64: z.string().optional(),
        thumbnailMimeType: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, thumbnailBase64, thumbnailMimeType, publishedAt, ...rest } = input;
        const updateData: Parameters<typeof db.updateNews>[1] = { ...rest };
        if (publishedAt) updateData.publishedAt = new Date(publishedAt);
        if (thumbnailBase64 && thumbnailMimeType) {
          const buffer = Buffer.from(thumbnailBase64, "base64");
          const ext = thumbnailMimeType.split("/")[1] || "jpg";
          const thumbnailKey = `news/thumb-${Date.now()}.${ext}`;
          const result = await storagePut(thumbnailKey, buffer, thumbnailMimeType);
          updateData.thumbnailUrl = result.url;
          updateData.thumbnailKey = thumbnailKey;
        }
        await db.updateNews(id, updateData);
        return { success: true };
      }),

    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteNews(input.id);
        return { success: true };
      }),

    addPhoto: adminProcedure
      .input(z.object({ newsId: z.number(), photoBase64: z.string(), photoMimeType: z.string(), sortOrder: z.number().optional() }))
      .mutation(async ({ input }) => {
        const buffer = Buffer.from(input.photoBase64, "base64");
        const ext = input.photoMimeType.split("/")[1] || "jpg";
        const photoKey = `news/photo-${Date.now()}.${ext}`;
        const { url } = await storagePut(photoKey, buffer, input.photoMimeType);
        await db.addNewsPhoto({ newsId: input.newsId, photoUrl: url, photoKey, sortOrder: input.sortOrder });
        return { success: true, url };
      }),

    deletePhoto: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteNewsPhoto(input.id);
        return { success: true };
      }),

    addAttachment: adminProcedure
      .input(z.object({ newsId: z.number(), fileName: z.string(), fileBase64: z.string(), mimeType: z.string(), fileSize: z.number().optional() }))
      .mutation(async ({ input }) => {
        const buffer = Buffer.from(input.fileBase64, "base64");
        const fileKey = `news/attach-${Date.now()}-${input.fileName}`;
        const { url } = await storagePut(fileKey, buffer, input.mimeType);
        await db.addNewsAttachment({ newsId: input.newsId, fileName: input.fileName, fileUrl: url, fileKey, fileSize: input.fileSize, mimeType: input.mimeType });
        return { success: true, url };
      }),

    deleteAttachment: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteNewsAttachment(input.id);
        return { success: true };
      }),
  }),

  // ─── Fundraising ──────────────────────────────────────────────────────────────
  fundraising: router({
    listActive: publicProcedure.query(() => db.getActiveProjects()),
    listClosed: publicProcedure.query(() => db.getClosedProjects()),
    listAll: adminProcedure.query(() => db.getAllProjects()),

    getById: publicProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        const project = await db.getProjectById(input.id);
        if (!project) throw new TRPCError({ code: "NOT_FOUND" });
        return project;
      }),

    create: adminProcedure
      .input(z.object({
        title: z.string().min(1),
        description: z.string().optional(),
        targetAmount: z.string(),
        endDate: z.string().optional(),
        isPublished: z.boolean().optional(),
        imageBase64: z.string().optional(),
        imageMimeType: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        let imageUrl: string | undefined;
        let imageKey: string | undefined;
        if (input.imageBase64 && input.imageMimeType) {
          const buffer = Buffer.from(input.imageBase64, "base64");
          const ext = input.imageMimeType.split("/")[1] || "jpg";
          imageKey = `projects/proj-${Date.now()}.${ext}`;
          const result = await storagePut(imageKey, buffer, input.imageMimeType);
          imageUrl = result.url;
        }
        await db.createProject({
          title: input.title,
          description: input.description,
          imageUrl,
          imageKey,
          targetAmount: input.targetAmount,
          endDate: input.endDate ? new Date(input.endDate) : undefined,
          isPublished: input.isPublished ?? true,
        });
        return { success: true };
      }),

    update: adminProcedure
      .input(z.object({
        id: z.number(),
        title: z.string().optional(),
        description: z.string().optional(),
        targetAmount: z.string().optional(),
        status: z.enum(["active", "closed"]).optional(),
        endDate: z.string().nullable().optional(),
        isPublished: z.boolean().optional(),
        imageBase64: z.string().optional(),
        imageMimeType: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, imageBase64, imageMimeType, endDate, ...rest } = input;
        const updateData: Parameters<typeof db.updateProject>[1] = { ...rest };
        if (endDate !== undefined) updateData.endDate = endDate ? new Date(endDate) : null;
        if (imageBase64 && imageMimeType) {
          const buffer = Buffer.from(imageBase64, "base64");
          const ext = imageMimeType.split("/")[1] || "jpg";
          const imageKey = `projects/proj-${Date.now()}.${ext}`;
          const result = await storagePut(imageKey, buffer, imageMimeType);
          updateData.imageUrl = result.url;
          updateData.imageKey = imageKey;
        }
        await db.updateProject(id, updateData);
        return { success: true };
      }),

    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteProject(input.id);
        return { success: true };
      }),
  }),

  // ─── Donations ────────────────────────────────────────────────────────────────
  donations: router({
    submit: publicProcedure
      .input(z.object({
        projectId: z.number(),
        donorName: z.string().min(1),
        phone: z.string().optional(),
        amount: z.string(),
        accountLast5: z.string().length(5).optional(),
      }))
      .mutation(async ({ input }) => {
        await db.createDonation(input);
        const project = await db.getProjectById(input.projectId);
        try {
          await notifyOwner({
            title: "新捐款通知",
            content: `捐款人：${input.donorName}\n專案：${project?.title || input.projectId}\n金額：NT$ ${input.amount}\n匯款末五碼：${input.accountLast5 || "未填寫"}`,
          });
        } catch (e) { console.error("通知發送失敗", e); }
        return { success: true };
      }),

    listByProject: adminProcedure
      .input(z.object({ projectId: z.number() }))
      .query(({ input }) => db.getDonationsByProject(input.projectId)),

    listAll: adminProcedure.query(() => db.getAllDonations()),

    confirm: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.confirmDonation(input.id);
        return { success: true };
      }),

    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteDonation(input.id);
        return { success: true };
      }),
  }),

  // ─── Contact ──────────────────────────────────────────────────────────────────
  contact: router({
    listCategories: publicProcedure.query(() => db.getActiveContactCategories()),
    listAllCategories: adminProcedure.query(() => db.getAllContactCategories()),

    createCategory: adminProcedure
      .input(z.object({ name: z.string().min(1) }))
      .mutation(async ({ input }) => {
        await db.createContactCategory(input.name);
        return { success: true };
      }),

    deleteCategory: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteContactCategory(input.id);
        return { success: true };
      }),

    submit: publicProcedure
      .input(z.object({
        categoryId: z.number().optional(),
        categoryName: z.string().optional(),
        name: z.string().min(1),
        phone: z.string().optional(),
        email: z.string().email().optional(),
        message: z.string().min(1),
      }))
      .mutation(async ({ input }) => {
        await db.createContactMessage(input);
        try {
          await notifyOwner({
            title: "新聯絡訊息通知",
            content: `姓名：${input.name}\n類別：${input.categoryName || "未分類"}\n電話：${input.phone || "未填寫"}\nEmail：${input.email || "未填寫"}\n留言：${input.message}`,
          });
        } catch (e) { console.error("通知發送失敗", e); }
        return { success: true };
      }),

    listMessages: adminProcedure.query(() => db.getAllContactMessages()),

    markProcessed: adminProcedure
      .input(z.object({ id: z.number(), isProcessed: z.boolean() }))
      .mutation(async ({ input }) => {
        await db.markContactMessageProcessed(input.id, input.isProcessed);
        return { success: true };
      }),
  }),
});

export type AppRouter = typeof appRouter;
