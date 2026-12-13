# ARSIPNAS — Digital Corporate Administration & Document Management System

Platform simulasi administrasi perusahaan milik **PT. MNA CIPTA PERSADA**.
Semua perusahaan, surat, nomor, dan tanda tangan bersifat **fiktif**. Setiap dokumen memuat watermark
**"DOKUMEN SIMULASI — TIDAK BERLAKU SECARA HUKUM"**.

> Status jujur: ini adalah **fondasi + fitur prioritas** (Tahap 1, 2, 5 dan sebagian 6/7).
> Lihat bagian "Status Pengerjaan" di bawah untuk daftar yang sudah dan belum selesai.

---

## 1. Arsitektur Sistem

```
Browser (React + Vite + TS + Tailwind)
   │  Firebase Web SDK
   ├── Firebase Auth ........ identitas pengguna
   ├── Cloud Firestore ...... data + Security Rules (RBAC per perusahaan)
   └── Firebase Storage ..... lampiran/PDF arsip (Storage Rules)
Vercel ......................... hosting statis (SPA)
```

Prinsip:
- **Isolasi perusahaan**: setiap dokumen punya `companyId`. Hak akses ditentukan dokumen
  `companies/{companyId}/members/{uid}` yang hanya bisa ditulis Owner/Super Admin — bukan field di client.
- **Super Admin** ditentukan lewat **custom claim** `superAdmin: true` (di-set lewat skrip Admin SDK,
  lihat `scripts/set-super-admin.mjs`). Tidak bisa diperoleh dengan mengubah data di browser.
- **Penomoran** memakai `runTransaction` Firestore sehingga tidak ada nomor ganda.
- **Immutability arsip**: dokumen berstatus `issued/archived` tidak bisa diubah isinya (Rules), perubahan
  tercatat di `audit_logs` dan subkoleksi `revisions`.
- Pembuatan PDF dilakukan di client (html2canvas + jsPDF) dan cetak lewat CSS `@page A4`.

## 2. Struktur Folder

```
arsipnas/
├── index.html
├── package.json / vite.config.ts / tsconfig.json
├── tailwind.config.js / postcss.config.js
├── vercel.json / firebase.json / .env.example
├── firestore.rules / firestore.indexes.json / storage.rules
├── scripts/set-super-admin.mjs
└── src/
    ├── main.tsx, App.tsx
    ├── config/        firebase.ts, constants.ts
    ├── types/         index.ts
    ├── contexts/      AuthContext.tsx
    ├── services/      numbering.ts, documents.ts, audit.ts, companies.ts
    ├── utils/         format.ts, pdf.ts
    ├── layouts/       AppLayout.tsx
    ├── components/    ui.tsx (Button, Badge, Card, Field, Toast)
    ├── styles/        index.css
    ├── hooks/         useCompanyDocuments.ts
    ├── pages/         Landing.tsx, AuthPages.tsx (Login/Register/Forgot), Verify.tsx
    └── features/
        ├── dashboard/   DashboardPage.tsx
        ├── companies/   CompaniesPage.tsx
        ├── documents/   templates.ts, DocumentCreatorPage.tsx, DocumentPreview.tsx, DocumentsListPage.tsx, DocumentDetailPage.tsx
        ├── approvals/   ApprovalsPage.tsx
        └── (employees, organization, archives, reports — belum dibangun)
```

## 3. Desain Firestore

| Koleksi | Doc ID | Field utama |
|---|---|---|
| `users` | uid | displayName, email, status, createdAt |
| `companies` | auto | code, name, field, address, email, phone, foundedAt, status, ownerId, createdAt |
| `companies/{id}/members` | uid | role (`owner/direktur/hrd/sekretaris/manager/staff`), departmentId, createdAt |
| `departments` | auto | companyId, name, headPositionId |
| `positions` | auto | companyId, title, departmentId, parentPositionId, level |
| `employees` | auto | companyId, employeeNo, fullName, positionId, departmentId, email, phone, joinedAt, status, supervisorId |
| `documents` | auto | companyId, category, type, number, subject, recipient, sender, signerName, signerTitle, body, date, status, createdBy, verifyCode, issuedAt, fields{} |
| `documents/{id}/revisions` | auto | snapshot, by, at, note |
| `approvals` | auto | companyId, documentId, step, requiredRole, action, note, by, at |
| `document_sequences` | `{companyId}_{CATEGORY}_{YEAR}` | companyId, category, year, last |
| `document_templates` | typeKey | label, category, fields[] (override oleh Super Admin) |
| `incoming_letters` / `outgoing_letters` | auto | companyId, agendaNo, date, party, subject, status, attachments |
| `archives` | auto | companyId, documentId, folder, category |
| `notifications` | auto | companyId, toUid, message, read, at |
| `verifications` | kode verifikasi | companyId, companyName, number, typeLabel, status, simulation, issuedAt (get publik, tanpa list) |
| `audit_logs` | auto | companyId, actorId, action, target, meta, at (append-only) |
| `company_settings` | companyId | numberFormat, resetYearly, approvalChain[] |

Format nomor default: `{seq}/MNA-ARS/{CAT}/{ROMAN_MONTH}/{YEAR}` → `001/MNA-ARS/SK/XII/2026`.

## 4. Halaman

`/` Landing · `/login` · `/register` · `/forgot-password` · `/app` Dashboard · `/app/companies` ·
`/app/documents` (daftar) · `/app/documents/new` (Document Creator) · `/app/documents/:id` (preview/PDF/print) ·
`/app/approvals` · (rencana: organization, employees, incoming, outgoing, archive, reports, settings, admin, `/verify/:code`).

## 5. Alur Pengguna Utama

1. Daftar/login → buat perusahaan (otomatis jadi **Owner**).
2. Document Creator → pilih perusahaan → jenis dokumen → isi formulir dinamis → **Simpan Draft**
   (nomor dibuat otomatis dalam transaksi).
3. Preview A4 → **Kirim untuk Persetujuan** → rantai Staff → Supervisor/Manager → Direktur.
4. Persetujuan: Setujui / Minta Revisi / Tolak, semua tercatat di `approvals` + `audit_logs`.
5. Setelah semua tahap disetujui → **Terbitkan** (kode verifikasi dibuat) → Download PDF / Print.

## 6. Panduan Setup

### a. Firebase
1. https://console.firebase.google.com → **Add project** (mis. `arsipnas-sim`).
2. **Build → Authentication → Get started** → aktifkan **Email/Password**.
3. **Build → Firestore Database → Create database** (mode production, pilih region terdekat, mis. `asia-southeast2`).
4. **Build → Storage → Get started**.
5. **Project settings → Your apps → Web (</>)** → daftarkan app, salin config ke `.env` (lihat `.env.example`).
6. Pasang Rules:
   ```bash
   npm i -g firebase-tools
   firebase login
   firebase use --add          # pilih project
   firebase deploy --only firestore:rules,firestore:indexes,storage
   ```

### b. Jalankan lokal
```bash
cd arsipnas
cp .env.example .env            # isi nilai Firebase
npm install
npm run dev                     # http://localhost:5173
```

### c. Super Admin
1. Daftar akun biasa di aplikasi.
2. Project settings → **Service accounts → Generate new private key** → simpan sebagai `scripts/serviceAccount.json` (JANGAN di-commit).
3. `node scripts/set-super-admin.mjs email@anda.com` lalu logout/login ulang.

### d. Deploy Vercel
1. Push ke GitHub → https://vercel.com → **Add New Project** → pilih repo.
2. Framework: **Vite**. Isi Environment Variables sesuai `.env.example`.
3. Deploy. `vercel.json` sudah menangani routing SPA.
4. Firebase Console → Authentication → Settings → **Authorized domains** → tambahkan domain Vercel Anda.

## 7. Status Pengerjaan

**Selesai (kode ada, belum diuji karena tidak ada akses install paket di lingkungan pembuatan):**
- Fondasi, routing, layout, branding
- Auth: login, register, logout, lupa password, sesi
- RBAC: model `members`, Firestore Rules, Storage Rules, custom claim Super Admin
- Perusahaan: tambah (otomatis Owner), daftar
- Document Creator: 28 jenis dokumen, formulir dinamis, penomoran transaksional,
  preview A4 + watermark + QR verifikasi, PDF, print
- Approval workflow bertingkat + riwayat + audit log + notifikasi (data tersimpan; belum ada UI lonceng)
- Halaman verifikasi publik `/verify/:code` (koleksi `verifications`)
- Arsip dasar: dokumen terbit bisa diarsipkan; pencarian/filter lewat halaman Dokumen & Arsip
- Dashboard dengan data nyata dari Firestore

**Belum dibangun (jujur):**
Struktur organisasi (bagan), manajemen pegawai, surat masuk/keluar, arsip digital penuh (folder,
preview PDF dari Storage), laporan + ekspor CSV/PDF,
panel Super Admin, notifikasi UI, Cloud Functions, data demo otomatis.
Urutan lanjutan yang disarankan: Pegawai → Organisasi → Surat Masuk/Keluar → Arsip → Verifikasi → Laporan → Admin.

> Batasan keamanan yang perlu diketahui:
> - Urutan rantai persetujuan (Manager → Direktur) ditegakkan di client; Rules hanya membatasi peran per transisi status
>   (mis. status `approved` hanya Owner/Direktur). Untuk penegakan ketat, pindahkan transisi ke Cloud Function.
> - Kolom `chain`/`approvalStep` dapat diubah pembuat dokumen saat draft; belum divalidasi di Rules.
> - PDF dipotong per tinggi halaman, sehingga satu baris teks bisa terbelah di batas halaman.
> - Cetak langsung memakai CSS A4; nomor halaman cetak bergantung header/footer browser (PDF memiliki penomoran sendiri).
> - Kode belum dikompilasi/diuji: lingkungan pembuatan tidak punya akses install paket. Jalankan `npm install && npm run build` dan laporkan error bila ada.

> Catatan: pada versi ini penomoran memakai transaksi client agar berjalan di paket Firebase gratis (Spark).
> Untuk keamanan lebih ketat, pindahkan ke Cloud Function callable (butuh paket Blaze).
