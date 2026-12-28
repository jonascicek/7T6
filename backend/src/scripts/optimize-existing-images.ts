import fs from 'fs'
import path from 'path'
import { optimizeUploadedImage } from '../upload'

const uploadsDir = path.join(__dirname, '..', '..', 'uploads')
const backupsDir = path.join(uploadsDir, '.originals')
const allowedExtensions = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif'])

async function main() {
  if (!fs.existsSync(uploadsDir)) {
    console.log(`Upload-Verzeichnis nicht gefunden: ${uploadsDir}`)
    return
  }

  fs.mkdirSync(backupsDir, { recursive: true })

  const files = fs.readdirSync(uploadsDir, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .filter((entry) => allowedExtensions.has(path.extname(entry.name).toLowerCase()))

  let optimized = 0
  let skipped = 0
  let savedBytes = 0

  for (const entry of files) {
    const filePath = path.join(uploadsDir, entry.name)
    try {
      const backupPath = path.join(backupsDir, entry.name)
      if (!fs.existsSync(backupPath)) {
        fs.copyFileSync(filePath, backupPath)
      }

      const result = await optimizeUploadedImage(filePath)
      if (result.bytesSaved > 0) {
        optimized += 1
        savedBytes += result.bytesSaved
        console.log(`${entry.name}: ${result.width}x${result.height}, ${result.bytesSaved} Bytes kleiner`)
      } else {
        skipped += 1
      }
    } catch (error) {
      console.error(`Fehler bei ${entry.name}:`, error instanceof Error ? error.message : error)
    }
  }

  console.log(`Fertig: ${optimized} optimiert, ${skipped} übersprungen, ${savedBytes} Bytes gespart`)
}

void main()
