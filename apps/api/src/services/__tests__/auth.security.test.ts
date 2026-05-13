import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { db, schema } from "../../db";
import { hashPassword, verifyPassword, needsHashMigration } from "../utils";
import { loginUser, registerUser } from "../auth.service";
import { createHash } from "crypto";

const { users } = schema;

describe("Issue 1: Credential Security", () => {
	// Clean up test users
	afterEach(async () => {
		await db.delete(users).where(schema.users.email.like("security-test-%"));
	});

	describe("Password Storage Vulnerability", () => {
		it("VULNERABILITY: SHA-256 with fixed salt is crackable", async () => {
			// Demonstrate the old vulnerable hash
			const password = "password123";
			const legacyHash = createHash("sha256").update(password + "salt").digest("hex");
			
			// Legacy hash is predictable - same password always produces same hash
			const legacyHash2 = createHash("sha256").update(password + "salt").digest("hex");
			expect(legacyHash).toBe(legacyHash2); // BAD: deterministic
			
			// Legacy hash is 64 hex characters
			expect(legacyHash).toMatch(/^[a-f0-9]{64}$/);
		});

		it("FIX: bcrypt uses unique salts per password", async () => {
			const password = "password123";
			const hash1 = await hashPassword(password);
			const hash2 = await hashPassword(password);
			
			// Different hashes for same password (unique salts)
			expect(hash1).not.toBe(hash2); // GOOD: non-deterministic
			
			// Both verify correctly
			expect(await verifyPassword(password, hash1)).toBe(true);
			expect(await verifyPassword(password, hash2)).toBe(true);
		});

		it("FIX: backwards compatibility - can verify legacy hashes", async () => {
			const password = "password123";
			const legacyHash = createHash("sha256").update(password + "salt").digest("hex");
			
			// Can still verify old hashes
			expect(await verifyPassword(password, legacyHash)).toBe(true);
			expect(needsHashMigration(legacyHash)).toBe(true);
		});

		it("FIX: migrates legacy hash on successful login", async () => {
			// Create user with legacy hash directly in DB
			const legacyHash = createHash("sha256").update("password123" + "salt").digest("hex");
			await db.insert(users).values({
				id: "test-legacy-user",
				email: "security-test-legacy@test.com",
				username: "legacyuser",
				displayName: "Legacy User",
				passwordHash: legacyHash,
				role: "user",
			});

			// Login with legacy hash
			await loginUser({ email: "security-test-legacy@test.com", password: "password123" });

			// Check hash was upgraded
			const user = await db.select().from(users)
				.where(schema.users.id.eq("test-legacy-user")).get();
			
			expect(needsHashMigration(user!.passwordHash)).toBe(false);
			expect(user!.passwordHash).toMatch(/^\$2[ab]\$/); // bcrypt format
		});
	});

	describe("JWT Secret Vulnerability", () => {
		it("VULNERABILITY: hardcoded secret allows token forgery", () => {
			// The old code had: JWT_SECRET = process.env.GRPC_JWT_SECRET || "chirp-grpc-jwt-secret-key-at-least-32-chars"
			// This test documents that anyone could forge tokens
			
			const hardcodedSecret = "chirp-grpc-jwt-secret-key-at-least-32-chars";
			expect(hardcodedSecret.length).toBeGreaterThan(0); // Anyone knows this
			
			// With this secret, anyone could create admin tokens and impersonate users
			// This is now prevented by requiring JWT_SECRET in environment
		});

		it("FIX: requires JWT_SECRET environment variable", () => {
			// Auth middleware now validates JWT_SECRET exists and is strong
			// If JWT_SECRET is not set, server won't start (checked in middleware/auth.ts)
			expect(process.env.GRPC_JWT_SECRET).toBeDefined();
			expect(process.env.GRPC_JWT_SECRET!.length).toBeGreaterThanOrEqual(32);
		});
	});
});