# Entity Relationship & Data Model (`ERD.md`)

Dokumentasi struktur koleksi **Cloudflare R2**, **Cloudflare DNS**, dan **Firebase Firestore** yang digunakan oleh `dashboard-oktaa` (dan dikonsumsi oleh website publik `Oktaa` / `hi.oktaa.my.id`).

---

## 1. Entity Relationship Diagram

```mermaid
erDiagram
    PROFILE {
        string id PK "Singleton: Z1EYXQESzJttuFME0wuT"
        string name
        string username
        string bio
        string website
        string profilePicture "R2 CDN URL"
        json socialMedia "instagram, linkedin, spotify, github, mail, tiktok"
        json sortSettings "field, direction"
        json categorySortSettings "per-category sort/manual order"
        timestamp updatedAt
    }

    PROJECT {
        string id PK "Auto-generated Firestore ID"
        string title
        string type "Website | Mobile | Other"
        string year "e.g. 2025 or 2025 - Present"
        string image "R2 CDN URL"
        string description "EN"
        string description_id "ID (optional)"
        string link "Live/Repo URL"
        string[] technology
    }

    EXPERIENCE {
        string id PK "Auto-generated Firestore ID"
        string company
        string role
        string year
        string description "EN"
        string description_id "ID (optional)"
        string logo "R2 CDN URL"
        string link
        string[] techStack
    }

    LINK {
        string id PK "Auto-generated Firestore ID"
        string shortUrl UK "Unique slug (/:shortUrl)"
        string originalUrl
        boolean useMultipleUrls
        json[] multipleUrls "url, name"
        string nameUrl
        string category "Logical group for Portal & Categories page"
        string description
        number price
        boolean showToPortal
        boolean isPinned
        boolean showConfirmationPage
        json confirmationPageSettings "customMessage"
        number clicks
        json deviceStats "desktop, mobile, tablet"
        json browserStats "map<browser, count>"
        json geoStats "map<country, count>"
        json refererStats "map<referer, count>"
        string createdAt
        string updatedAt
    }

    API_ENDPOINT {
        string id PK "Auto-generated Firestore ID"
        string name
        string slug UK "Served at /api/:slug"
        string method "GET | POST"
        json[] fields "fieldName, type, required, defaultValue"
    }

    R2_OBJECT {
        string pathname PK "Object key in Cloudflare R2"
        string url "Public CDN URL"
        string filename
        number size
        string contentType
        string uploadedAt
    }

    DNS_RECORD {
        string id PK "Cloudflare DNS Record ID"
        string name "Subdomain (*.oktaa.my.id)"
        string type "A | CNAME"
        string content "Target IP or Hostname"
    }

    PROFILE ||--o{ LINK : "configures categorySortSettings"
    R2_OBJECT ||--o{ PROJECT : "referenced by image"
    R2_OBJECT ||--o{ EXPERIENCE : "referenced by logo"
    R2_OBJECT ||--o| PROFILE : "referenced by profilePicture"
```

---

## 2. Firestore Collections Detail

| Collection Name | Service Module | Pola Akses | Catatan |
| :--- | :--- | :--- | :--- |
| `profile` | `src/lib/service/profiles/profile.ts` | Singleton (`Z1EYXQESzJttuFME0wuT`) | Menyimpan identitas owner, social media, dan konfigurasi urutan kategori portal |
| `projects` | `src/lib/service/projects/project.ts` | Full CRUD | Ditampilkan di dashboard, diekspor ke Portfolio PDF, dan dibaca oleh `hi.oktaa.my.id` |
| `experience` | `src/lib/service/experiences/experience.ts` | Full CRUD | Pengalaman kerja & organisasi (bilingual `description` & `description_id`) |
| `links` | `src/lib/service/links/link.ts` | Full CRUD + Query by `shortUrl` + Category merge | Mendukung single/multiple URL, analitik klik, dan grouping berdasarkan field `category` |
| `api_endpoints` | `src/lib/service/apiEndpoints/apiEndpoint.ts` | Full CRUD + Query by `slug` | Skema endpoint dinamis yang langsung aktif di `/api/[slug]` |
| `path_routes` | `src/lib/service/pathRoutes/pathRoute.ts` | Full CRUD + Query active | Mapping path routing `web.oktaa.my.id/<slug>` untuk Cloudflare Worker |

---

## 3. External Data Stores

1. **Cloudflare R2 (`storageService.ts`)**:
   - Menyimpan gambar proyek, logo pengalaman, dan foto profil.
   - URL publik diarahkan melalui `cdn.oktaa.my.id` / `cdn2.oktaa.my.id`.
2. **Cloudflare DNS (`subdomain.ts`)**:
   - Tidak disimpan di Firestore; dibaca & dimutasi langsung via Cloudflare Zone DNS API untuk record `A` dan `CNAME`.
