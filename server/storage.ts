import {
  type User,
  type UpsertUser,
  type Document,
  type InsertDocument,
  type DocumentVersion,
  type InsertDocumentVersion,
  type ActivityLog,
  type InsertActivityLog,
  type Notification,
  type InsertNotification,
} from "@shared/schema";
import * as fs from "fs";
import * as path from "path";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  getUsersByRole(role: string): Promise<User[]>;
  
  // Document operations
  createDocument(document: InsertDocument): Promise<Document>;
  getDocument(id: string): Promise<Document | undefined>;
  getDocumentsByCreator(creatorId: string): Promise<Document[]>;
  getPendingDocuments(): Promise<Document[]>;
  getApprovedDocuments(): Promise<Document[]>;
  getAllDocuments(): Promise<Document[]>;
  updateDocumentStatus(
    id: string, 
    status: string, 
    shareWithDepartments?: boolean
  ): Promise<Document>;
  
  // Document version operations
  createDocumentVersion(version: InsertDocumentVersion): Promise<DocumentVersion>;
  updateDocumentVersion(id: string, data: Partial<InsertDocumentVersion>): Promise<DocumentVersion>;
  getDocumentVersions(documentId: string): Promise<DocumentVersion[]>;
  getLatestDocumentVersion(documentId: string): Promise<DocumentVersion | undefined>;
  
  // Activity log operations
  createActivityLog(log: InsertActivityLog): Promise<ActivityLog>;
  getActivityLogs(): Promise<ActivityLog[]>;
  getDocumentActivityLogs(documentId: string): Promise<ActivityLog[]>;
  
  // Notification operations
  createNotification(notification: InsertNotification): Promise<Notification>;
  getUserNotifications(userId: string): Promise<Notification[]>;
  markNotificationAsRead(id: string): Promise<void>;
}

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

export class JSONStorage implements IStorage {
  private dataDir = path.join(process.cwd(), "data");
  private usersFile = path.join(this.dataDir, "users.json");
  private documentsFile = path.join(this.dataDir, "documents.json");
  private versionsFile = path.join(this.dataDir, "versions.json");
  private logsFile = path.join(this.dataDir, "logs.json");
  private notificationsFile = path.join(this.dataDir, "notifications.json");

  constructor() {
    if (!fs.existsSync(this.dataDir)) {
      fs.mkdirSync(this.dataDir, { recursive: true });
    }
    this.initializeFiles();
  }

  private initializeFiles() {
    if (!fs.existsSync(this.usersFile)) {
      fs.writeFileSync(this.usersFile, JSON.stringify([], null, 2));
    }
    if (!fs.existsSync(this.documentsFile)) {
      fs.writeFileSync(this.documentsFile, JSON.stringify([], null, 2));
    }
    if (!fs.existsSync(this.versionsFile)) {
      fs.writeFileSync(this.versionsFile, JSON.stringify([], null, 2));
    }
    if (!fs.existsSync(this.logsFile)) {
      fs.writeFileSync(this.logsFile, JSON.stringify([], null, 2));
    }
    if (!fs.existsSync(this.notificationsFile)) {
      fs.writeFileSync(this.notificationsFile, JSON.stringify([], null, 2));
    }
  }

  private readJSON<T>(filePath: string): T[] {
    const data = fs.readFileSync(filePath, "utf-8");
    return JSON.parse(data);
  }

  private writeJSON<T>(filePath: string, data: T[]) {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
  }

  async getUser(id: string): Promise<User | undefined> {
    const users = this.readJSON<User>(this.usersFile);
    return users.find((u) => u.id === id);
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const users = this.readJSON<User>(this.usersFile);
    return users.find((u) => u.email === email);
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const users = this.readJSON<User>(this.usersFile);
    const existingIndex = users.findIndex((u) => u.id === userData.id || u.email === userData.email);
    
    const now = new Date();
    const user: User = {
      id: userData.id || generateId(),
      email: userData.email,
      password: userData.password,
      firstName: userData.firstName || null,
      lastName: userData.lastName || null,
      profileImageUrl: userData.profileImageUrl || null,
      role: userData.role || "creator",
      createdAt: existingIndex >= 0 ? users[existingIndex].createdAt : now,
      updatedAt: now,
    };

    if (existingIndex >= 0) {
      users[existingIndex] = user;
    } else {
      users.push(user);
    }

    this.writeJSON(this.usersFile, users);
    return user;
  }

  async getUsersByRole(role: string): Promise<User[]> {
    const users = this.readJSON<User>(this.usersFile);
    return users.filter((u) => u.role === role);
  }

  async createDocument(document: InsertDocument): Promise<Document> {
    const documents = this.readJSON<Document>(this.documentsFile);
    const now = new Date();
    const doc: Document = {
      id: generateId(),
      docName: document.docName,
      docNumber: document.docNumber,
      preparerName: document.preparerName,
      revisionNumber: document.revisionNumber || 0,
      duePeriod: document.duePeriod || null,
      reasonForRevision: document.reasonForRevision || null,
      creatorId: document.creatorId,
      status: "pending",
      currentVersion: 1,
      shareWithDepartments: document.shareWithDepartments ?? null,
      dateOfIssue: null,
      createdAt: now,
      updatedAt: now,
    };

    documents.push(doc);
    this.writeJSON(this.documentsFile, documents);
    return doc;
  }

  async getDocument(id: string): Promise<Document | undefined> {
    const documents = this.readJSON<Document>(this.documentsFile);
    return documents.find((d) => d.id === id);
  }

  async getDocumentsByCreator(creatorId: string): Promise<Document[]> {
    const documents = this.readJSON<Document>(this.documentsFile);
    return documents
      .filter((d) => d.creatorId === creatorId)
      .sort((a, b) => new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime());
  }

  async getPendingDocuments(): Promise<Document[]> {
    const documents = this.readJSON<Document>(this.documentsFile);
    return documents
      .filter((d) => d.status === "pending")
      .sort((a, b) => new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime());
  }

  async getApprovedDocuments(): Promise<Document[]> {
    const documents = this.readJSON<Document>(this.documentsFile);
    return documents
      .filter((d) => d.status === "approved")
      .sort((a, b) => new Date(b.updatedAt!).getTime() - new Date(a.updatedAt!).getTime());
  }

  async getAllDocuments(): Promise<Document[]> {
    const documents = this.readJSON<Document>(this.documentsFile);
    return documents.sort((a, b) => new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime());
  }

  async updateDocumentStatus(
    id: string,
    status: string,
    shareWithDepartments?: boolean
  ): Promise<Document> {
    const documents = this.readJSON<Document>(this.documentsFile);
    const docIndex = documents.findIndex((d) => d.id === id);
    
    if (docIndex === -1) {
      throw new Error("Document not found");
    }

    documents[docIndex].status = status;
    documents[docIndex].updatedAt = new Date();
    
    if (shareWithDepartments !== undefined) {
      documents[docIndex].shareWithDepartments = shareWithDepartments;
    }
    
    if (status === "issued") {
      documents[docIndex].dateOfIssue = new Date();
    }

    this.writeJSON(this.documentsFile, documents);
    return documents[docIndex];
  }

  async createDocumentVersion(version: InsertDocumentVersion): Promise<DocumentVersion> {
    const versions = this.readJSON<DocumentVersion>(this.versionsFile);
    const now = new Date();
    const docVersion: DocumentVersion = {
      id: generateId(),
      documentId: version.documentId,
      versionNumber: version.versionNumber,
      filePath: version.filePath,
      fileName: version.fileName,
      fileType: version.fileType,
      controlCopyNumber: version.controlCopyNumber || null,
      printedDate: version.printedDate || null,
      issuedById: version.issuedById || null,
      pdfPath: version.pdfPath || null,
      headerInfo: version.headerInfo || null,
      footerInfo: version.footerInfo || null,
      createdAt: now,
    };

    versions.push(docVersion);
    this.writeJSON(this.versionsFile, versions);
    return docVersion;
  }

  async updateDocumentVersion(id: string, data: Partial<InsertDocumentVersion>): Promise<DocumentVersion> {
    const versions = this.readJSON<DocumentVersion>(this.versionsFile);
    const versionIndex = versions.findIndex((v) => v.id === id);
    
    if (versionIndex === -1) {
      throw new Error("Document version not found");
    }

    versions[versionIndex] = { ...versions[versionIndex], ...data };
    this.writeJSON(this.versionsFile, versions);
    return versions[versionIndex];
  }

  async getDocumentVersions(documentId: string): Promise<DocumentVersion[]> {
    const versions = this.readJSON<DocumentVersion>(this.versionsFile);
    return versions
      .filter((v) => v.documentId === documentId)
      .sort((a, b) => b.versionNumber - a.versionNumber);
  }

  async getLatestDocumentVersion(documentId: string): Promise<DocumentVersion | undefined> {
    const versions = await this.getDocumentVersions(documentId);
    return versions[0];
  }

  async createActivityLog(log: InsertActivityLog): Promise<ActivityLog> {
    const logs = this.readJSON<ActivityLog>(this.logsFile);
    const now = new Date();
    const activityLog: ActivityLog = {
      id: generateId(),
      documentId: log.documentId,
      userId: log.userId,
      action: log.action,
      remarks: log.remarks || null,
      previousStatus: log.previousStatus || null,
      newStatus: log.newStatus || null,
      createdAt: now,
    };

    logs.push(activityLog);
    this.writeJSON(this.logsFile, logs);
    return activityLog;
  }

  async getActivityLogs(): Promise<ActivityLog[]> {
    const logs = this.readJSON<ActivityLog>(this.logsFile);
    return logs.sort((a, b) => new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime());
  }

  async getDocumentActivityLogs(documentId: string): Promise<ActivityLog[]> {
    const logs = this.readJSON<ActivityLog>(this.logsFile);
    return logs
      .filter((l) => l.documentId === documentId)
      .sort((a, b) => new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime());
  }

  async createNotification(notification: InsertNotification): Promise<Notification> {
    const notifications = this.readJSON<Notification>(this.notificationsFile);
    const now = new Date();
    const notif: Notification = {
      id: generateId(),
      ...notification,
      isRead: false,
      createdAt: now,
    };

    notifications.push(notif);
    this.writeJSON(this.notificationsFile, notifications);
    return notif;
  }

  async getUserNotifications(userId: string): Promise<Notification[]> {
    const notifications = this.readJSON<Notification>(this.notificationsFile);
    return notifications
      .filter((n) => n.userId === userId)
      .sort((a, b) => new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime());
  }

  async markNotificationAsRead(id: string): Promise<void> {
    const notifications = this.readJSON<Notification>(this.notificationsFile);
    const notifIndex = notifications.findIndex((n) => n.id === id);
    
    if (notifIndex >= 0) {
      notifications[notifIndex].isRead = true;
      this.writeJSON(this.notificationsFile, notifications);
    }
  }
}

export const storage = new JSONStorage();
