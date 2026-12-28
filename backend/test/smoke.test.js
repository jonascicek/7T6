const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { once } = require('node:events')
const bcrypt = require('bcryptjs')

process.env.NODE_ENV = 'test'
process.env.PORT = '0'
process.env.JWT_SECRET = 'test-secret'
process.env.ADMIN_EMAIL = 'smoke@example.com'
process.env.ADMIN_PASSWORD_HASH = bcrypt.hashSync('smoke-pass-123', 12)
process.env.CORS_ORIGINS = 'http://localhost:5173,http://127.0.0.1:5173'

const { startServer, prisma } = require('../dist/index.js')
const { uploadMiddleware } = require('../dist/upload.js')
const { optimizeUploadedImage } = require('../dist/upload.js')
const sharp = require('sharp')

test('smoke flow: admin login, create post with image, retrieve post', async (t) => {
  const server = startServer(0)
  await once(server, 'listening')
  const address = server.address()

  if (!address || typeof address === 'string') {
    throw new Error('Server did not expose a TCP address')
  }

  const baseUrl = `http://127.0.0.1:${address.port}`

  t.after(async () => {
    await prisma.post.deleteMany({ where: { title: { contains: 'Smoke Test' } } })
    await prisma.$disconnect()
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()))
    })
  })

  const pngBuffer = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVR4nGMAAQABAAUABQABnQAAAABJRU5ErkJggg==',
    'base64'
  )

  const tmpDir = fs.mkdtempSync(path.join(__dirname, 'tmp-'))
  const imagePath = path.join(tmpDir, 'smoke-image.png')
  fs.writeFileSync(imagePath, pngBuffer)
  let postId
  let chunkPostId
  let cookieHeader

  try {
    const loginResponse = await fetch(`${baseUrl}/api/admin/login`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        origin: 'http://localhost:5173',
      },
      body: JSON.stringify({ email: 'smoke@example.com', password: 'smoke-pass-123' }),
    })

    assert.equal(loginResponse.status, 200)
    const loginBody = await loginResponse.json()
    assert.equal(loginBody.ok, true)

    cookieHeader = loginResponse.headers.get('set-cookie')
    assert.ok(cookieHeader)

    const form = new FormData()
    form.append('title', 'Smoke Test Article')
    form.append('description', 'Created by smoke test\nSecond paragraph')
    form.append('productType', 'clothing')
    form.append('ebayUrl', 'https://www.ebay.de/itm/123')
    form.append('priceCents', '4999')
    form.append('files', new Blob([fs.readFileSync(imagePath)], { type: 'image/png' }), 'smoke-image.png')

    const createResponse = await fetch(`${baseUrl}/api/posts`, {
      method: 'POST',
      headers: {
        origin: 'http://localhost:5173',
        cookie: cookieHeader,
      },
      body: form,
    })

    assert.equal(createResponse.status, 200)
    const createBody = await createResponse.json()
    assert.equal(createBody.ok, true)
    assert.ok(createBody.post?.id)
    postId = createBody.post.id

    const getResponse = await fetch(`${baseUrl}/api/posts/${createBody.post.id}`)
    assert.equal(getResponse.status, 200)
    const getBody = await getResponse.json()
    assert.equal(getBody.post?.title, 'Smoke Test Article')
    assert.equal(getBody.post?.description, 'Created by smoke test\nSecond paragraph')
    assert.equal(getBody.post?.ebayUrl, 'https://www.ebay.de/itm/123')
    assert.equal(getBody.post?.productType, 'clothing')
    assert.equal(getBody.post?.priceCents, 4999)
    assert.equal(getBody.post?.images?.length, 1)

    const updateResponse = await fetch(`${baseUrl}/api/posts/${postId}`, {
      method: 'PUT',
      headers: { origin: 'http://localhost:5173', cookie: cookieHeader, 'content-type': 'application/json' },
      body: JSON.stringify({ title: 'Smoke Test Updated', description: 'Neue Beschreibung', ebayUrl: 'https://www.ebay.de/itm/456', productType: 'watch' }),
    })
    assert.equal(updateResponse.status, 200)
    const updated = await updateResponse.json()
    assert.equal(updated.post.title, 'Smoke Test Updated')
    assert.equal(updated.post.ebayUrl, 'https://www.ebay.de/itm/456')
    assert.equal(updated.post.productType, 'watch')
    assert.equal(updated.post.priceCents, 4999)

    const updatePayload = { title: 'Smoke Test Updated', description: 'Neue Beschreibung', productType: 'watch' }
    for (const invalidPrice of [-1, 1.5, '49,99', 1000000000, {}, true]) {
      const response = await fetch(`${baseUrl}/api/posts/${postId}`, {
        method: 'PUT',
        headers: { origin: 'http://localhost:5173', cookie: cookieHeader, 'content-type': 'application/json' },
        body: JSON.stringify({ ...updatePayload, priceCents: invalidPrice }),
      })
      assert.equal(response.status, 400)
    }
    for (const priceCents of [0, 12345, null]) {
      const response = await fetch(`${baseUrl}/api/posts/${postId}`, {
        method: 'PUT',
        headers: { origin: 'http://localhost:5173', cookie: cookieHeader, 'content-type': 'application/json' },
        body: JSON.stringify({ ...updatePayload, priceCents }),
      })
      assert.equal(response.status, 200)
      assert.equal((await response.json()).post.priceCents, priceCents)
      const persisted = await fetch(`${baseUrl}/api/posts/${postId}`)
      assert.equal((await persisted.json()).post.priceCents, priceCents)
    }

    const invalidUpdate = await fetch(`${baseUrl}/api/posts/${postId}`, {
      method: 'PUT',
      headers: { origin: 'http://localhost:5173', cookie: cookieHeader, 'content-type': 'application/json' },
      body: JSON.stringify({ title: 'Smoke Test Updated', description: 'Neue Beschreibung', productType: 'other' }),
    })
    assert.equal(invalidUpdate.status, 400)

    const imageForm = new FormData()
    imageForm.append('files', new Blob([pngBuffer], { type: 'image/png' }), 'second-image.png')
    const addImage = await fetch(`${baseUrl}/api/posts/${postId}/images`, {
      method: 'POST', headers: { origin: 'http://localhost:5173', cookie: cookieHeader }, body: imageForm,
    })
    assert.equal(addImage.status, 200)
    const imageBody = await addImage.json()
    assert.equal(imageBody.post.images.length, 2)

    const deleteImage = await fetch(`${baseUrl}/api/posts/${postId}/images/${imageBody.post.images[1].id}`, {
      method: 'DELETE', headers: { origin: 'http://localhost:5173', cookie: cookieHeader },
    })
    assert.equal(deleteImage.status, 200)
    assert.equal((await deleteImage.json()).post.images.length, 1)

    const chunk = new FormData()
    chunk.append('uploadId', `smoke-${Date.now()}`)
    chunk.append('filename', 'smoke-chunk.png')
    chunk.append('chunkIndex', '0')
    chunk.append('totalChunks', '1')
    chunk.append('chunk', new Blob([pngBuffer], { type: 'image/png' }), 'smoke-chunk.png')
    const chunkResponse = await fetch(`${baseUrl}/api/uploads/chunk`, {
      method: 'POST', headers: { origin: 'http://localhost:5173', cookie: cookieHeader }, body: chunk,
    })
    assert.equal(chunkResponse.status, 200)
    const uploaded = await chunkResponse.json()
    const chunkCreate = await fetch(`${baseUrl}/api/posts/chunked`, {
      method: 'POST',
      headers: { origin: 'http://localhost:5173', cookie: cookieHeader, 'content-type': 'application/json' },
      body: JSON.stringify({
        title: 'Smoke Test Chunk', description: 'Artikelbeschreibung', ebayUrl: 'https://www.ebay.de/itm/789', productType: 'watch', priceCents: 3990,
        uploadedFiles: [{ filename: uploaded.filename, originalname: 'smoke-chunk.png' }],
      }),
    })
    assert.equal(chunkCreate.status, 200)
    const chunkBody = await chunkCreate.json()
    chunkPostId = chunkBody.post.id
    assert.equal(chunkBody.post.title, 'Smoke Test Chunk')
    assert.equal(chunkBody.post.ebayUrl, 'https://www.ebay.de/itm/789')
    assert.equal(chunkBody.post.productType, 'watch')
    assert.equal(chunkBody.post.priceCents, 3990)
    assert.equal(chunkBody.post.images.length, 1)

    const uploadId = `smoke-edit-${Date.now()}`
    let editedUpload
    for (const [index, bytes] of [pngBuffer.subarray(0, 20), pngBuffer.subarray(20)].entries()) {
      const part = new FormData()
      part.append('uploadId', uploadId)
      part.append('filename', 'edit.png')
      part.append('chunkIndex', String(index))
      part.append('totalChunks', '2')
      part.append('chunk', new Blob([bytes], { type: 'image/png' }), 'edit.png')
      const response = await fetch(`${baseUrl}/api/uploads/chunk`, {
        method: 'POST', headers: { origin: 'http://localhost:5173', cookie: cookieHeader }, body: part,
      })
      assert.equal(response.status, 200)
      editedUpload = await response.json()
    }

    const addChunkedImages = await fetch(`${baseUrl}/api/posts/${postId}/images/chunked`, {
      method: 'POST',
      headers: { origin: 'http://localhost:5173', cookie: cookieHeader, 'content-type': 'application/json' },
      body: JSON.stringify({ uploadedFiles: [{ filename: editedUpload.filename, originalname: 'edit.png' }] }),
    })
    assert.equal(addChunkedImages.status, 200)
    const chunkedImages = await addChunkedImages.json()
    assert.equal(chunkedImages.post.images.length, 2)
    assert.equal(chunkedImages.post.images[1].url, `/uploads/${editedUpload.filename}`)

    const largeImageChunk = Buffer.alloc(4 * 1024 * 1024)
    pngBuffer.copy(largeImageChunk)
    const manyUploadedFiles = []
    for (let imageIndex = 0; imageIndex < 7; imageIndex += 1) {
      const uploadId = `smoke-many-${Date.now()}-${imageIndex}`
      const originalname = `image-${imageIndex}.png`
      let completedUpload
      for (let index = 0; index < 5; index += 1) {
        const part = new FormData()
        part.append('uploadId', uploadId)
        part.append('filename', originalname)
        part.append('chunkIndex', String(index))
        part.append('totalChunks', '5')
        part.append('chunk', new Blob([index === 4 ? largeImageChunk.subarray(0, 2 * 1024 * 1024) : largeImageChunk], { type: 'image/png' }), originalname)
        const response = await fetch(`${baseUrl}/api/uploads/chunk`, {
          method: 'POST', headers: { origin: 'http://localhost:5173', cookie: cookieHeader }, body: part,
        })
        assert.equal(response.status, 200)
        completedUpload = await response.json()
      }
      manyUploadedFiles.push({ filename: completedUpload.filename, originalname })
    }
    const addManyImages = await fetch(`${baseUrl}/api/posts/${postId}/images/chunked`, {
      method: 'POST',
      headers: { origin: 'http://localhost:5173', cookie: cookieHeader, 'content-type': 'application/json' },
      body: JSON.stringify({ uploadedFiles: manyUploadedFiles }),
    })
    assert.equal(addManyImages.status, 200)
    const addedImages = (await addManyImages.json()).post.images
    assert.equal(addedImages.length, 9)
    assert.deepEqual(addedImages.slice(-7).map((image) => image.url), manyUploadedFiles.map((file) => `/uploads/${file.filename}`))

    const manyChunksId = `smoke-chunks-${Date.now()}`
    const tinyChunks = Buffer.concat([pngBuffer, Buffer.alloc(500)])
    let manyChunksUpload
    for (let index = 0; index < 481; index += 1) {
      const part = new FormData()
      part.append('uploadId', manyChunksId)
      part.append('filename', 'many-chunks.png')
      part.append('chunkIndex', String(index))
      part.append('totalChunks', '481')
      part.append('chunk', new Blob([index === 480 ? tinyChunks.subarray(index) : tinyChunks.subarray(index, index + 1)], { type: 'image/png' }), 'many-chunks.png')
      const response = await fetch(`${baseUrl}/api/uploads/chunk`, {
        method: 'POST', headers: { origin: 'http://localhost:5173', cookie: cookieHeader }, body: part,
      })
      assert.equal(response.status, 200)
      manyChunksUpload = await response.json()
    }
    const attachManyChunks = await fetch(`${baseUrl}/api/posts/${postId}/images/chunked`, {
      method: 'POST',
      headers: { origin: 'http://localhost:5173', cookie: cookieHeader, 'content-type': 'application/json' },
      body: JSON.stringify({ uploadedFiles: [{ filename: manyChunksUpload.filename, originalname: 'many-chunks.png' }] }),
    })
    assert.equal(attachManyChunks.status, 200)

    const atLimitId = `smoke-limit-${Date.now()}`
    let atLimitUpload
    for (let index = 0; index < 12; index += 1) {
      const part = new FormData()
      part.append('uploadId', atLimitId)
      part.append('filename', 'at-limit.png')
      part.append('chunkIndex', String(index))
      part.append('totalChunks', '12')
      part.append('chunk', new Blob([index === 11 ? largeImageChunk.subarray(0, 1024 * 1024) : largeImageChunk], { type: 'image/png' }), 'at-limit.png')
      const response = await fetch(`${baseUrl}/api/uploads/chunk`, {
        method: 'POST', headers: { origin: 'http://localhost:5173', cookie: cookieHeader }, body: part,
      })
      assert.equal(response.status, 200)
      atLimitUpload = await response.json()
    }
    const attachAtLimit = await fetch(`${baseUrl}/api/posts/${postId}/images/chunked`, {
      method: 'POST',
      headers: { origin: 'http://localhost:5173', cookie: cookieHeader, 'content-type': 'application/json' },
      body: JSON.stringify({ uploadedFiles: [{ filename: atLimitUpload.filename, originalname: 'at-limit.png' }] }),
    })
    assert.equal(attachAtLimit.status, 200)

    const invalidChunkedImages = await fetch(`${baseUrl}/api/posts/${postId}/images/chunked`, {
      method: 'POST',
      headers: { origin: 'http://localhost:5173', cookie: cookieHeader, 'content-type': 'application/json' },
      body: JSON.stringify({ uploadedFiles: [{ filename: '../edit.png', originalname: 'edit.png' }] }),
    })
    assert.equal(invalidChunkedImages.status, 400)
    const missingPost = await fetch(`${baseUrl}/api/posts/999999999/images/chunked`, {
      method: 'POST',
      headers: { origin: 'http://localhost:5173', cookie: cookieHeader, 'content-type': 'application/json' },
      body: JSON.stringify({ uploadedFiles: [{ filename: editedUpload.filename, originalname: 'edit.png' }] }),
    })
    assert.equal(missingPost.status, 404)

    const oversizedId = `smoke-large-${Date.now()}`
    for (const [index, size] of [...Array(11).fill(4 * 1024 * 1024), 1024 * 1024 + 1].entries()) {
      const part = new FormData()
      part.append('uploadId', oversizedId)
      part.append('filename', 'large.png')
      part.append('chunkIndex', String(index))
      part.append('totalChunks', '12')
      part.append('chunk', new Blob([Buffer.alloc(size)], { type: 'image/png' }), 'large.png')
      const response = await fetch(`${baseUrl}/api/uploads/chunk`, {
        method: 'POST', headers: { origin: 'http://localhost:5173', cookie: cookieHeader }, body: part,
      })
      assert.equal(response.status, index === 11 ? 413 : 200)
    }
    assert.equal(fs.existsSync(path.join(__dirname, '..', 'uploads', '.chunks', `${oversizedId}.part`)), false)

    const png = await sharp({
      create: { width: 2400, height: 1200, channels: 4, background: { r: 200, g: 100, b: 50, alpha: 0.5 } },
    }).png().toBuffer()
    const pngChunk = new FormData()
    pngChunk.append('uploadId', `smoke-png-${Date.now()}`)
    pngChunk.append('filename', 'transparent.png')
    pngChunk.append('chunkIndex', '0')
    pngChunk.append('totalChunks', '1')
    pngChunk.append('chunk', new Blob([png], { type: 'image/png' }), 'transparent.png')
    const pngUploadResponse = await fetch(`${baseUrl}/api/uploads/chunk`, {
      method: 'POST', headers: { origin: 'http://localhost:5173', cookie: cookieHeader }, body: pngChunk,
    })
    assert.equal(pngUploadResponse.status, 200)
    const pngUpload = await pngUploadResponse.json()
    const attachPng = await fetch(`${baseUrl}/api/posts/${postId}/images/chunked`, {
      method: 'POST',
      headers: { origin: 'http://localhost:5173', cookie: cookieHeader, 'content-type': 'application/json' },
      body: JSON.stringify({ uploadedFiles: [{ filename: pngUpload.filename, originalname: 'transparent.png' }] }),
    })
    assert.equal(attachPng.status, 200)
    const storedPng = await sharp(path.join(__dirname, '..', 'uploads', pngUpload.filename)).metadata()
    assert.equal(storedPng.format, 'png')
    assert.equal(storedPng.hasAlpha, true)
    assert.equal(storedPng.width, 2000)
    assert.equal(storedPng.height, 1000)
  } finally {
    for (const id of [postId, chunkPostId]) {
      if (!id || !cookieHeader) continue
      const deleted = await fetch(`${baseUrl}/api/posts/${id}`, {
        method: 'DELETE', headers: { origin: 'http://localhost:5173', cookie: cookieHeader },
      })
      assert.equal(deleted.status, 200)
    }
    fs.rmSync(tmpDir, { recursive: true, force: true })
  }
})

test('multipart upload accepts 45 MiB and rejects a larger image', async (t) => {
  const express = require('express')
  const app = express()
  const uploadedPaths = []
  app.post('/upload', uploadMiddleware.single('files'), (req, res) => {
    uploadedPaths.push(req.file.path)
    res.json({ size: req.file.size })
  })
  app.use((err, _req, res, _next) => res.status(400).json({ error: err.code }))
  const server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(async () => {
    for (const uploadedPath of uploadedPaths) {
      if (fs.existsSync(uploadedPath)) fs.unlinkSync(uploadedPath)
    }
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()))
  })

  const image = Buffer.alloc(45 * 1024 * 1024 + 1)
  const baseUrl = `http://127.0.0.1:${server.address().port}`
  for (const [size, expectedStatus] of [[image.length - 1, 200], [image.length, 400]]) {
    const form = new FormData()
    form.append('files', new Blob([image.subarray(0, size)], { type: 'image/png' }), 'limit.png')
    const response = await fetch(`${baseUrl}/upload`, { method: 'POST', body: form })
    assert.equal(response.status, expectedStatus)
    const body = await response.json()
    if (expectedStatus === 200) assert.equal(body.size, size)
    else assert.equal(body.error, 'LIMIT_FILE_SIZE')
  }
})

test('image optimization preserves aspect ratio and limits resolution', async (t) => {
  const tempDir = fs.mkdtempSync(path.join(__dirname, 'tmp-image-'))
  const filePath = path.join(tempDir, 'wide.jpg')
  t.after(() => fs.rmSync(tempDir, { recursive: true, force: true }))

  await sharp({
    create: {
      width: 2400,
      height: 1200,
      channels: 3,
      background: { r: 40, g: 40, b: 40 },
    },
  }).jpeg({ quality: 100 }).toFile(filePath)

  const result = await optimizeUploadedImage(filePath)
  const metadata = await sharp(filePath).metadata()
  assert.equal(result.width, 2000)
  assert.equal(result.height, 1000)
  assert.equal(metadata.width, 2000)
  assert.equal(metadata.height, 1000)
})

test('chunk image optimization preserves image formats and transparency', async (t) => {
  const tempDir = fs.mkdtempSync(path.join(__dirname, 'tmp-image-'))
  t.after(() => fs.rmSync(tempDir, { recursive: true, force: true }))

  for (const [extension, format] of [['png', 'png'], ['webp', 'webp'], ['avif', 'heif']]) {
    const filePath = path.join(tempDir, `${extension}.part`)
    const image = sharp({
      create: {
        width: 2400, height: 1200, channels: 4,
        background: { r: 200, g: 100, b: 50, alpha: 0.5 },
      },
    })
    await image.toFormat(extension).toFile(filePath)
    await optimizeUploadedImage(filePath, `image.${extension}`)
    const metadata = await sharp(filePath).metadata()
    assert.equal(metadata.format, format)
    assert.equal(metadata.hasAlpha, true)
    assert.equal(metadata.width, 2000)
    assert.equal(metadata.height, 1000)
  }
})
