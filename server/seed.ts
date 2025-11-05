import { db, pool } from "./db";
import { users, documents, documentVersions, activityLogs, notifications, sessions } from "@shared/schema";
import bcrypt from "bcrypt";

async function seedDatabase() {
  try {
    console.log("🌱 Starting database seed...");

    console.log("🗑️  Clearing existing data...");
    await db.delete(notifications);
    await db.delete(activityLogs);
    await db.delete(documentVersions);
    await db.delete(documents);
    await db.delete(users);
    await db.delete(sessions);

    console.log("👥 Creating dummy users...");
    const hashedPasswords = {
      creator: await bcrypt.hash("creator123", 10),
      approver: await bcrypt.hash("approver123", 10),
      issuer: await bcrypt.hash("issuer123", 10),
    };

    await db.insert(users).values([
      {
        email: "creator@gmail.com",
        password: hashedPasswords.creator,
        firstName: "John",
        lastName: "Creator",
        role: "creator",
      },
      {
        email: "approver@gmail.com",
        password: hashedPasswords.approver,
        firstName: "Jane",
        lastName: "Approver",
        role: "approver",
      },
      {
        email: "issuer@gmail.com",
        password: hashedPasswords.issuer,
        firstName: "Bob",
        lastName: "Issuer",
        role: "issuer",
      },
    ]);

    console.log("✅ Database seeded successfully!");
    console.log("\nYou can now log in with:");
    console.log("  Creator  : creator@gmail.com / creator123");
    console.log("  Approver : approver@gmail.com / approver123");
    console.log("  Issuer   : issuer@gmail.com / issuer123");
    
    await pool.end();
  } catch (error) {
    console.error("❌ Error seeding database:", error);
    await pool.end();
    process.exit(1);
  }
}

seedDatabase();
