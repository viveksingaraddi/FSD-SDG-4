/**
 * Deterministic, idempotent seed script for local development and testing.
 * ZERO REAL PII: The single platform account is the designated super admin.
 * Never store or reuse production credentials in seed data.
 */

import { PrismaClient } from '@prisma/client';

/**
 * Argon2id hash for the platform super admin password: "Password@123"
 * (satisfies 12+ chars, uppercase, lowercase, digit, symbol).
 * Parameters match src/shared/security/password.ts DEFAULT_ARGON2_OPTIONS.
 */
const SUPER_ADMIN_PASSWORD_HASH =
  '$argon2id$v=19$m=65536,t=3,p=4$04xMmHhIJdjbnlZ4n82CyA$X0hb6BzCaaxiFet45rXNOY0sCeqALZ0fIsBJA/xBMhs';

// Deterministic UUID for the idempotent super admin account
const IDS = {
  superAdmin: '00000000-0000-4000-8000-000000000001',
} as const;

export async function seedDatabase(db: PrismaClient): Promise<void> {
  // 1. Platform Super Admin (schoolId = null) — the ONLY account in the platform.
  await db.user.upsert({
    where: { id: IDS.superAdmin },
    update: {
      passwordHash: SUPER_ADMIN_PASSWORD_HASH,
      status: 'ACTIVE',
    },
    create: {
      id: IDS.superAdmin,
      schoolId: null,
      email: 'viveksingaraddi@gmail.com',
      passwordHash: SUPER_ADMIN_PASSWORD_HASH,
      role: 'SUPER_ADMIN',
      status: 'ACTIVE',
    },
  });
}

async function main(): Promise<void> {
  const client = new PrismaClient();
  try {
    await seedDatabase(client);
    process.stdout.write(
      '✅ Seed completed: single super admin account (viveksingaraddi@gmail.com) ensured.\n',
    );
  } finally {
    await client.$disconnect();
  }
}

const isDirectExecution =
  typeof process !== 'undefined' &&
  Array.isArray(process.argv) &&
  process.argv[1]?.endsWith('seed.ts');

if (isDirectExecution) {
  main().catch((err: unknown) => {
    console.error('❌ Seed failed:', err);
    process.exit(1);
  });
}
