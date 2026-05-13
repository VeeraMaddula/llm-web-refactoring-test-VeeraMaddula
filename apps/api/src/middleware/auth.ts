import type { GrpcSessionPayload } from "@chirp/shared-types";
import jwt from "jsonwebtoken";

const JWT_SECRET_RAW = process.env.GRPC_JWT_SECRET;

if (!JWT_SECRET_RAW || JWT_SECRET_RAW.length < 32) {
	throw new Error(
		"CRITICAL: GRPC_JWT_SECRET must be set and at least 32 characters. " +
			"Generate: openssl rand -base64 32",
	);
}

const JWT_SECRET: string = JWT_SECRET_RAW;

export interface AuthContext {
	userId: string;
	username: string;
	role: "user" | "admin" | "moderator";
}

export function validateSessionToken(token: string): AuthContext {
	try {
		const decoded = jwt.verify(token, JWT_SECRET) as GrpcSessionPayload;
		return {
			userId: decoded.userId,
			username: decoded.username,
			role: decoded.role,
		};
	} catch (_error) {
		throw new Error("Invalid or expired session token");
	}
}

export function createSessionToken(
	context: AuthContext,
	expiresInSeconds: number = 7 * 24 * 60 * 60,
): string {
	return jwt.sign(
		{
			userId: context.userId,
			username: context.username,
			role: context.role,
		},
		JWT_SECRET,
		{ expiresIn: expiresInSeconds },
	);
}

export function requireAuth(token: string | undefined): AuthContext {
	if (!token) {
		throw new Error("Authentication required");
	}
	return validateSessionToken(token);
}

export function requireAdmin(context: AuthContext): void {
	if (context.role !== "admin" && context.role !== "moderator") {
		throw new Error("Admin access required");
	}
}

export function requireSuperAdmin(context: AuthContext): void {
	if (context.role !== "admin") {
		throw new Error("Super admin access required");
	}
}

export { JWT_SECRET };
