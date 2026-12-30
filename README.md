# 7T6 Fashion Blog

Ein Fashion-Blog mit einem Artikel pro Beitrag, Bildergalerie, Admin-Panel und eBay-Integration. Gebaut mit React und TypeScript, Express, Prisma und SQLite.

Die Navigation zeigt das 7T6-Logo und die Seiten NEW, BLOG und ÜBER UNS.

## Sicherheit und Betrieb

Im Projekt sind unter anderem Admin-Authentifizierung, Origin-Prüfung, Rate Limits und Bildvalidierung implementiert. Diese Maßnahmen sind keine Garantie für einen sicheren Betrieb. Die tatsächliche Serverkonfiguration, Backups, Wiederherstellung und Monitoring müssen separat geprüft werden.

- [Sicherheitsdokumentation](SECURITY_AUDIT_REPORT.md) – implementierte Maßnahmen und Grenzen der bisherigen Bewertung.
- [Deployment- und Betriebscheckliste](DEPLOYMENT_SECURITY_CHECKLIST_STRATO.md) – Prüfungen für den Server.

Die frühere KI-gestützte Selbsteinschätzung ist kein unabhängiges Audit und die frühere Punktzahl kein Sicherheitsnachweis.

## 📋 Inhaltsverzeichnis

- [Sicherheit und Betrieb](#sicherheit-und-betrieb)
- [Features & Architektur](#features--architektur)
- [Technologie-Stack](#technologie-stack)
- [Projektstruktur](#projektstruktur)
- [Changelog & Detaillierte Änderungen](#changelog--detaillierte-änderungen)
- [Datenmodell](#datenmodell)
- [API-Referenz](#api-referenz)
- [Setup & Installation](#setup--installation)
- [Admin-Konfiguration](#admin-konfiguration)
- [Nutzung & Workflows](#nutzung--workflows)

---

## 🎨 Features & Architektur

### Core Features

1. **Artikelbeiträge**
   - Ein Beitrag enthält einen Artikeltitel, eine Beschreibung, einen Artikeltyp, Bilder und optional einen Euro-Preis sowie einen eBay-Link.
   - Bestehende Beiträge mit mehreren Artikeln werden durch die Migration in einzelne Beiträge aufgeteilt.

2. **Image Gallery**
   - Großes Produktbild und auswählbare Vorschaubilder für jeden Artikel
   - Auf großen Bildschirmen Bilder links und Artikeldetails rechts, auf kleinen untereinander
   - Responsive Image Sizing (mobile/tablet/desktop)

3. **eBay Integration**
   - Optionales eBay-Link-Feld pro Artikel
   - Validierende URL-Eingabe im Admin-Panel
   - „Go to eBay“ öffnet das hinterlegte Angebot in einem neuen Tab und zeigt rechts den optionalen Preis
   - Ohne hinterlegte URL wird statt des Buttons ein Hinweis angezeigt
   - Größen werden nur für Kleidung angezeigt, dienen zur Orientierung und werden nicht an eBay übertragen
   - Die Artikelbeschreibung erscheint als Vorschau und vollständig unter „Details“

4. **Konsistentes Layout**
   - Unified Header mit 7T6 Logo (zentriert, responsive)
   - PageLayout-Komponente für einheitliches Design
   - Konsistente Spacing, Footer optionsfähig

5. **Admin-Panel mit JWT Auth**
   - Login mit bcryptjs und JWT in HttpOnly-Cookies
   - Artikelbeiträge erstellen, bearbeiten und löschen
   - Batch-Image-Upload (bis 40 Dateien pro Post)
   - Ein Formular für Titel, Beschreibung, Artikeltyp, Bilder, Preis und eBay-Link

---

## 🛠 Technologie-Stack

### Frontend
- **React 19** + **TypeScript 7**
- **Vite 8** (Build Tool)
- **Tailwind CSS 4** (Styling)
- **Axios** (HTTP Client)

### Backend
- **Node.js 24 LTS** + **TypeScript 7**
- **Express 5** (REST API)
- **Prisma 7** mit SQLite-Adapter (ORM)
- **SQLite** (Dev-DB)
- **Multer** (File Upload, 40 files max)
- **bcryptjs** (Passwort-Hashing)
- **jsonwebtoken** (JWT Auth)
- **tsx** (Hot Reload)

### Database
- **SQLite** (Development)
- **Prisma Migrations** (Schema Management)

---

## 📂 Projektstruktur

```
7T6/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Header.tsx          # Navigation + 7T6 Logo (zentriert)
│   │   │   ├── PageLayout.tsx      # Wrapper für Header + pt-20 spacing + Footer
│   │   │   ├── Footer.tsx          # Optional Footer
│   │   │   └── ...
│   │   ├── pages/
│   │   │   ├── HomePage.tsx        # Artikelliste
│   │   │   ├── PostDetailPage.tsx  # Artikelansicht mit Galerie und eBay-Link
│   │   │   ├── AdminPage.tsx       # Admin Dashboard: CRUD
│   │   │   └── AdminLoginPage.tsx  # JWT Login
│   │   ├── admin/
│   │   │   ├── AdminForm.tsx       # Create/Edit Post Form
│   │   │   └── AdminPosts.tsx      # Post List
│   │   ├── interfaces/
│   │   │   └── index.ts            # Post, PostItem, Image TS Types
│   │   └── ...
│   ├── vite.config.ts
│   └── package.json
├── backend/
│   ├── src/
│   │   ├── index.ts                # Express App, API Routes, Prisma Queries
│   │   ├── upload.ts               # Multer Config, File Upload Middleware
│   │   └── ...
│   ├── prisma/
│   │   ├── schema.prisma           # ORM Schema (Post, Image)
│   │   └── migrations/
│   │       ├── 20260211151855_init/
│   │       ├── 20260420190000_add_post_items/
│   │       └── 20260420193000_add_ebay_url_to_post_item/
│   ├── .env                        # Admin Credentials, JWT Secret
│   ├── uploads/                    # Local Image Storage
│   └── package.json
└── README.md
```

---

## 📝 Changelog & Detaillierte Änderungen

Die folgenden Phasen beschreiben historische Entwicklungsstände. Codebeispiele und Versionsangaben können vom aktuellen Projekt abweichen; maßgeblich sind der aktuelle Code, das Datenmodell und die API-Referenz.

### Phase 1: Header & Visual Polish (Abgeschlossen)

#### Änderung: Header Logo Zentrierung & Responsivität
**Datei:** `frontend/src/components/Header.tsx`

- **Was:** Header Logo (7T6 image) mittig positioniert statt links
- **Wie:** Absolute Positionierung mit `left-1/2 -translate-x-1/2`
- **Effekt:** Konsistent auf allen Seiten, professionelleres Look

**Code-Auszug:**
```tsx
<img 
  src="/logo-7t6.jpeg" 
  alt="7T6" 
  className="absolute left-1/2 -translate-x-1/2 h-16 w-auto"
/>
```

#### Änderung: PageLayout Komponente (NEU)
**Datei:** `frontend/src/components/PageLayout.tsx` (neue Datei)

- **Was:** Zentrale Layout-Wrapper für alle Seiten
- **Zweck:** Einheitliche Header-Platzierung + Top-Padding (pt-20) + optionaler Footer
- **Benefit:** DRY-Prinzip, keine Header-Duplikationen, globale Konsistenz

**Struktur:**
```tsx
interface PageLayoutProps {
  children: React.ReactNode;
  withFooter?: boolean;
}

export default function PageLayout({ children, withFooter }: PageLayoutProps) {
  return (
    <>
      <Header />
      <main className="pt-20">{children}</main>
      {withFooter && <Footer />}
    </>
  );
}
```

#### Änderung: HomePage Responsivität
**Datei:** `frontend/src/pages/HomePage.tsx`

- **Was:** Hero Title-Größe reduziert für bessere Mobile-Lesbarkeit
- **Vorher:** `text-4xl md:text-6xl lg:text-7xl`
- **Nachher:** `text-3xl md:text-5xl lg:text-6xl`
- **Effekt:** Weniger visuelles "Overkill" auf Mobile, besser proportioniert

#### Änderung: PageLayout Integration auf allen Seiten
**Dateien:** `HomePage.tsx`, `PostDetailPage.tsx`, `AdminPage.tsx`, `AdminLoginPage.tsx`

- **Vor:** Manueller Header-Import + manuelles Spacing
- **Nach:** Nur `<PageLayout withFooter={true}>{content}</PageLayout>`
- **Vorteil:** 50% weniger Code, zentrale Kontrolle, einfacher zu ändern

---

### Phase 2: Multi-Artikel Collections (Abgeschlossen)

#### Änderung: Datenmodell - PostItem & PostItemImage Tabellen
**Datei:** `backend/prisma/schema.prisma`

- **Was:** Neue Relationen für flexible Multi-Artikel-Struktur
- **Struktur:**
  ```prisma
  model Post {
    id        Int      @id @default(autoincrement())
    title     String
    description String
    images    Image[]  // Alte hero-Bilder
    items     PostItem[] // Neue: Artikel-Details
    createdAt DateTime @default(now())
    updatedAt DateTime @updatedAt
  }
  
  model PostItem {
    id        Int      @id @default(autoincrement())
    postId    Int
    post      Post     @relation(fields: [postId], references: [id], onDelete: Cascade)
    title     String
    description String
    ebayUrl   String?  // eBay Link (optional)
    images    PostItemImage[]
    createdAt DateTime @default(now())
    updatedAt DateTime @updatedAt
  }
  
  model PostItemImage {
    id        Int      @id @default(autoincrement())
    postItemId Int
    postItem  PostItem @relation(fields: [postItemId], references: [id], onDelete: Cascade)
    url       String
  }
  ```

**Migrationen:**
- `20260420190000_add_post_items` → Tabellen erstellt
- `20260420193000_add_ebay_url_to_post_item` → ebayUrl Spalte hinzugefügt

#### Änderung: TypeScript Interfaces Update
**Datei:** `frontend/src/interfaces/index.ts`

- **Neue Types:**
  ```typescript
  export interface PostItem {
    id: number;
    postId: number;
    title: string;
    description: string;
    ebayUrl?: string;
    images: Image[];
  }
  
  export interface Post {
    id: number;
    title: string;
    description: string;
    images: Image[];
    items?: PostItem[]; // Optional für Legacy-Kompatibilität
    createdAt: string;
    updatedAt: string;
  }
  ```

#### Änderung: Backend API - Multi-Artikel Support
**Datei:** `backend/src/index.ts`

**Funktionen hinzugefügt:**

1. `parseArticleDrafts()` - Parst JSON Articles aus Request
   ```typescript
   function parseArticleDrafts(body: any): ArticleDraft[] {
     // Validiert: title, description, ebayUrl (optional)
     // Wirft Fehler bei fehlenden Pflichtfeldern
   }
   ```

2. `normalizeOptionalHttpUrl()` - Validiert eBay URLs
   ```typescript
   function normalizeOptionalHttpUrl(url?: string): string | undefined {
     if (!url) return undefined;
     if (!url.startsWith("http://") && !url.startsWith("https://")) {
       throw new Error("URL muss mit http:// oder https:// beginnen");
     }
     return url;
   }
   ```

3. **POST /api/posts** Update - Hybrid Legacy + Multi-Artikel
   - **Legacy:** Kein `articles` JSON → Single-Post (alter Code)
   - **Multi-Artikel:** Mit `articles` JSON + `articleImages-{index}` Files
   - Multer-Files: `postImages-{index}` (hero) + `articleImages-{index}` (items)
   
   ```typescript
   app.post('/api/posts', requireAdmin, upload.array('files', 40), async (req, res) => {
     // 1. Parse articles JSON (if present)
     const articleDrafts = req.body.articles ? parseArticleDrafts(JSON.parse(req.body.articles)) : [];
     
     // 2. If articles: create multi-article post
     if (articleDrafts.length > 0) {
       const post = await prisma.post.create({
         data: {
           title: req.body.title,
           items: {
             create: articleDrafts.map(article => ({
               title: article.title,
               description: article.description,
               ebayUrl: normalizeOptionalHttpUrl(article.ebayUrl),
               images: {
                 create: /* files für diesen artikel */
               }
             }))
           }
         },
         include: postInclude
       });
     }
     // 3. Else: create legacy single-post
     else { /* ... */ }
   });
   ```

4. **GET /api/posts** & **GET /api/posts/:id** Update
   - Include `items` Relation mit nested `images`
   - OrderBy items.createdAt ascending (chronologische Reihenfolge)
   ```typescript
   const postInclude = {
     images: true,
     items: {
       include: { images: true },
       orderBy: { createdAt: "asc" }
     }
   };
   
   const posts = await prisma.post.findMany({
     include: postInclude,
     orderBy: { createdAt: "desc" }
   });
   ```

#### Änderung: Admin-Form Dynamic Article Input
**Datei:** `frontend/src/admin/AdminForm.tsx`

- **Neue Struktur:**
  ```typescript
  interface ArticleDraft {
    title: string;
    description: string;
    ebayUrl?: string;
    images: File[];
  }
  
  const [articles, setArticles] = useState<ArticleDraft[]>([
    { title: "", description: "", ebayUrl: "", images: [] }
  ]);
  ```

- **Features:**
  - "+ Artikel hinzufügen" Button zum Dynamischen Hinzufügen
  - Pro Artikel: Title, Description, eBay URL (optional), Image Upload
  - FormData Assembly: `articles` JSON + `articleImages-{index}-{fileIndex}` Files

#### Änderung: PostDetailPage - Multi-Artikel Rendering
**Datei:** `frontend/src/pages/PostDetailPage.tsx`

- **Hero Section:** Erste Bilder aus `post.images` (legacy) oder erstes Item
- **Articles Grid/List:**
  ```tsx
  const postItems = post.items ?? [];
  const hasItems = postItems.length > 0;
  
  {hasItems ? (
    <div className="grid gap-8">
      {postItems.map(item => (
        <ArticleSection key={item.id} item={item} />
      ))}
    </div>
  ) : (
    <LegacySinglePostView post={post} />
  )}
  ```

- **Typsicherheit:** `post.items ?? []` (coalescing operator) verhindert undefined-Fehler

---

### Phase 3: eBay Integration (Abgeschlossen)

#### Änderung: eBay URL Feld in Schema
**Datei:** `backend/prisma/schema.prisma`

- **Was:** Optional `ebayUrl String?` Feld auf `PostItem`
- **Migration:** `20260420193000_add_ebay_url_to_post_item`
- **Validierung:** URL muss mit `http://` oder `https://` beginnen

#### Änderung: Admin-Form eBay Input
**Datei:** `frontend/src/admin/AdminForm.tsx`

- **Input-Feld pro Artikel:**
  ```tsx
  <input
    type="url"
    placeholder="https://www.ebay.de/itm/..."
    value={article.ebayUrl || ""}
    onChange={(e) => {
      const updated = [...articles];
      updated[index].ebayUrl = e.target.value;
      setArticles(updated);
    }}
  />
  ```

- **FormData:** eBay URL wird mit im JSON mitgesendet:
  ```typescript
  const articlesJSON = JSON.stringify(
    articles.map(a => ({
      title: a.title,
      description: a.description,
      ebayUrl: a.ebayUrl // Optional Feld
    }))
  );
  formData.append('articles', articlesJSON);
  ```

#### Änderung: eBay Button auf Detailseite
**Datei:** `frontend/src/pages/PostDetailPage.tsx`

- **Button pro Artikel (wenn ebayUrl gesetzt):**
  ```tsx
  {item.ebayUrl && (
    <a
      href={item.ebayUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-block mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
    >
      🛍️ Auf eBay ansehen
    </a>
  )}
  ```

- **Sicherheit:** `rel="noopener noreferrer"` für Cross-Origin-Schutz

#### Änderung: Backend Validation
**Datei:** `backend/src/index.ts`

- `normalizeOptionalHttpUrl()` Funktion validiert URLs:
  ```typescript
  function normalizeOptionalHttpUrl(url?: string): string | undefined {
    if (!url || url.trim() === "") return undefined;
    if (!url.startsWith("http://") && !url.startsWith("https://")) {
      throw new Error("eBay URL muss mit http:// oder https:// beginnen");
    }
    return url;
  }
  ```

---

### Phase 4: Prisma Client Sync Fix (Abgeschlossen)

#### Problem: Windows EPERM Lock auf query_engine DLL
**Symptom:** `PrismaClientValidationError: Unknown field 'items'`

**Root Cause:** Prisma Client regeneration fehlgeschlagen wegen Windows Datei-Lock

**Lösung:**
1. Alle Node-Prozesse kille (TaskKill)
2. `.prisma/client` Verzeichnis löschen
3. `npx prisma generate` neu ausführen

**Resultat:** ✅ Prisma Client v6.3.0 regeneriert mit `ebayUrl` + `items` Feldern

---

## 🗄️ Datenmodell

### Post (ein Artikel)
```
Post {
  id: Int (PK)
  title: String
  description: String
  productType: String?      // clothing, watch oder nicht zugeordnet
  ebayUrl: String?           // optional
  priceCents: Int?           // optionaler Euro-Preis in Cent
  images: Image[]
  createdAt: DateTime
  updatedAt: DateTime
}
```

### Image (Artikelbilder)
```
Image {
  id: Int (PK)
  postId: Int (FK)
  url: String
}
```

---

## 🔌 API-Referenz

### Authentication
- **POST /api/admin/login** - Admin JWT Login
  ```json
  {
    "email": "admin@7t6.de",
    "password": "secure_password"
  }
  ```
  → Response: JWT Token (httpOnly Cookie)

### Artikel
- **GET /api/posts** – `{ ok, posts }` mit Bildern.
- **GET /api/posts/:id** – `{ ok, post }` für einen Artikel.
- **POST /api/posts** – multipart mit `title`, `description`, `productType` (`clothing` oder `watch`), optional `ebayUrl`, `priceCents` und mindestens einem `files`-Bild (Admin).
- **POST /api/uploads/chunk** und **POST /api/posts/chunked** – Upload in Teilen; letzterer erwartet `title`, `description`, `productType`, optional `ebayUrl`, `priceCents` und `uploadedFiles` (Admin; maximal 40 Bilder, je 45 MiB).
- **PUT /api/posts/:id** – JSON mit `title`, `description`, `ebayUrl` und optional `productType` und `priceCents` (Admin). `null` entfernt die jeweilige Zuordnung. `priceCents` ist ein nichtnegativer ganzzahliger Euro-Betrag in Cent; beim Auslassen bleibt der Preis unverändert.
- **POST /api/posts/:id/images** und **DELETE /api/posts/:id/images/:imageId** – Bilder hinzufügen bzw. entfernen (Admin).
- **POST /api/posts/:id/images/chunked** – zuvor in Teilen hochgeladene Bilder an einen bestehenden Artikel anhängen (Admin; maximal 20 Bilder, je 45 MiB).
- **DELETE /api/posts/:id** – Artikel löschen (Admin).

Neue Uploads werden serverseitig auf eine maximale lange Bildkante von 2000 Pixel optimiert. Seitenverhältnis und Zuschnitt bleiben erhalten; Bilder unterhalb dieses Limits werden nicht vergrößert. Je nach Format erfolgt eine verlustbehaftete Komprimierung. Bestehende Dateien können nach einem Build mit `npm run optimize-images --prefix backend` einmalig optimiert werden. Das Skript legt Originalkopien unter `backend/uploads/.originals` beziehungsweise im Produktions-Volume unter `/app/uploads/.originals` ab. Bereits vorhandene Sicherungskopien werden nicht überschrieben; betroffene Dateien werden mit einer Fehlermeldung übersprungen und müssen geprüft werden.

Die Migration `20261130160000_single_product_posts` entfernt die bisherigen Kollektionsfelder: Artikel werden zu einzelnen Beiträgen, der erste behält die bisherige Beitrags-ID. Beiträge ohne Artikel behalten ihren Titel und ihre Beschreibung. Vor einer Migration eine Datenbanksicherung erstellen.

Die Migration `20261202110000_add_product_type` lässt bestehende Artikel zunächst ohne Artikeltyp. Ordne sie im Admin-Bereich als Kleidung oder Uhr zu. Die Größenauswahl wird nur für Kleidung angezeigt.

Die Migration `20261204100000_add_price` lässt bestehende Artikel ohne Preis. Dieser kann im Admin-Bereich eingetragen, geändert oder entfernt werden.

---

## ⚙️ Setup & Installation

### 1. Repo Klonen & Dependencies
```bash
git clone <repo>
cd 7T6

# Frontend
cd frontend
npm install

# Backend (separate Terminal/Tab)
cd ../backend
npm install
```

### 2. Backend Environment Setup
```bash
cd backend
cp .env.example .env  # oder manuell erstellen
```

**Erforderliche Variablen (.env):**
```
# Admin Auth
ADMIN_EMAIL=admin@7t6.de
ADMIN_PASSWORD_HASH=<bcrypt_hash>
JWT_SECRET=<long_random_string_min_32_chars>

# Datenbankpfad (erforderlich, relativ zu backend/prisma)
DATABASE_URL="file:./dev.db"

# File Upload
UPLOAD_DIR=./uploads
```

### 3. Prisma Migrations
```bash
cd backend

# Migrations anwenden
npx prisma migrate deploy
npx prisma generate

# Oder: Fresh Start (löscht Daten!)
npx prisma migrate reset --force
```

### 4. Frontend & Backend Starten
```bash
# Terminal 1: Frontend
cd frontend
npm run dev
# → http://localhost:5173

# Terminal 2: Backend
cd backend
npm run dev
# → http://localhost:4000
```

---

## 🔐 Admin-Konfiguration

### Passwort-Hash Generieren
```bash
node -e "console.log(require('bcryptjs').hashSync('DEIN_PASSWORT', 12))"
```
Output kopieren → in `.env` `ADMIN_PASSWORD_HASH` einfügen

### JWT Secret Generieren
```bash
openssl rand -hex 32
# oder
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```
→ in `.env` `JWT_SECRET` einfügen

### Admin Login
1. Backend & Frontend starten
2. In `frontend/.env` den internen Admin-Pfad setzen (`VITE_ADMIN_ROUTE_SEGMENT`)
3. Browser: `http://localhost:5173/<VITE_ADMIN_ROUTE_SEGMENT>`
  - Beispiel mit Standardwert: `http://localhost:5173/zugang-7t6-admin`
4. Credentials eingeben (aus `.env`)
5. → Redirect zu `/<VITE_ADMIN_ROUTE_SEGMENT>/panel` (Post-Management)

---

## 🎯 Nutzung & Workflows

### Workflow 1: Neuen Artikel erstellen
1. Admin Login
2. Artikeltitel, Beschreibung, Artikeltyp und optional Preis und eBay-Link eingeben.
3. Bilder auswählen und in die gewünschte Reihenfolge bringen.
4. Veröffentlichen; jeder weitere Artikel erhält einen eigenen Beitrag.
5. Unter „Bestehende Artikel“ lassen sich Titel, Beschreibung, Artikeltyp, Bilder, Preis und eBay-Link bearbeiten. Neu hochgeladene Bilder werden sofort hinzugefügt; markierte Bilder werden beim Speichern entfernt.
6. Im Beschreibungsfeld Text markieren und „Fett“ wählen oder Zeilen markieren und „Aufzählung“ wählen. Die Vorschau zeigt die Formatierung; unter „Details“ erscheint die vollständige Beschreibung.

### Workflow 2: Einzelne Artikel-Images hochladen
1. Admin Form: Bilder für den Artikel auswählen
2. Reihenfolge im Formular mit "Hoch/Runter" festlegen
3. Maximal 40 Dateien pro neuem Artikel
4. Server speichert in `/backend/uploads/`
5. Path: `/uploads/TIMESTAMP-FILENAME.jpg`

### Workflow 3: eBay Links pro Artikel
1. Admin Form: Optional eBay-URL pro Artikel eingeben
2. Backend validiert: Muss mit `http://` oder `https://` beginnen
3. Detailseite: Zeigt "Go to eBay" (nur wenn URL gesetzt)
4. Klick → öffnet eBay-Listing in neuem Tab

---

## 📌 Wichtige Hinweise

1. **Prisma und Docker:** Prisma 7 benötigt `prisma.config.ts` und den SQLite-Adapter. Das bestehende Docker-Volume überdeckt `/app/prisma` inklusive Schema und Migrationen: Vor einem Update Schema und Migrationen nach einer Datenbanksicherung in das Volume kopieren. `DATABASE_URL=file:./prisma/prod.db` verweist weiterhin auf `/app/prisma/prisma/prod.db`. Die SQLite-Zeitstempel bleiben mit Prisma 6 kompatibel.

2. **Local File Storage:** Uploads landen in `backend/uploads/`. Für Production: zu Azure Blob Storage oder AWS S3 migrieren

3. **Migration:** Frühere Artikel einer Kollektion werden in getrennte Beiträge überführt; die bisherigen Kollektions-Texte werden dabei entfernt.

4. **Image Performance:** Neue Uploads werden mit Sharp bei Bedarf auf maximal 2000 Pixel lange Bildkante optimiert. Bestehende Bilder können nach Sicherung separat optimiert werden; siehe [API-Referenz](#-api-referenz).

5. **TypeScript:** Frontend mit Vite, Backend mit tsx für den Entwicklungsstart.

---

## 🐛 Troubleshooting

### Prisma Client Validation Error
**Problem:** "Unknown field 'items'" oder "Unknown argument 'ebayUrl'"
**Lösung:**
```bash
# Kill alle Node-Prozesse
taskkill /F /IM node.exe

# Regenerieren
cd backend
rm -rf node_modules/.prisma/client
npx prisma generate

# Starten
npm run dev
```

### Frontend Build Fehler
```bash
cd frontend
npm run build  # Test Build
npx tsc --noEmit  # Type Check
```

### Backend Type Fehler
```bash
cd backend
npx tsc --noEmit
```

---

**Version:** 1.0.0 (April 2026)  
**Letzter Update:** Einzelne Artikelbeiträge mit eBay Integration
**Betriebsstatus:** Ein Deployment ist vorhanden; sein aktueller Sicherheits- und Betriebszustand muss anhand der [Checkliste](DEPLOYMENT_SECURITY_CHECKLIST_STRATO.md) auf dem Server geprüft werden.
