import { sql } from 'drizzle-orm';
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
  integer,
  boolean,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table (required for Replit Auth)
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table with role field
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique().notNull(),
  password: varchar("password").notNull(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  role: varchar("role", { length: 20 }).notNull().default('creator'), // creator, approver, issuer
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;

// Documents table
export const documents = pgTable("documents", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  docName: varchar("doc_name", { length: 255 }).notNull(),
  docNumber: varchar("doc_number", { length: 100 }).notNull().unique(),
  dateOfIssue: timestamp("date_of_issue"),
  revisionNumber: integer("revision_number").notNull().default(0),
  duePeriod: varchar("due_period", { length: 100 }),
  preparerName: varchar("preparer_name", { length: 255 }).notNull(),
  reasonForRevision: text("reason_for_revision"),
  status: varchar("status", { length: 20 }).notNull().default('pending'), // pending, approved, declined, issued
  creatorId: varchar("creator_id").notNull(),
  currentVersion: integer("current_version").notNull().default(1),
  shareWithDepartments: boolean("share_with_departments").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const documentsRelations = relations(documents, ({ one, many }) => ({
  creator: one(users, {
    fields: [documents.creatorId],
    references: [users.id],
  }),
  versions: many(documentVersions),
  activityLogs: many(activityLogs),
  notifications: many(notifications),
}));

export type Document = typeof documents.$inferSelect;
export type InsertDocument = typeof documents.$inferInsert;

export const insertDocumentSchema = createInsertSchema(documents, {
  docName: z.string().min(1, "Document name is required"),
  docNumber: z.string().min(1, "Document number is required"),
  preparerName: z.string().min(1, "Preparer name is required"),
  revisionNumber: z.number().min(0),
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  currentVersion: true,
  status: true,
  dateOfIssue: true,
});

// Document Versions table
export const documentVersions = pgTable("document_versions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  documentId: varchar("document_id").notNull(),
  versionNumber: integer("version_number").notNull(),
  filePath: varchar("file_path", { length: 500 }).notNull(),
  fileName: varchar("file_name", { length: 255 }).notNull(),
  fileType: varchar("file_type", { length: 255 }).notNull(),
  controlCopyNumber: varchar("control_copy_number", { length: 100 }),
  printedDate: timestamp("printed_date"),
  issuedById: varchar("issued_by_id"),
  pdfPath: varchar("pdf_path", { length: 500 }),
  headerInfo: text("header_info"),
  footerInfo: text("footer_info"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const documentVersionsRelations = relations(documentVersions, ({ one }) => ({
  document: one(documents, {
    fields: [documentVersions.documentId],
    references: [documents.id],
  }),
  issuedBy: one(users, {
    fields: [documentVersions.issuedById],
    references: [users.id],
  }),
}));

export type DocumentVersion = typeof documentVersions.$inferSelect;
export type InsertDocumentVersion = typeof documentVersions.$inferInsert;

// Activity Logs table
export const activityLogs = pgTable("activity_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  documentId: varchar("document_id").notNull(),
  userId: varchar("user_id").notNull(),
  action: varchar("action", { length: 100 }).notNull(), // created, submitted, approved, declined, issued
  remarks: text("remarks"),
  previousStatus: varchar("previous_status", { length: 20 }),
  newStatus: varchar("new_status", { length: 20 }),
  createdAt: timestamp("created_at").defaultNow(),
});

export const activityLogsRelations = relations(activityLogs, ({ one }) => ({
  document: one(documents, {
    fields: [activityLogs.documentId],
    references: [documents.id],
  }),
  user: one(users, {
    fields: [activityLogs.userId],
    references: [users.id],
  }),
}));

export type ActivityLog = typeof activityLogs.$inferSelect;
export type InsertActivityLog = typeof activityLogs.$inferInsert;

// Notifications table
export const notifications = pgTable("notifications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  documentId: varchar("document_id").notNull(),
  message: text("message").notNull(),
  isRead: boolean("is_read").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(users, {
    fields: [notifications.userId],
    references: [users.id],
  }),
  document: one(documents, {
    fields: [notifications.documentId],
    references: [documents.id],
  }),
}));

export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = typeof notifications.$inferInsert;
