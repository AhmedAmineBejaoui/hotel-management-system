import type { User } from "@shared/schema";

export type PublicUser = Pick<User, "id" | "username">;

export function publicUser(user: PublicUser): PublicUser {
  return { id: user.id, username: user.username };
}

export function requireSessionSecret(secret: string | undefined): string {
  if (!secret || secret.trim().length < 32) {
    throw new Error("SESSION_SECRET must contain at least 32 characters");
  }
  return secret;
}

export function sessionDatabaseConfig(connectionString: string | undefined) {
  if (!connectionString) throw new Error("DATABASE_URL is required");
  try {
    const url = new URL(connectionString);
    if (!["postgres:", "postgresql:"].includes(url.protocol) || !url.username ||
        !url.hostname || url.pathname.length < 2) {
      throw new Error("Invalid database connection configuration");
    }
    const host = url.hostname.replace(/^\[|\]$/g, "");
    const local = ["localhost", "127.0.0.1", "::1"].includes(host);
    return {
      user: decodeURIComponent(url.username),
      password: decodeURIComponent(url.password),
      host,
      port: Number(url.port || "5432"),
      database: decodeURIComponent(url.pathname.slice(1)),
      ssl: local ? false as const : { rejectUnauthorized: true },
    };
  } catch {
    // Do not expose the original URL or parsed credentials in errors.
    throw new Error("DATABASE_URL must be a valid PostgreSQL URL with an explicit user and database");
  }
}

// Authentication is a prerequisite for business endpoints, not a role check.
import type { Request, Response, NextFunction } from "express";

export function requireBusinessSession(req: Request, res: Response, next: NextFunction) {
  if (typeof req.isAuthenticated !== "function" || !req.isAuthenticated()) {
    res.status(401).json({ message: "Authentication required" });
    return;
  }
  next();
}
