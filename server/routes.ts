import type { Express, Request } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./localAuth";
import multer from "multer";
import path from "path";
import fs from "fs";
import mammoth from "mammoth";

// Configure multer for file uploads
const uploadDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storageEngine = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadDir);
  },
  filename: (_req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + "-" + file.originalname);
  },
});

const upload = multer({ 
  storage: storageEngine,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB limit
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const user = req.user;
      if (!user) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      res.json({
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
      });
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Document routes
  app.post("/api/documents", isAuthenticated, upload.single("file"), async (req: any, res) => {
    try {
      const userId = req.user.id;
      const user = await storage.getUser(userId);

      if (!user || user.role !== "creator") {
        return res.status(403).json({ message: "Only creators can create documents" });
      }

      if (!req.file) {
        return res.status(400).json({ message: "File is required" });
      }

      // Validate file type - only allow .docx files
      const allowedMimeTypes = [
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      ];
      const fileExtension = path.extname(req.file.originalname).toLowerCase();
      
      // Check MIME type and extension
      if (!allowedMimeTypes.includes(req.file.mimetype) || fileExtension !== '.docx') {
        fs.unlinkSync(req.file.path);
        return res.status(400).json({ message: "Only .docx files are allowed. Both the file type and extension must be .docx" });
      }

      // Verify file signature (DOCX files are ZIP files starting with PK header)
      const fileBuffer = fs.readFileSync(req.file.path);
      const isPKSignature = fileBuffer[0] === 0x50 && fileBuffer[1] === 0x4B;
      
      if (!isPKSignature) {
        fs.unlinkSync(req.file.path);
        return res.status(400).json({ message: "Invalid .docx file format. File signature verification failed" });
      }

      // Additional check: verify it contains Word document markers
      try {
        const fileContent = fileBuffer.toString('utf-8', 0, Math.min(fileBuffer.length, 1000));
        if (!fileContent.includes('word/') && !fileContent.includes('[Content_Types].xml')) {
          fs.unlinkSync(req.file.path);
          return res.status(400).json({ message: "Invalid .docx file. File does not appear to be a valid Word document" });
        }
      } catch (err) {
        // If we can't read as text, that's fine for binary ZIP data
      }

      const { docName, docNumber, revisionNumber, duePeriod, preparerName, reasonForRevision } = req.body;

      // Create document
      const document = await storage.createDocument({
        docName,
        docNumber,
        revisionNumber: parseInt(revisionNumber) || 0,
        duePeriod: duePeriod || null,
        preparerName,
        reasonForRevision: reasonForRevision || null,
        creatorId: userId,
        status: "pending",
      });

      // Create initial version
      await storage.createDocumentVersion({
        documentId: document.id,
        versionNumber: 1,
        filePath: req.file.path,
        fileName: req.file.originalname,
        fileType: req.file.mimetype,
      });

      // Create activity log
      await storage.createActivityLog({
        documentId: document.id,
        userId,
        action: "created",
        newStatus: "pending",
      });

      // Notify all approvers of new document pending review
      const approvers = await storage.getUsersByRole("approver");
      for (const approver of approvers) {
        await storage.createNotification({
          userId: approver.id,
          documentId: document.id,
          message: `New document "${docName}" submitted by ${preparerName} requires your review`,
        });
      }

      res.json(document);
    } catch (error: any) {
      console.error("Error creating document:", error);
      res.status(500).json({ message: error.message || "Failed to create document" });
    }
  });

  app.get("/api/documents/my", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const documents = await storage.getDocumentsByCreator(userId);
      res.json(documents);
    } catch (error) {
      console.error("Error fetching documents:", error);
      res.status(500).json({ message: "Failed to fetch documents" });
    }
  });

  app.get("/api/documents/pending-review", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const user = await storage.getUser(userId);

      if (!user || (user.role !== "approver" && user.role !== "issuer")) {
        return res.status(403).json({ message: "Access denied" });
      }

      const documents = user.role === "approver" 
        ? await storage.getPendingDocuments()
        : await storage.getAllDocuments();
      res.json(documents);
    } catch (error) {
      console.error("Error fetching documents:", error);
      res.status(500).json({ message: "Failed to fetch documents" });
    }
  });

  app.get("/api/documents/all", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const user = await storage.getUser(userId);

      if (!user || user.role !== "issuer") {
        return res.status(403).json({ message: "Only issuers can view all documents" });
      }

      const documents = await storage.getAllDocuments();
      res.json(documents);
    } catch (error) {
      console.error("Error fetching documents:", error);
      res.status(500).json({ message: "Failed to fetch documents" });
    }
  });

  app.post("/api/documents/:id/approve", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const user = await storage.getUser(userId);

      if (!user || user.role !== "approver") {
        return res.status(403).json({ message: "Only approvers can approve documents" });
      }

      const { id } = req.params;
      const { action, remarks, shareWithDepartments } = req.body;

      const document = await storage.getDocument(id);
      if (!document) {
        return res.status(404).json({ message: "Document not found" });
      }

      const newStatus = action === "approve" ? "approved" : "declined";
      const updatedDocument = await storage.updateDocumentStatus(
        id, 
        newStatus,
        shareWithDepartments
      );

      // Create activity log
      await storage.createActivityLog({
        documentId: id,
        userId,
        action,
        remarks: remarks || null,
        previousStatus: document.status,
        newStatus,
      });

      // Create notification for creator
      await storage.createNotification({
        userId: document.creatorId,
        documentId: id,
        message: `Your document "${document.docName}" has been ${newStatus}${remarks ? `: ${remarks}` : ''}`,
      });

      // If approved, notify all issuers
      if (action === "approve") {
        const issuers = await storage.getUsersByRole("issuer");
        for (const issuer of issuers) {
          await storage.createNotification({
            userId: issuer.id,
            documentId: id,
            message: `Document "${document.docName}" has been approved and is ready for issuance`,
          });
        }
      }

      res.json(updatedDocument);
    } catch (error: any) {
      console.error("Error approving document:", error);
      res.status(500).json({ message: error.message || "Failed to approve document" });
    }
  });

  app.post("/api/documents/:id/issue", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const user = await storage.getUser(userId);

      if (!user || user.role !== "issuer") {
        return res.status(403).json({ message: "Only issuers can issue documents" });
      }

      const { id } = req.params;
      const { action, remarks, headerInfo, footerInfo } = req.body;

      const document = await storage.getDocument(id);
      if (!document) {
        return res.status(404).json({ message: "Document not found" });
      }

      const newStatus = action === "issue" ? "issued" : "declined";
      const updatedDocument = await storage.updateDocumentStatus(id, newStatus);

      // If issuing, update the latest version with control copy info and metadata
      if (action === "issue") {
        const latestVersion = await storage.getLatestDocumentVersion(id);
        if (latestVersion) {
          const controlCopyNumber = `CC-${document.docNumber}-${Date.now()}`;
          
          // Update version with control copy, header/footer info
          await storage.updateDocumentVersion(latestVersion.id, {
            controlCopyNumber,
            issuedById: userId,
            printedDate: new Date(),
            headerInfo: headerInfo || `Document: ${document.docName} | Doc No: ${document.docNumber}`,
            footerInfo: footerInfo || `Issued by: ${user.firstName} ${user.lastName} | Control Copy: ${controlCopyNumber}`,
          });
        }
      }

      // Create activity log
      await storage.createActivityLog({
        documentId: id,
        userId,
        action,
        remarks: remarks || null,
        previousStatus: document.status,
        newStatus,
      });

      // Create notification for creator
      await storage.createNotification({
        userId: document.creatorId,
        documentId: id,
        message: `Your document "${document.docName}" has been ${newStatus}${remarks ? `: ${remarks}` : ''}`,
      });

      res.json(updatedDocument);
    } catch (error: any) {
      console.error("Error issuing document:", error);
      res.status(500).json({ message: error.message || "Failed to issue document" });
    }
  });

  // Document file and activity routes
  app.get("/api/documents/:id/file", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const document = await storage.getDocument(id);
      
      if (!document) {
        return res.status(404).json({ message: "Document not found" });
      }

      const latestVersion = await storage.getLatestDocumentVersion(id);
      if (!latestVersion) {
        return res.status(404).json({ message: "Document file not found" });
      }

      if (!fs.existsSync(latestVersion.filePath)) {
        return res.status(404).json({ message: "File not found on disk" });
      }

      res.setHeader('Content-Type', latestVersion.fileType);
      res.setHeader('Content-Disposition', `inline; filename="${latestVersion.fileName}"`);
      fs.createReadStream(latestVersion.filePath).pipe(res);
    } catch (error) {
      console.error("Error serving document file:", error);
      res.status(500).json({ message: "Failed to serve document file" });
    }
  });

  app.get("/api/documents/:id/activity", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const activityLogs = await storage.getDocumentActivityLogs(id);
      res.json(activityLogs);
    } catch (error) {
      console.error("Error fetching activity logs:", error);
      res.status(500).json({ message: "Failed to fetch activity logs" });
    }
  });

  app.get("/api/documents/:id/html", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const document = await storage.getDocument(id);
      
      if (!document) {
        return res.status(404).json({ message: "Document not found" });
      }

      const latestVersion = await storage.getLatestDocumentVersion(id);
      if (!latestVersion) {
        return res.status(404).json({ message: "Document file not found" });
      }

      if (!fs.existsSync(latestVersion.filePath)) {
        return res.status(404).json({ message: "File not found on disk" });
      }

      // Convert DOCX to HTML using mammoth
      const result = await mammoth.convertToHtml({ path: latestVersion.filePath });
      const html = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; padding: 20px; max-width: 800px; margin: 0 auto; }
            h1, h2, h3, h4, h5, h6 { margin-top: 24px; margin-bottom: 16px; font-weight: 600; }
            p { margin-bottom: 16px; }
            img { max-width: 100%; height: auto; }
            table { border-collapse: collapse; width: 100%; margin: 16px 0; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            th { background-color: #f2f2f2; }
          </style>
        </head>
        <body>
          ${result.value}
        </body>
        </html>
      `;

      res.setHeader('Content-Type', 'text/html');
      res.send(html);
    } catch (error) {
      console.error("Error converting document to HTML:", error);
      res.status(500).json({ message: "Failed to convert document to HTML" });
    }
  });

  app.get("/api/documents/:id/pdf", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const document = await storage.getDocument(id);
      
      if (!document) {
        return res.status(404).json({ message: "Document not found" });
      }

      const latestVersion = await storage.getLatestDocumentVersion(id);
      if (!latestVersion) {
        return res.status(404).json({ message: "Document file not found" });
      }

      if (!fs.existsSync(latestVersion.filePath)) {
        return res.status(404).json({ message: "File not found on disk" });
      }

      const pdfPath = latestVersion.filePath.replace('.docx', '.pdf');
      
      const docxPdf = await import('docx-pdf');
      await new Promise((resolve, reject) => {
        docxPdf.default(latestVersion.filePath, pdfPath, (err: any) => {
          if (err) reject(err);
          else resolve(null);
        });
      });

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${document.docName}.pdf"`);
      
      const fileStream = fs.createReadStream(pdfPath);
      fileStream.pipe(res);
      
      fileStream.on('end', () => {
        if (fs.existsSync(pdfPath)) {
          fs.unlinkSync(pdfPath);
        }
      });
    } catch (error) {
      console.error("Error converting document to PDF:", error);
      res.status(500).json({ message: "Failed to convert document to PDF" });
    }
  });

  // Notification routes
  app.get("/api/notifications", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const notifications = await storage.getUserNotifications(userId);
      res.json(notifications);
    } catch (error) {
      console.error("Error fetching notifications:", error);
      res.status(500).json({ message: "Failed to fetch notifications" });
    }
  });

  app.patch("/api/notifications/:id/read", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const { id } = req.params;
      
      // Verify the notification belongs to the user
      const notifications = await storage.getUserNotifications(userId);
      const notification = notifications.find(n => n.id === id);
      
      if (!notification) {
        return res.status(404).json({ message: "Notification not found or access denied" });
      }
      
      await storage.markNotificationAsRead(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error marking notification as read:", error);
      res.status(500).json({ message: "Failed to mark notification as read" });
    }
  });

  // Reminder system - Check for upcoming due dates
  app.get("/api/check-reminders", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const user = await storage.getUser(userId);

      if (!user || user.role !== "issuer") {
        return res.status(403).json({ message: "Only issuers can check reminders" });
      }

      const allDocuments = await storage.getAllDocuments();
      const today = new Date();
      const reminderThresholdDays = 30; // Notify 30 days before due date
      let remindersCreated = 0;

      for (const document of allDocuments) {
        if (document.duePeriod && document.status === "issued") {
          // Parse due period (assuming format like "30 days", "60 days", etc.)
          const daysMatch = document.duePeriod.match(/(\d+)\s*days?/i);
          if (daysMatch && document.dateOfIssue) {
            const dueDays = parseInt(daysMatch[1]);
            const issueDate = new Date(document.dateOfIssue);
            const dueDate = new Date(issueDate);
            dueDate.setDate(dueDate.getDate() + dueDays);
            
            const daysUntilDue = Math.floor((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
            
            // Create reminder if within threshold
            if (daysUntilDue > 0 && daysUntilDue <= reminderThresholdDays) {
              // Notify creator to prepare revision
              await storage.createNotification({
                userId: document.creatorId,
                documentId: document.id,
                message: `Reminder: Document "${document.docName}" is due for revision in ${daysUntilDue} days`,
              });
              
              // Notify all issuers
              const issuers = await storage.getUsersByRole("issuer");
              for (const issuer of issuers) {
                await storage.createNotification({
                  userId: issuer.id,
                  documentId: document.id,
                  message: `Reminder: Document "${document.docName}" will need revision in ${daysUntilDue} days`,
                });
              }
              remindersCreated++;
            }
          }
        }
      }

      res.json({ message: `Created ${remindersCreated} reminders`, count: remindersCreated });
    } catch (error) {
      console.error("Error checking reminders:", error);
      res.status(500).json({ message: "Failed to check reminders" });
    }
  });

  // Activity log routes
  app.get("/api/activity-logs", isAuthenticated, async (_req: any, res) => {
    try {
      const logs = await storage.getActivityLogs();
      
      // Enrich logs with user and document details
      const enrichedLogs = await Promise.all(
        logs.map(async (log) => {
          const user = await storage.getUser(log.userId);
          const document = await storage.getDocument(log.documentId);
          return {
            ...log,
            user: user ? {
              email: user.email,
              firstName: user.firstName,
              lastName: user.lastName,
            } : null,
            document: document ? {
              docName: document.docName,
              docNumber: document.docNumber,
            } : null,
          };
        })
      );
      
      res.json(enrichedLogs);
    } catch (error) {
      console.error("Error fetching activity logs:", error);
      res.status(500).json({ message: "Failed to fetch activity logs" });
    }
  });

  app.get("/api/activity-logs/export", isAuthenticated, async (_req: any, res) => {
    try {
      const logs = await storage.getActivityLogs();
      
      // Enrich logs with user and document details
      const enrichedLogs = await Promise.all(
        logs.map(async (log) => {
          const user = await storage.getUser(log.userId);
          const document = await storage.getDocument(log.documentId);
          return {
            ...log,
            user,
            document,
          };
        })
      );
      
      // Create CSV with actual data
      const csv = [
        ["Timestamp", "Document Name", "Doc Number", "User Email", "User Name", "Action", "Status Change", "Remarks"].join(","),
        ...enrichedLogs.map((log) => 
          [
            log.createdAt?.toISOString() || "",
            `"${log.document?.docName || 'N/A'}"`,
            `"${log.document?.docNumber || 'N/A'}"`,
            `"${log.user?.email || 'N/A'}"`,
            `"${log.user?.firstName && log.user?.lastName ? `${log.user.firstName} ${log.user.lastName}` : 'N/A'}"`,
            log.action,
            log.previousStatus && log.newStatus ? `"${log.previousStatus} → ${log.newStatus}"` : "",
            `"${log.remarks || ""}"`,
          ].join(",")
        ),
      ].join("\n");

      res.setHeader("Content-Type", "text/csv");
      res.setHeader("Content-Disposition", "attachment; filename=activity-log.csv");
      res.send(csv);
    } catch (error) {
      console.error("Error exporting activity logs:", error);
      res.status(500).json({ message: "Failed to export activity logs" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
