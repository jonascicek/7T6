const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const { spawn } = require('node:child_process')
const { once } = require('node:events')
const { chromium } = require('playwright')

test('product details show a single title and description with its gallery and eBay offer', async (t) => {
  const frontendUrl = 'http://127.0.0.1:4174'
  const description = 'Ein ausführlicher Text über diesen Hoodie und seine Eigenschaften. '.repeat(20)
  const frontend = spawn('npm', [
    '--prefix', path.resolve(__dirname, '..', '..', 'frontend'),
    'run', 'dev', '--', '--host', '127.0.0.1', '--port', '4174', '--bypass-lock',
  ], { stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, BROWSER: 'none', VITE_ADMIN_ROUTE_SEGMENT: 'test-admin' } })
  let output = ''
  frontend.stdout.on('data', (chunk) => { output += chunk.toString() })
  frontend.stderr.on('data', (chunk) => { output += chunk.toString() })

  t.after(async () => {
    if (frontend.exitCode === null) {
      frontend.kill('SIGTERM')
      await once(frontend, 'exit')
    }
  })

  let ready = false
  for (let attempt = 0; attempt < 100; attempt += 1) {
    if (frontend.exitCode !== null) break
    try {
      ready = (await fetch(frontendUrl)).ok
      if (ready) break
    } catch {
      // Wait for Vite to start.
    }
    await new Promise((resolve) => setTimeout(resolve, 200))
  }
  assert.ok(ready, output || 'Frontend did not start')

  const browser = await chromium.launch({ headless: true })
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width: 375, height: 812 } })

  await page.goto(`${frontendUrl}/ueber-uns`)
  await page.getByRole('heading', { name: 'Über uns – 7T6', level: 1 }).waitFor()
  assert.equal(await page.getByText('Defined by Detail.').count(), 1)
  assert.equal(await page.getByText('7T6 – Made with Intention.').count(), 1)
  assert.equal(await page.getByRole('link', { name: 'ÜBER UNS' }).getAttribute('aria-current'), 'page')
  assert.equal(await page.getByRole('link', { name: 'Impressum' }).count(), 1)
  const logo = page.getByRole('link', { name: '7T6 – zur Startseite' })
  const logoImage = logo.locator('img')
  assert.equal(await logoImage.evaluate((image) => image.complete && image.naturalWidth > 0), true)
  for (const width of [320, 375, 768, 1600]) {
    await page.setViewportSize({ width, height: 812 })
    const logoBox = await logo.boundingBox()
    const navBox = await page.getByRole('navigation', { name: 'Hauptnavigation' }).boundingBox()
    const headingBox = await page.getByRole('heading', { name: 'Über uns – 7T6', level: 1 }).boundingBox()
    assert.ok(logoBox && navBox && headingBox)
    assert.ok(Math.abs(logoBox.x + logoBox.width / 2 - width / 2) < 1)
    assert.ok(Math.abs(navBox.x + navBox.width / 2 - width / 2) < 1)
    assert.ok(logoBox.y + logoBox.height <= navBox.y && navBox.y + navBox.height <= headingBox.y)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), true)
  }
  await logo.click()
  assert.equal(new URL(page.url()).pathname, '/')
  assert.equal(await page.getByRole('link', { name: 'NEW', exact: true }).getAttribute('aria-current'), 'page')
  await page.getByRole('link', { name: 'ÜBER UNS' }).click()
  assert.equal(new URL(page.url()).pathname, '/ueber-uns')

  await page.route('**/api/posts/*', async (route) => {
    const id = route.request().url().split('/').pop()
    const post = id === '4'
      ? { id: 4, title: 'Formatierter Artikel', description: '**Passform:** Slim-Fit\n\n- Baumwolle\n- Pflegeleicht\n- Warm\n- Weich\n\n<script>alert(1)</script>', productType: 'clothing', images: [], ebayUrl: null }
      : id === '2' || id === '3'
      ? { id: Number(id), title: 'Alter Beitrag', description: 'Beschreibung', images: [], ebayUrl: id === '3' ? 'https://www.ebay.de/itm/123' : null, priceCents: null, productType: id === '2' ? 'watch' : null }
      : {
          id: 1, title: 'Hoodie', description, productType: 'clothing',
          ebayUrl: 'https://www.ebay.de/itm/123', priceCents: 4999, images: [
            { id: 1, url: '/front.png' }, { id: 2, url: '/back.png' },
          ],
        }
    await route.fulfill({ json: { ok: true, post } })
  })

  await page.goto(`${frontendUrl}/post/1`)
  await page.getByRole('heading', { name: 'Hoodie', level: 1 }).waitFor()
  const icon = await page.locator('link[rel="icon"]').getAttribute('href')
  assert.equal(icon, '/favicon.png')
  assert.equal((await page.request.get(`${frontendUrl}${icon}`)).status(), 200)
  const firstItem = page.locator('article')
  assert.equal(await firstItem.getByRole('heading').count(), 1)
  assert.equal(await firstItem.getByRole('link', { name: /Go to eBay/ }).getAttribute('href'), 'https://www.ebay.de/itm/123')
  const ebayButton = firstItem.getByRole('link', { name: /Go to eBay/ })
  assert.match(await ebayButton.innerText(), /49,99\s*€/)

  const preview = firstItem.locator('.line-clamp-3')
  for (const width of [375, 768, 1024, 1600]) {
    await page.setViewportSize({ width, height: 900 })
    const gallery = await firstItem.locator(':scope > div').first().boundingBox()
    const info = await firstItem.locator(':scope > div').last().boundingBox()
    assert.ok(gallery && info)
    if (width < 1024) {
      assert.ok(info.y >= gallery.y + gallery.height)
    } else {
      assert.ok(info.x >= gallery.x + gallery.width)
    }
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), true)
    const buttonBox = await ebayButton.boundingBox()
    const labelBox = await ebayButton.locator('span').nth(0).boundingBox()
    const priceBox = await ebayButton.locator('span').nth(1).boundingBox()
    assert.ok(buttonBox && labelBox && priceBox)
    assert.ok(labelBox.x < priceBox.x && Math.abs((labelBox.y + labelBox.height / 2) - (priceBox.y + priceBox.height / 2)) < 1)
    assert.ok(Math.abs((labelBox.x - buttonBox.x) - (buttonBox.x + buttonBox.width - priceBox.x - priceBox.width)) < 1)
  }
  for (const width of [375, 1200]) {
    await page.setViewportSize({ width, height: 812 })
    const dimensions = await preview.evaluate((element) => {
      const style = getComputedStyle(element)
      return {
        height: element.clientHeight,
        fullHeight: element.scrollHeight,
        lineHeight: parseFloat(style.lineHeight),
        clamp: style.webkitLineClamp,
      }
    })
    assert.equal(dimensions.clamp, '3')
    assert.ok(Math.abs(dimensions.height - 3 * dimensions.lineHeight) <= 1)
    assert.ok(dimensions.fullHeight > dimensions.height)
  }

  const sizeGroup = firstItem.getByRole('group', { name: 'Größe für Hoodie' })
  await sizeGroup.getByRole('button', { name: 'M', exact: true }).click()
  assert.equal(await sizeGroup.getByRole('button', { name: 'M', exact: true }).getAttribute('aria-pressed'), 'true')
  await sizeGroup.getByRole('button', { name: 'XL', exact: true }).click()
  assert.equal(await sizeGroup.getByRole('button', { name: 'M', exact: true }).getAttribute('aria-pressed'), 'false')
  assert.equal(await sizeGroup.getByRole('button', { name: 'XL', exact: true }).getAttribute('aria-pressed'), 'true')
  assert.equal(await firstItem.getByText(/Die Auswahl wird nicht übertragen/).count(), 1)

  const details = firstItem.locator('details')
  assert.equal(await details.locator('div').first().isVisible(), false)
  await details.locator('summary').click()
  assert.equal(await details.locator('div').first().isVisible(), true)
  assert.equal(await details.locator('p').first().textContent(), description.trim())
  assert.match(await details.locator('summary').innerText(), /Versand in 1 bis 2 Tagen/)
  await details.locator('summary').click()
  assert.equal(await details.locator('div').first().isVisible(), false)

  const thumbnail = firstItem.getByRole('button', { name: 'Hoodie: Bild 2 anzeigen' })
  await thumbnail.click()
  assert.equal(await thumbnail.getAttribute('aria-pressed'), 'true')
  assert.equal(await firstItem.getByRole('img', { name: 'Hoodie – Bild 2' }).getAttribute('src'), '/back.png')

  await page.goto(`${frontendUrl}/post/2`)
  await page.getByRole('heading', { name: 'Alter Beitrag', level: 1 }).waitFor()
  assert.equal(await page.locator('.line-clamp-3').textContent(), 'Beschreibung')
  assert.equal(await page.getByRole('link', { name: /Go to eBay/ }).count(), 0)
  assert.equal(await page.getByText('Für diesen Artikel ist kein eBay-Angebot hinterlegt.').count(), 1)
  assert.equal(await page.getByText('Kein Bild verfügbar.').count(), 1)
  assert.equal(await page.getByRole('group', { name: /Größe für/ }).count(), 0)
  await page.goto(`${frontendUrl}/post/3`)
  await page.getByRole('heading', { name: 'Alter Beitrag', level: 1 }).waitFor()
  assert.equal(await page.getByRole('group', { name: /Größe für/ }).count(), 0)
  assert.equal(await page.getByRole('link', { name: /Go to eBay/ }).locator('span').count(), 2)
  await page.goto(`${frontendUrl}/post/4`)
  await page.getByRole('heading', { name: 'Formatierter Artikel', level: 1 }).waitFor()
  const formattedPreview = await page.locator('article .line-clamp-3').evaluate((element) => {
    const style = getComputedStyle(element)
    return { height: element.clientHeight, lineHeight: parseFloat(style.lineHeight), fullHeight: element.scrollHeight }
  })
  assert.ok(formattedPreview.height <= 3 * formattedPreview.lineHeight + 1)
  assert.ok(formattedPreview.fullHeight > formattedPreview.height)
  await page.locator('details summary').click()
  assert.equal(await page.locator('details strong').textContent(), 'Passform:')
  assert.deepEqual(await page.locator('details li').allTextContents(), ['Baumwolle', 'Pflegeleicht', 'Warm', 'Weich'])
  assert.equal(await page.locator('details script').count(), 0)

  const existingPost = { id: 1, title: 'Hoodie', description: 'Beschreibung', productType: null, ebayUrl: null, priceCents: 1250, images: [], createdAt: '2026-01-01T00:00:00Z' }
  const archive = Array.from({ length: 9 }, (_, index) => ({ ...existingPost, id: index + 1, title: `Artikel ${index + 1}` }))
  await page.route('**/api/posts', (route) => route.fulfill({ json: { ok: true, posts: archive } }))
  for (const width of [375, 768, 1600]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto(frontendUrl)
    const newCard = page.getByRole('link', { name: 'Beitrag ansehen: Artikel 1' })
    await newCard.waitFor()
    assert.equal(await page.getByRole('link', { name: /Beitrag ansehen:/ }).count(), 8)
    assert.equal(await page.getByRole('link', { name: 'ALLE BEITRÄGE' }).count(), 1)
    const newSize = await newCard.locator('div').first().evaluate((element) => {
      const { width, height } = element.getBoundingClientRect()
      return { width, height }
    })
    await page.goto(`${frontendUrl}/blog`)
    await page.getByRole('link', { name: 'Beitrag ansehen: Artikel 9' }).waitFor()
    assert.equal(await page.getByRole('link', { name: /Beitrag ansehen:/ }).count(), 9)
    const blogCard = page.getByRole('link', { name: 'Beitrag ansehen: Artikel 1' })
    const blogSize = await blogCard.locator('div').first().evaluate((element) => {
      const { width, height } = element.getBoundingClientRect()
      return { width, height }
    })
    assert.deepEqual(newSize, blogSize)
    const gridWidth = await blogCard.evaluate((element) => element.parentElement.getBoundingClientRect().width)
    assert.ok(gridWidth <= 1000)
  }

  await page.route('**/api/admin/me', (route) => route.fulfill({ json: { ok: true } }))
  await page.route('**/api/posts', (route) => route.fulfill({ json: { ok: true, posts: [existingPost] } }))
  const chunkSizes = []
  await page.route('**/api/uploads/chunk', (route) => {
    chunkSizes.push(route.request().postDataBuffer().length)
    if (chunkSizes.at(-1) > 4 * 1024 * 1024 + 4096) return route.fulfill({ status: 413 })
    return route.fulfill({ json: { ok: true, filename: `test-${chunkSizes.length}.png` } })
  })
  let created
  await page.route('**/api/posts/chunked', (route) => {
    created = route.request().postDataJSON()
    return route.fulfill({ json: { ok: true, post: existingPost } })
  })
  let updated
  await page.route('**/api/posts/1', (route) => {
    updated = route.request().postDataJSON()
    return route.fulfill({ json: { ok: true, post: { ...existingPost, ...updated } } })
  })
  let attachedFiles
  await page.route('**/api/posts/1/images/chunked', (route) => {
    attachedFiles = route.request().postDataJSON().uploadedFiles
    return route.fulfill({ json: { ok: true, post: { ...existingPost, images: attachedFiles.map((file, index) => ({ id: index + 10, url: `/uploads/${file.filename}` })) } } })
  })

  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto(`${frontendUrl}/test-admin/panel`)
  await page.getByLabel('Artikeltitel').first().waitFor()
  assert.equal(await page.getByText('Kollektionstitel').count(), 0)
  assert.deepEqual(await page.locator('form').first().locator('input, textarea').evaluateAll((fields) => fields.map((field) => field.id)), [
    'product-title', 'product-description', 'product-images', 'product-price', 'product-ebay',
  ])
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), true)

  await page.getByRole('button', { name: 'Bearbeiten' }).click()
  assert.equal(await page.getByLabel('Preis in Euro (optional)').last().inputValue(), '12,50')
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), true)
  const editDescription = page.getByLabel('Artikelbeschreibung').last()
  await editDescription.fill('Aktualisierte Beschreibung')
  await editDescription.evaluate((element) => { element.focus(); element.setSelectionRange(0, 13) })
  await page.getByRole('group', { name: 'Beschreibung formatieren' }).last().getByRole('button', { name: 'Fett' }).click()
  await page.getByLabel('Artikeltyp').last().selectOption('clothing')
  await page.getByLabel('Preis in Euro (optional)').last().fill('69,999')
  await page.getByRole('button', { name: 'Speichern' }).click()
  await page.getByText('Fehler: Bitte einen gültigen Preis in Euro mit höchstens zwei Nachkommastellen eingeben.').waitFor()
  assert.equal(updated, undefined)
  await page.getByLabel('Preis in Euro (optional)').last().fill('69,95')

  const extraImages = page.getByLabel('Weitere Bilder')
  await extraImages.evaluate((input) => {
    const files = new DataTransfer()
    files.items.add(new File([new Uint8Array(45 * 1024 * 1024 + 1)], 'too-large.png', { type: 'image/png' }))
    input.files = files.files
    input.dispatchEvent(new Event('change', { bubbles: true }))
  })
  await page.getByRole('button', { name: 'Bilder hochladen' }).click()
  await page.getByText('Fehler: too-large.png ist größer als 45 MiB. Bitte das Bild verkleinern.').waitFor()
  assert.equal(chunkSizes.length, 0)
  await page.getByRole('button', { name: 'too-large.png entfernen' }).click()

  await extraImages.evaluate((input) => {
    const files = new DataTransfer()
    for (let index = 0; index < 7; index += 1) {
      files.items.add(new File([new Uint8Array(18 * 1024 * 1024)], `edit-${index}.png`, { type: 'image/png' }))
    }
    files.items.add(new File([new Uint8Array(45 * 1024 * 1024)], 'at-limit.png', { type: 'image/png' }))
    input.files = files.files
    input.dispatchEvent(new Event('change', { bubbles: true }))
  })
  await page.getByRole('button', { name: 'Bilder hochladen' }).click()
  await page.getByText('Bilder hinzugefügt.').waitFor({ timeout: 60000 })
  assert.equal(chunkSizes.length, 47)
  assert.ok(chunkSizes.every((size) => size <= 4 * 1024 * 1024 + 4096))
  assert.deepEqual(attachedFiles.map((file) => file.originalname), [...Array.from({ length: 7 }, (_, index) => `edit-${index}.png`), 'at-limit.png'])
  await page.getByRole('button', { name: 'Speichern' }).click()
  await page.getByText('Artikel aktualisiert.').waitFor()
  assert.equal(updated.title, 'Hoodie')
  assert.equal(updated.description, '**Aktualisierte** Beschreibung')
  assert.equal(updated.productType, 'clothing')
  assert.equal(updated.priceCents, 6995)
  assert.equal('items' in updated, false)

  await page.getByLabel('Artikeltitel').first().fill('Neuer Hoodie')
  const createDescription = page.getByLabel('Artikelbeschreibung').first()
  await createDescription.fill('Passform: Slim-Fit\nBaumwolle\nPflegeleicht')
  await createDescription.evaluate((element) => { element.focus(); element.setSelectionRange(0, 9) })
  await page.getByRole('group', { name: 'Beschreibung formatieren' }).first().getByRole('button', { name: 'Fett' }).click()
  assert.match(await createDescription.inputValue(), /^\*\*Passform:\*\*/)
  await createDescription.evaluate((element) => {
    const start = element.value.indexOf('Baumwolle')
    element.focus()
    element.setSelectionRange(start, element.value.length)
  })
  await page.getByRole('group', { name: 'Beschreibung formatieren' }).first().getByRole('button', { name: 'Aufzählung' }).click()
  const formattedDescription = '**Passform:** Slim-Fit\n- Baumwolle\n- Pflegeleicht'
  assert.equal(await createDescription.inputValue(), formattedDescription)
  assert.equal(await page.locator('form').first().locator('strong').textContent(), 'Passform:')
  assert.equal(await page.locator('form').first().locator('li').count(), 2)
  await page.getByLabel('Artikeltyp').first().selectOption('watch')
  await page.getByLabel('Preis in Euro (optional)').first().fill('29,90')
  await page.getByLabel('eBay-Link (optional)').first().fill('https://www.ebay.de/itm/123')
  await page.getByLabel('Bilder', { exact: true }).setInputFiles({
    name: 'test.png', mimeType: 'image/png', buffer: Buffer.from('image'),
  })
  await page.getByRole('button', { name: 'ARTIKEL VERÖFFENTLICHEN' }).click()
  await page.getByText('Artikel erfolgreich veröffentlicht.').waitFor({ timeout: 5000 }).catch(async (error) => {
    throw new Error(`${error.message}\n${await page.locator('body').innerText()}`)
  })
  assert.equal(created.title, 'Neuer Hoodie')
  assert.equal(created.description, formattedDescription)
  assert.equal(created.productType, 'watch')
  assert.equal(created.priceCents, 2990)
  assert.equal(created.ebayUrl, 'https://www.ebay.de/itm/123')
  assert.equal(created.uploadedFiles.length, 1)
  assert.equal('articles' in created, false)

})
