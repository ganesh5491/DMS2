import { storage } from "./storage";
import * as bcrypt from "bcrypt";

export async function initializeUsers() {
  const demoUsers = [
    {
      email: "creator@gmail.com",
      password: "creator123",
      firstName: "Creator",
      lastName: "User",
      role: "creator",
    },
    {
      email: "approver@gmail.com",
      password: "approver123",
      firstName: "Approver",
      lastName: "User",
      role: "approver",
    },
    {
      email: "issuer@gmail.com",
      password: "issuer123",
      firstName: "Issuer",
      lastName: "User",
      role: "issuer",
    },
  ];

  for (const user of demoUsers) {
    const existing = await storage.getUserByEmail(user.email);
    if (!existing) {
      const hashedPassword = await bcrypt.hash(user.password, 10);
      await storage.upsertUser({
        ...user,
        password: hashedPassword,
      });
      console.log(`Created demo user: ${user.email}`);
    }
  }
}
