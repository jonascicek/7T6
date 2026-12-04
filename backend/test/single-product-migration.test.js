const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { execFileSync } = require('node:child_process')

test('migration splits collections into products and preserves standalone posts and images', () => {
  const migrations = path.join(__dirname, '..', 'prisma', 'migrations')
  const readMigration = (name) => fs.readFileSync(path.join(migrations, name, 'migration.sql'), 'utf8')
  const sql = `
    PRAGMA foreign_keys=ON;
    ${readMigration('20260211151855_init')}
    ${readMigration('20260420190000_add_post_items')}
    ${readMigration('20260420193000_add_ebay_url_to_post_item')}
    INSERT INTO Post (id, title, description, updatedAt) VALUES
      (1, 'Collection', 'Collection description', CURRENT_TIMESTAMP),
      (2, 'Legacy', 'Legacy description', CURRENT_TIMESTAMP);
    INSERT INTO PostItem (id, postId, title, description, ebayUrl, updatedAt) VALUES
      (10, 1, 'Hoodie', 'Hoodie description', 'https://www.ebay.de/itm/1', CURRENT_TIMESTAMP),
      (11, 1, 'Shirt', 'Shirt description', 'https://www.ebay.de/itm/2', CURRENT_TIMESTAMP);
    INSERT INTO Image (url, postId) VALUES ('/uploads/old.jpg', 1), ('/uploads/legacy.jpg', 2);
    INSERT INTO PostItemImage (postItemId, url) VALUES
      (10, '/uploads/hoodie.jpg'), (11, '/uploads/shirt.jpg');
    ${readMigration('20261130160000_single_product_posts')}
    ${readMigration('20261202110000_add_product_type')}
    ${readMigration('20261204100000_add_price')}
    SELECT Post.id, Post.title, Post.description, Post.ebayUrl, Post.productType, Post.priceCents,
      (SELECT group_concat(Image.url) FROM Image WHERE Image.postId = Post.id) AS images
    FROM Post ORDER BY Post.id;
  `
  const rows = JSON.parse(execFileSync('sqlite3', ['-json', ':memory:'], { input: sql, encoding: 'utf8' }))
  assert.deepEqual(rows, [
    { id: 1, title: 'Hoodie', description: 'Hoodie description', ebayUrl: 'https://www.ebay.de/itm/1', productType: null, priceCents: null, images: '/uploads/hoodie.jpg' },
    { id: 2, title: 'Legacy', description: 'Legacy description', ebayUrl: null, productType: null, priceCents: null, images: '/uploads/legacy.jpg' },
    { id: 3, title: 'Shirt', description: 'Shirt description', ebayUrl: 'https://www.ebay.de/itm/2', productType: null, priceCents: null, images: '/uploads/shirt.jpg' },
  ])
})
