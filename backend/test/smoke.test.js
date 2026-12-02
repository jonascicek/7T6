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
        title: 'Smoke Test Chunk', description: 'Artikelbeschreibung', ebayUrl: 'https://www.ebay.de/itm/789', productType: 'watch',
        uploadedFiles: [{ filename: uploaded.filename, originalname: 'smoke-chunk.png' }],
      }),
    })
    assert.equal(chunkCreate.status, 200)
    const chunkBody = await chunkCreate.json()
    chunkPostId = chunkBody.post.id
    assert.equal(chunkBody.post.title, 'Smoke Test Chunk')
    assert.equal(chunkBody.post.ebayUrl, 'https://www.ebay.de/itm/789')
    assert.equal(chunkBody.post.productType, 'watch')
    assert.equal(chunkBody.post.images.length, 1)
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
