// @ts-nocheck
// Prisma not yet configured — using in-memory mock until database is set up
const globalForPrisma = globalThis as unknown as { prisma: any }
const mock = {
  user: {
    upsert: async () => ({ id: 'mock' }),
    update: async () => ({ id: 'mock' }),
    findUnique: async () => null,
    create: async () => ({ id: 'mock' }),
  },
  subscription: {
    upsert: async () => ({ id: 'mock' }),
    updateMany: async () => ({ count: 0 }),
    findFirst: async () => null,
  },
}
export const prisma = globalForPrisma.prisma ?? (globalForPrisma.prisma = mock)
