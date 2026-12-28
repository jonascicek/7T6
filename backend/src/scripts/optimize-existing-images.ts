import fs from 'fs'
import path from 'path'
import { optimizeUploadedImage, validateUploadedFile } from '../upload'

const uploadsDir = path.join(__dirname, '..', '..', 'uploads')
const backupsDir = path.join(uploadsDir, '.originals')
const allowedExtensions = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif'])

async function main() {
  if (!fs.existsSync(uploadsDir)) {
    throw new Error(`Upload-Verzeichnis nicht gefunden: ${uploadsDir}`)
  }

  fs.mkdirSync(backupsDir, { recursive: true })

  const files = fs.readdirSync(uploadsDir, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .filter((entry) => allowedExtensions.has(path.extname(entry.name).toLowerCase()))

  let optimized = 0
  let skipped = 0
  let savedBytes = 0
  let errors = 0

  for (const entry of files) {
    const filePath = path.join(uploadsDir, entry.name)
    try {
      const backupPath = path.join(backupsDir, entry.name)
      if (fs.existsSync(backupPath)) {
        console.error(`Übersprungen: Backup für ${entry.name} existiert bereits; bitte Datei und Backup prüfen.`)
        errors += 1
        continue
      }

      const validation = await validateUploadedFile(filePath, entry.name)
      if (!validation.valid) throw new Error(validation.error)
      fs.copyFileSync(filePath, backupPath, fs.constants.COPYFILE_EXCL)
      const result = await optimizeUploadedImage(filePath)
      if (result.bytesSaved > 0) {
        optimized += 1
        savedBytes += result.bytesSaved
        console.log(`${entry.name}: ${result.width}x${result.height}, ${result.bytesSaved} Bytes kleiner`)
      } else {
        skipped += 1
      }
    } catch (error) {
      errors += 1
      console.error(`Fehler bei ${entry.name}:`, error instanceof Error ? error.message : error)
    }
  }

  console.log(`Fertig: ${optimized} optimiert, ${skipped} unverändert, ${errors} Fehler, ${savedBytes} Bytes gespart`)
  if (errors > 0) process.exitCode = 1
}

void main().catch((error: unknown) => {
  console.error('Bildoptimierung fehlgeschlagen:', error)
  process.exitCode = 1
})
