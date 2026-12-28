import multer from 'multer'
import path from 'path'
import fs from 'fs'
import { fileTypeFromFile } from 'file-type'
import sharp from 'sharp'

const uploadsDir = path.join(__dirname, '..', 'uploads')
export const MAX_IMAGE_SIZE = 45 * 1024 * 1024
export const MAX_IMAGE_DIMENSION = 2000
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true })

export const storage = multer.diskStorage({
  destination: function (_req, _file, cb) {
    cb(null, uploadsDir)
  },
  filename: function (_req, file, cb) {
    const safeOriginal = path.basename(file.originalname)
    const ext = path.extname(safeOriginal).toLowerCase() || '.img'
    const base = path.basename(safeOriginal, ext).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80)
    const name = `${Date.now()}-${base}${ext}`
    cb(null, name)
  },
})

const allowedMimes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
const allowedExtensions = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif'])
const allowedFieldName = /^files$/
const mimeTypeMap: Record<string, string[]> = {
  '.jpg': ['image/jpeg'],
  '.jpeg': ['image/jpeg'],
  '.png': ['image/png'],
  '.webp': ['image/webp'],
  '.avif': ['image/avif'],
}

// Validate uploaded file by checking actual file content (magic bytes)
export const validateUploadedFile = async (
  filePath: string,
  originalFilename: string
): Promise<{ valid: boolean; error?: string }> => {
  try {
    // Check if file exists
    if (!fs.existsSync(filePath)) {
      return { valid: false, error: 'File not found after upload' }
    }

    // Get file extension
    const ext = path.extname(originalFilename).toLowerCase()
    if (!allowedExtensions.has(ext)) {
      return { valid: false, error: 'Invalid file extension' }
    }

    // Get actual file type from content (magic bytes)
    const type = await fileTypeFromFile(filePath)
    if (!type) {
      return { valid: false, error: 'Unknown file type or corrupted file' }
    }

    // Verify MIME type matches extension
    const expectedMimes = mimeTypeMap[ext]
    if (!expectedMimes || !expectedMimes.includes(type.mime)) {
      return { valid: false, error: `File content does not match ${ext} extension` }
    }

    return { valid: true }
  } catch (error) {
    return { valid: false, error: 'File validation error' }
  }
}

export const optimizeUploadedImage = async (filePath: string): Promise<{ width: number; height: number; bytesSaved: number }> => {
  const originalSize = fs.statSync(filePath).size
  const ext = path.extname(filePath).toLowerCase()
  const metadata = await sharp(filePath).metadata()
  const width = metadata.width || 0
  const height = metadata.height || 0
  const needsResize = width > MAX_IMAGE_DIMENSION || height > MAX_IMAGE_DIMENSION

  if (!needsResize) {
    return { width, height, bytesSaved: 0 }
  }

  const temporaryPath = `${filePath}.optimizing`
  let pipeline = sharp(filePath).rotate().resize({
    width: MAX_IMAGE_DIMENSION,
    height: MAX_IMAGE_DIMENSION,
    fit: 'inside',
    withoutEnlargement: true,
  })

  if (ext === '.png') {
    pipeline = pipeline.png({ compressionLevel: 9, palette: true })
  } else if (ext === '.webp') {
    pipeline = pipeline.webp({ quality: 82 })
  } else if (ext === '.avif') {
    pipeline = pipeline.avif({ quality: 55 })
  } else {
    pipeline = pipeline.jpeg({ quality: 82, mozjpeg: true })
  }

  await pipeline.toFile(temporaryPath)
  fs.renameSync(temporaryPath, filePath)

  const optimizedMetadata = await sharp(filePath).metadata()
  return {
    width: optimizedMetadata.width || width,
    height: optimizedMetadata.height || height,
    bytesSaved: Math.max(0, originalSize - fs.statSync(filePath).size),
  }
}

export const uploadMiddleware = multer({
  storage,
  limits: {
    fileSize: MAX_IMAGE_SIZE,
    files: 40,                    // max 40 Dateien
    fieldSize: 1 * 1024 * 1024,   // 1MB für non-file fields
    fields: 50,                   // max 50 fields
  },
  fileFilter: (_req, file, cb) => {
    if (!allowedFieldName.test(file.fieldname)) {
      cb(new Error('INVALID_FILE_FIELD'))
      return
    }

    if (!allowedMimes.has(file.mimetype)) {
      cb(new Error('INVALID_FILE_TYPE'))
      return
    }

    const ext = path.extname(path.basename(file.originalname)).toLowerCase()
    if (!allowedExtensions.has(ext)) {
      cb(new Error('INVALID_FILE_TYPE'))
      return
    }

    cb(null, true)
  },
})
