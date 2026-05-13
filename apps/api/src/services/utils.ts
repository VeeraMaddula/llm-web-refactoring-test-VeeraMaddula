import { createHash } from "crypto";
import bcrypt from "bcrypt";

/**
 * Generate a simple ID
 */
export function generateId(): string {
	return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

/**
 * Hash password using bcrypt (production-grade)
 */
export async function hashPassword(password: string): Promise<string> {
	const saltRounds = 10;
	return bcrypt.hash(password, saltRounds);
}

/**
 * Legacy SHA-256 hash (VULNERABLE - kept for migration only)
 */
async function legacySHA256Hash(password: string): Promise<string> {
	const hash = createHash("sha256");
	hash.update(password + "salt");
	return hash.digest("hex");
}

/**
 * Detect if hash is legacy SHA-256 (64 hex chars) or bcrypt (starts with $2b$)
 */
function isLegacyHash(hash: string): boolean {
	return /^[a-f0-9]{64}$/.test(hash);
}

/**
 * Verify password against hash (supports both legacy and bcrypt)
 */
export async function verifyPassword(password: string, hashedPassword: string): Promise<boolean> {
	if (isLegacyHash(hashedPassword)) {
		const legacyHash = await legacySHA256Hash(password);
		return legacyHash === hashedPassword;
	}
	return bcrypt.compare(password, hashedPassword);
}

/**
 * Check if hash needs migration
 */
export function needsHashMigration(hash: string): boolean {
	return isLegacyHash(hash);
}

/**
 * Convert Date to protobuf Timestamp
 */
export function toProtoTimestamp(date: Date): { seconds: bigint; nanos: number } {
	const ms = date.getTime();
	return {
		seconds: BigInt(Math.floor(ms / 1000)),
		nanos: (ms % 1000) * 1000000,
	};
}

/**
 * Convert protobuf Timestamp to Date
 */
export function fromProtoTimestamp(timestamp: { seconds: bigint; nanos: number }): Date {
	return new Date(Number(timestamp.seconds) * 1000 + timestamp.nanos / 1000000);
}