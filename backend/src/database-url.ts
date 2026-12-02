import path from 'path'

export function resolveDatabaseUrl(url: string): string {
  if (!url.startsWith('file:')) {
    throw new Error('DATABASE_URL must be a SQLite file: URL')
  }
  const filename = url.slice(5)
  if (!filename) throw new Error('DATABASE_URL must specify a database file')
  return `file:${path.resolve(__dirname, '..', 'prisma', filename)}`
}
