import {
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
  boolean,
  decimal,
  bigint,
} from "drizzle-orm/mysql-core";

// ─── Core Auth ───────────────────────────────────────────────────────────────

export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// ─── Admin Users (local auth) ─────────────────────────────────────────────────

export const adminUsers = mysqlTable("adminUsers", {
  id: int("id").autoincrement().primaryKey(),
  username: varchar("username", { length: 64 }).notNull().unique(),
  passwordHash: varchar("passwordHash", { length: 255 }).notNull(),
  displayName: varchar("displayName", { length: 100 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type AdminUser = typeof adminUsers.$inferSelect;

// ─── Site Config ──────────────────────────────────────────────────────────────

export const siteConfig = mysqlTable("siteConfig", {
  id: int("id").autoincrement().primaryKey(),
  key: varchar("key", { length: 100 }).notNull().unique(),
  value: text("value"),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type SiteConfig = typeof siteConfig.$inferSelect;

// ─── Banner Images ────────────────────────────────────────────────────────────

export const bannerImages = mysqlTable("bannerImages", {
  id: int("id").autoincrement().primaryKey(),
  imageUrl: text("imageUrl").notNull(),
  imageKey: varchar("imageKey", { length: 500 }),
  altText: varchar("altText", { length: 255 }),
  linkUrl: varchar("linkUrl", { length: 500 }),
  sortOrder: int("sortOrder").default(0).notNull(),
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type BannerImage = typeof bannerImages.$inferSelect;

// ─── About Content ────────────────────────────────────────────────────────────

export const aboutContent = mysqlTable("aboutContent", {
  id: int("id").autoincrement().primaryKey(),
  content: text("content"),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type AboutContent = typeof aboutContent.$inferSelect;

// ─── Board Members (理監事) ───────────────────────────────────────────────────

export const boardMembers = mysqlTable("boardMembers", {
  id: int("id").autoincrement().primaryKey(),
  title: varchar("title", { length: 100 }).notNull(),
  name: varchar("name", { length: 100 }).notNull(),
  photoUrl: text("photoUrl"),
  photoKey: varchar("photoKey", { length: 500 }),
  sortOrder: int("sortOrder").default(0).notNull(),
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type BoardMember = typeof boardMembers.$inferSelect;

// ─── News & Events ────────────────────────────────────────────────────────────

export const newsEvents = mysqlTable("newsEvents", {
  id: int("id").autoincrement().primaryKey(),
  title: varchar("title", { length: 255 }).notNull(),
  content: text("content"),
  thumbnailUrl: text("thumbnailUrl"),
  thumbnailKey: varchar("thumbnailKey", { length: 500 }),
  isPublished: boolean("isPublished").default(true).notNull(),
  publishedAt: timestamp("publishedAt").defaultNow().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type NewsEvent = typeof newsEvents.$inferSelect;

export const newsPhotos = mysqlTable("newsPhotos", {
  id: int("id").autoincrement().primaryKey(),
  newsId: int("newsId").notNull(),
  photoUrl: text("photoUrl").notNull(),
  photoKey: varchar("photoKey", { length: 500 }),
  sortOrder: int("sortOrder").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type NewsPhoto = typeof newsPhotos.$inferSelect;

export const newsAttachments = mysqlTable("newsAttachments", {
  id: int("id").autoincrement().primaryKey(),
  newsId: int("newsId").notNull(),
  fileName: varchar("fileName", { length: 255 }).notNull(),
  fileUrl: text("fileUrl").notNull(),
  fileKey: varchar("fileKey", { length: 500 }),
  fileSize: int("fileSize"),
  mimeType: varchar("mimeType", { length: 100 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type NewsAttachment = typeof newsAttachments.$inferSelect;

// ─── Fundraising Projects ─────────────────────────────────────────────────────

export const fundraisingProjects = mysqlTable("fundraisingProjects", {
  id: int("id").autoincrement().primaryKey(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  imageUrl: text("imageUrl"),
  imageKey: varchar("imageKey", { length: 500 }),
  targetAmount: decimal("targetAmount", { precision: 12, scale: 2 }).notNull(),
  collectedAmount: decimal("collectedAmount", { precision: 12, scale: 2 }).default("0").notNull(),
  status: mysqlEnum("status", ["active", "closed"]).default("active").notNull(),
  endDate: timestamp("endDate"),
  isPublished: boolean("isPublished").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type FundraisingProject = typeof fundraisingProjects.$inferSelect;

// ─── Donations ────────────────────────────────────────────────────────────────

export const donations = mysqlTable("donations", {
  id: int("id").autoincrement().primaryKey(),
  projectId: int("projectId").notNull(),
  donorName: varchar("donorName", { length: 255 }).notNull(),
  phone: varchar("phone", { length: 30 }),
  amount: decimal("amount", { precision: 12, scale: 2 }).notNull(),
  accountLast5: varchar("accountLast5", { length: 5 }),
  status: mysqlEnum("status", ["pending", "confirmed"]).default("pending").notNull(),
  confirmedAt: timestamp("confirmedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Donation = typeof donations.$inferSelect;

// ─── Contact Categories ───────────────────────────────────────────────────────

export const contactCategories = mysqlTable("contactCategories", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  sortOrder: int("sortOrder").default(0).notNull(),
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ContactCategory = typeof contactCategories.$inferSelect;

// ─── Contact Messages ─────────────────────────────────────────────────────────

export const contactMessages = mysqlTable("contactMessages", {
  id: int("id").autoincrement().primaryKey(),
  categoryId: int("categoryId"),
  categoryName: varchar("categoryName", { length: 100 }),
  name: varchar("name", { length: 100 }).notNull(),
  phone: varchar("phone", { length: 30 }),
  email: varchar("email", { length: 320 }),
  message: text("message").notNull(),
  isProcessed: boolean("isProcessed").default(false).notNull(),
  processedAt: timestamp("processedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ContactMessage = typeof contactMessages.$inferSelect;
