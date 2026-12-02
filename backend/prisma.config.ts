import 'dotenv/config'
import { defineConfig } from 'prisma/config'
import { resolveDatabaseUrl } from './src/database-url'

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: process.env.DATABASE_URL ? { url: resolveDatabaseUrl(process.env.DATABASE_URL) } : undefined,
})
