import { eq, desc, asc, and, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, siteConfig, bannerImages, aboutContent, boardMembers, newsEvents, newsPhotos, newsAttachments, fundraisingProjects, donations, contactCategories, contactMessages, adminUsers } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// ─── Users ────────────────────────────────────────────────────────────────────

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) { console.warn("[Database] Cannot upsert user: database not available"); return; }
  try {
    const values: InsertUser = { openId: user.openId };
    const updateSet: Record<string, unknown> = {};
    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];
    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };
    textFields.forEach(assignNullable);
    if (user.lastSignedIn !== undefined) { values.lastSignedIn = user.lastSignedIn; updateSet.lastSignedIn = user.lastSignedIn; }
    if (user.role !== undefined) { values.role = user.role; updateSet.role = user.role; }
    else if (user.openId === ENV.ownerOpenId) { values.role = 'admin'; updateSet.role = 'admin'; }
    if (!values.lastSignedIn) values.lastSignedIn = new Date();
    if (Object.keys(updateSet).length === 0) updateSet.lastSignedIn = new Date();
    await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
  } catch (error) { console.error("[Database] Failed to upsert user:", error); throw error; }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// ─── Site Config ──────────────────────────────────────────────────────────────

export async function getSiteConfig(key: string) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(siteConfig).where(eq(siteConfig.key, key)).limit(1);
  return result.length > 0 ? result[0].value : null;
}

export async function getAllSiteConfigs() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(siteConfig);
}

export async function setSiteConfig(key: string, value: string) {
  const db = await getDb();
  if (!db) return;
  await db.insert(siteConfig).values({ key, value }).onDuplicateKeyUpdate({ set: { value } });
}

// ─── Banner Images ────────────────────────────────────────────────────────────

export async function getBanners() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(bannerImages).where(eq(bannerImages.isActive, true)).orderBy(asc(bannerImages.sortOrder));
}

export async function getAllBanners() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(bannerImages).orderBy(asc(bannerImages.sortOrder));
}

export async function createBanner(data: { imageUrl: string; imageKey?: string; altText?: string; linkUrl?: string; sortOrder?: number }) {
  const db = await getDb();
  if (!db) return;
  await db.insert(bannerImages).values(data);
}

export async function deleteBanner(id: number) {
  const db = await getDb();
  if (!db) return;
  await db.delete(bannerImages).where(eq(bannerImages.id, id));
}

export async function updateBannerOrder(id: number, sortOrder: number) {
  const db = await getDb();
  if (!db) return;
  await db.update(bannerImages).set({ sortOrder }).where(eq(bannerImages.id, id));
}

// ─── About Content ────────────────────────────────────────────────────────────

export async function getAboutContent() {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(aboutContent).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function upsertAboutContent(content: string) {
  const db = await getDb();
  if (!db) return;
  const existing = await getAboutContent();
  if (existing) {
    await db.update(aboutContent).set({ content }).where(eq(aboutContent.id, existing.id));
  } else {
    await db.insert(aboutContent).values({ content });
  }
}

// ─── Board Members ────────────────────────────────────────────────────────────

export async function getBoardMembers() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(boardMembers).where(eq(boardMembers.isActive, true)).orderBy(asc(boardMembers.sortOrder));
}

export async function getAllBoardMembers() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(boardMembers).orderBy(asc(boardMembers.sortOrder));
}

export async function createBoardMember(data: { title: string; name: string; photoUrl?: string; photoKey?: string; sortOrder?: number }) {
  const db = await getDb();
  if (!db) return;
  await db.insert(boardMembers).values(data);
}

export async function updateBoardMember(id: number, data: Partial<{ title: string; name: string; photoUrl: string; photoKey: string; sortOrder: number; isActive: boolean }>) {
  const db = await getDb();
  if (!db) return;
  await db.update(boardMembers).set(data).where(eq(boardMembers.id, id));
}

export async function deleteBoardMember(id: number) {
  const db = await getDb();
  if (!db) return;
  await db.delete(boardMembers).where(eq(boardMembers.id, id));
}

// ─── News & Events ────────────────────────────────────────────────────────────

export async function getPublishedNews(limit?: number) {
  const db = await getDb();
  if (!db) return [];
  const q = db.select().from(newsEvents).where(eq(newsEvents.isPublished, true)).orderBy(desc(newsEvents.publishedAt));
  if (limit) return q.limit(limit);
  return q;
}

export async function getAllNews() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(newsEvents).orderBy(desc(newsEvents.publishedAt));
}

export async function getNewsById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(newsEvents).where(eq(newsEvents.id, id)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function getNewsPhotos(newsId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(newsPhotos).where(eq(newsPhotos.newsId, newsId)).orderBy(asc(newsPhotos.sortOrder));
}

export async function getNewsAttachments(newsId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(newsAttachments).where(eq(newsAttachments.newsId, newsId));
}

export async function createNews(data: { title: string; content?: string; thumbnailUrl?: string; thumbnailKey?: string; isPublished?: boolean; publishedAt?: Date }) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.insert(newsEvents).values(data);
  return result;
}

export async function updateNews(id: number, data: Partial<{ title: string; content: string; thumbnailUrl: string; thumbnailKey: string; isPublished: boolean; publishedAt: Date }>) {
  const db = await getDb();
  if (!db) return;
  await db.update(newsEvents).set(data).where(eq(newsEvents.id, id));
}

export async function deleteNews(id: number) {
  const db = await getDb();
  if (!db) return;
  await db.delete(newsPhotos).where(eq(newsPhotos.newsId, id));
  await db.delete(newsAttachments).where(eq(newsAttachments.newsId, id));
  await db.delete(newsEvents).where(eq(newsEvents.id, id));
}

export async function addNewsPhoto(data: { newsId: number; photoUrl: string; photoKey?: string; sortOrder?: number }) {
  const db = await getDb();
  if (!db) return;
  await db.insert(newsPhotos).values(data);
}

export async function deleteNewsPhoto(id: number) {
  const db = await getDb();
  if (!db) return;
  await db.delete(newsPhotos).where(eq(newsPhotos.id, id));
}

export async function addNewsAttachment(data: { newsId: number; fileName: string; fileUrl: string; fileKey?: string; fileSize?: number; mimeType?: string }) {
  const db = await getDb();
  if (!db) return;
  await db.insert(newsAttachments).values(data);
}

export async function deleteNewsAttachment(id: number) {
  const db = await getDb();
  if (!db) return;
  await db.delete(newsAttachments).where(eq(newsAttachments.id, id));
}

// ─── Fundraising Projects ─────────────────────────────────────────────────────

export async function getActiveProjects() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(fundraisingProjects).where(and(eq(fundraisingProjects.isPublished, true), eq(fundraisingProjects.status, 'active'))).orderBy(desc(fundraisingProjects.createdAt));
}

export async function getClosedProjects() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(fundraisingProjects).where(and(eq(fundraisingProjects.isPublished, true), eq(fundraisingProjects.status, 'closed'))).orderBy(desc(fundraisingProjects.createdAt));
}

export async function getAllProjects() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(fundraisingProjects).orderBy(desc(fundraisingProjects.createdAt));
}

export async function getProjectById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(fundraisingProjects).where(eq(fundraisingProjects.id, id)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function createProject(data: { title: string; description?: string; imageUrl?: string; imageKey?: string; targetAmount: string; endDate?: Date; isPublished?: boolean }) {
  const db = await getDb();
  if (!db) return null;
  return db.insert(fundraisingProjects).values(data);
}

export async function updateProject(id: number, data: Partial<{ title: string; description: string; imageUrl: string; imageKey: string; targetAmount: string; collectedAmount: string; status: 'active' | 'closed'; endDate: Date | null; isPublished: boolean }>) {
  const db = await getDb();
  if (!db) return;
  await db.update(fundraisingProjects).set(data).where(eq(fundraisingProjects.id, id));
}

export async function deleteProject(id: number) {
  const db = await getDb();
  if (!db) return;
  await db.delete(fundraisingProjects).where(eq(fundraisingProjects.id, id));
}

// ─── Donations ────────────────────────────────────────────────────────────────

export async function createDonation(data: { projectId: number; donorName: string; phone?: string; amount: string; accountLast5?: string }) {
  const db = await getDb();
  if (!db) return null;
  return db.insert(donations).values(data);
}

export async function getDonationsByProject(projectId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(donations).where(eq(donations.projectId, projectId)).orderBy(desc(donations.createdAt));
}

export async function getAllDonations() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(donations).orderBy(desc(donations.createdAt));
}

export async function confirmDonation(id: number) {
  const db = await getDb();
  if (!db) return;
  const donation = await db.select().from(donations).where(eq(donations.id, id)).limit(1);
  if (!donation[0] || donation[0].status === 'confirmed') return;
  await db.update(donations).set({ status: 'confirmed', confirmedAt: new Date() }).where(eq(donations.id, id));
  // Update project collected amount
  const project = await getProjectById(donation[0].projectId);
  if (project) {
    const newAmount = (parseFloat(project.collectedAmount) + parseFloat(donation[0].amount)).toFixed(2);
    await updateProject(donation[0].projectId, { collectedAmount: newAmount });
  }
}

export async function deleteDonation(id: number) {
  const db = await getDb();
  if (!db) return;
  const donation = await db.select().from(donations).where(eq(donations.id, id)).limit(1);
  if (!donation[0]) return;
  // If donation was confirmed, subtract from project collected amount
  if (donation[0].status === 'confirmed') {
    const project = await getProjectById(donation[0].projectId);
    if (project) {
      const newAmount = Math.max(0, parseFloat(project.collectedAmount) - parseFloat(donation[0].amount)).toFixed(2);
      await updateProject(donation[0].projectId, { collectedAmount: newAmount });
    }
  }
  await db.delete(donations).where(eq(donations.id, id));
}

// ─── Contact Categories ───────────────────────────────────────────────────────

export async function getActiveContactCategories() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(contactCategories).where(eq(contactCategories.isActive, true)).orderBy(asc(contactCategories.sortOrder));
}

export async function getAllContactCategories() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(contactCategories).orderBy(asc(contactCategories.sortOrder));
}

export async function createContactCategory(name: string) {
  const db = await getDb();
  if (!db) return;
  const existing = await getAllContactCategories();
  const maxOrder = existing.length > 0 ? Math.max(...existing.map(c => c.sortOrder)) : 0;
  await db.insert(contactCategories).values({ name, sortOrder: maxOrder + 1 });
}

export async function deleteContactCategory(id: number) {
  const db = await getDb();
  if (!db) return;
  await db.delete(contactCategories).where(eq(contactCategories.id, id));
}

// ─── Contact Messages ─────────────────────────────────────────────────────────

export async function createContactMessage(data: { categoryId?: number; categoryName?: string; name: string; phone?: string; email?: string; message: string }) {
  const db = await getDb();
  if (!db) return null;
  return db.insert(contactMessages).values(data);
}

export async function getAllContactMessages() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(contactMessages).orderBy(desc(contactMessages.createdAt));
}

export async function markContactMessageProcessed(id: number, isProcessed: boolean) {
  const db = await getDb();
  if (!db) return;
  await db.update(contactMessages).set({ isProcessed, processedAt: isProcessed ? new Date() : null }).where(eq(contactMessages.id, id));
}

// ─── Admin Users ──────────────────────────────────────────────────────────────

export async function getAdminByUsername(username: string) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(adminUsers).where(eq(adminUsers.username, username)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function getAllAdminUsers() {
  const db = await getDb();
  if (!db) return [];
  return db.select({ id: adminUsers.id, username: adminUsers.username, displayName: adminUsers.displayName, createdAt: adminUsers.createdAt }).from(adminUsers);
}

export async function createAdminUser(data: { username: string; passwordHash: string; displayName?: string }) {
  const db = await getDb();
  if (!db) return;
  await db.insert(adminUsers).values(data);
}

export async function updateAdminPassword(id: number, passwordHash: string) {
  const db = await getDb();
  if (!db) return;
  await db.update(adminUsers).set({ passwordHash }).where(eq(adminUsers.id, id));
}

export async function deleteAdminUser(id: number) {
  const db = await getDb();
  if (!db) return;
  await db.delete(adminUsers).where(eq(adminUsers.id, id));
}
