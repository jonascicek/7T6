PRAGMA foreign_keys=OFF;

CREATE TEMP TABLE "_ProductMapping" AS
WITH ranked AS (
  SELECT "id" AS "itemId", "postId",
    ROW_NUMBER() OVER (PARTITION BY "postId" ORDER BY "createdAt", "id") AS "position"
  FROM "PostItem"
),
extra AS (
  SELECT "itemId", ROW_NUMBER() OVER (ORDER BY "postId", "position") AS "number"
  FROM ranked WHERE "position" > 1
)
SELECT ranked."itemId", ranked."postId", ranked."position",
  CASE WHEN ranked."position" = 1 THEN ranked."postId"
    ELSE (SELECT COALESCE(MAX("id"), 0) FROM "Post") + extra."number" END AS "newPostId"
FROM ranked LEFT JOIN extra ON extra."itemId" = ranked."itemId";

CREATE TABLE "new_Post" (
  "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
  "title" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "ebayUrl" TEXT,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL
);

INSERT INTO "new_Post" ("id", "title", "description", "ebayUrl", "createdAt", "updatedAt")
SELECT mapping."newPostId", item."title", item."description", item."ebayUrl",
  post."createdAt", item."updatedAt"
FROM "_ProductMapping" AS mapping
JOIN "PostItem" AS item ON item."id" = mapping."itemId"
JOIN "Post" AS post ON post."id" = mapping."postId";

INSERT INTO "new_Post" ("id", "title", "description", "createdAt", "updatedAt")
SELECT post."id", post."title", post."description", post."createdAt", post."updatedAt"
FROM "Post" AS post
WHERE NOT EXISTS (SELECT 1 FROM "_ProductMapping" AS mapping WHERE mapping."postId" = post."id");

CREATE TABLE "new_Image" (
  "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
  "url" TEXT NOT NULL,
  "postId" INTEGER NOT NULL,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Image_postId_fkey" FOREIGN KEY ("postId") REFERENCES "Post" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

INSERT INTO "new_Image" ("url", "postId", "createdAt")
SELECT image."url", mapping."newPostId", image."createdAt"
FROM "PostItemImage" AS image
JOIN "_ProductMapping" AS mapping ON mapping."itemId" = image."postItemId"
ORDER BY image."createdAt", image."id";

INSERT INTO "new_Image" ("url", "postId", "createdAt")
SELECT image."url", image."postId", image."createdAt"
FROM "Image" AS image
WHERE NOT EXISTS (SELECT 1 FROM "_ProductMapping" AS mapping WHERE mapping."postId" = image."postId")
   OR EXISTS (
     SELECT 1 FROM "_ProductMapping" AS mapping
     WHERE mapping."postId" = image."postId" AND mapping."position" = 1
       AND NOT EXISTS (SELECT 1 FROM "PostItemImage" AS itemImage WHERE itemImage."postItemId" = mapping."itemId")
   )
ORDER BY image."createdAt", image."id";

DROP TABLE "PostItemImage";
DROP TABLE "PostItem";
DROP TABLE "Image";
DROP TABLE "Post";
ALTER TABLE "new_Post" RENAME TO "Post";
ALTER TABLE "new_Image" RENAME TO "Image";
DROP TABLE "_ProductMapping";

PRAGMA foreign_keys=ON;
