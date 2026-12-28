# PRD & Rancangan Teknis — Podmesh

| Field           | Isi                                                                                       |
| --------------- | ----------------------------------------------------------------------------------------- |
| Produk          | **Podmesh** (nama kerja)                                                                  |
| Versi dokumen   | 1.1 — Draft untuk review                                                                  |
| Status          | Prototipe single-user sudah jalan (`whiteboard.html`); dokumen ini merancang produk penuh |
| Pemilik         | Product & Engineering                                                                     |
| Backend pilihan | **TypeScript (Node.js 22 + Fastify)** — lihat §2.1                                        |
| Platform        | **Web** (browser) + **Desktop Linux** (AppImage, Tauri 2) — lihat §2.15                   |
| Target rilis GA | 16 minggu dari kickoff                                                                    |

---

## 0. Ringkasan Eksekutif

**Satu kalimat:** Podmesh adalah whiteboard kolaboratif yang cara pakainya seperti draw.io/tldraw, tapi model datanya Mermaid — jadi setiap diagram bisa langsung di-export jadi konteks untuk coding agent.

**Kenapa ini ada:** Coding agent (Claude Code, Cursor, Codex, dll) butuh konteks struktur sistem yang padat. Menulis Mermaid manual itu cepat tapi tidak enak untuk berpikir visual; menggambar di draw.io enak tapi hasilnya gambar mati yang tidak bisa dipakai agent. Produk ini menutup celah itu: **menggambar bebas di kanvas → tersimpan sebagai Mermaid → satu klik jadi prompt/spec untuk agent.**

**Platform:** Podmesh tersedia sebagai **web app** di browser dan **aplikasi desktop Linux (AppImage)** berbasis Tauri 2 yang memakai kode editor yang sama, bisa jalan offline penuh, dan punya penyimpanan lokal sendiri.

**Yang sudah terbukti di prototipe:** kanvas SVG + palet 11 bentuk + grup, konektor via port, edit inline, auto layout, round-trip Mermaid (import/export) yang idempoten, panel export `.mmd` + prompt agent. Semua jalan offline dalam satu file HTML.

**Yang dibangun di produk penuh:** akun & cloud save, share link, kolaborasi realtime (CRDT), version history, template, REST API + API key, MCP server & CLI untuk agent, billing.

---

# BAGIAN 1 — PRD

## 1.1 Latar Belakang & Masalah

Tim engineering makin sering memakai coding agent untuk kerja arsitektur: bikin service baru, refactor modul, dokumentasi. Dua masalah yang berulang:

1. **Agent tidak punya peta.** Prompt teks panjang cepat basi dan susah direview manusia. Diagram yang ada biasanya di draw.io/Figma — formatnya gambar, bukan teks, jadi tidak bisa ditempel ke agent.
2. **Menulis Mermaid manual tidak natural untuk eksplorasi.** Mermaid bagus sebagai *output*, tapi buruk sebagai *medium berpikir*: mengubah struktur berarti mengedit teks dan membayangkan layoutnya. Padahal orang berpikir dengan menempel, menggeser, dan menarik garis.

**Peluang:** Mermaid adalah format de-facto untuk diagram-as-code dan sudah dipahami LLM. Sementara itu belum ada editor visual yang (a) terasa seperti whiteboard, (b) menjamin output Mermaid yang valid dan stabil, dan (c) punya jalur export khusus ke coding agent (prompt siap pakai, file `.mmd`, MCP).

## 1.2 Visi & Positioning

> **Visi:** "Diagram yang kamu gambar adalah kode yang dibaca agent kamu."

| Dimensi                  | Podmesh           | draw.io / FigJam        | Mermaid teks murni |
| ------------------------ | ---------------------------- | ----------------------- | ------------------ |
| Cara input               | Drag komponen visual         | Drag komponen visual    | Tulis sintaks      |
| Output                   | Mermaid valid + prompt agent | PNG/SVG/XML proprietary | Mermaid            |
| Bisa dibaca coding agent | Ya, langsung                 | Tidak                   | Ya                 |
| Enak untuk eksplorasi    | Ya                           | Ya                      | Tidak              |
| Round-trip               | Kanvas ↔ Mermaid idempoten   | —                       | —                  |

**Positioning statement:** Untuk engineer dan tech lead yang memakai coding agent, Podmesh adalah whiteboard visual yang menghasilkan Mermaid sebagai source of truth — bukan gambar mati — sehingga diagram bisa langsung jadi instruksi kerja agent.

## 1.3 Target Pengguna & Persona

| Persona                                               | Deskripsi                                        | Job to be done                                                                 | Nilai utama                                               |
| ----------------------------------------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------ | --------------------------------------------------------- |
| **P1 — Tech Lead / Staff Engineer** ("Rina", 32)      | Desain sistem, review arsitektur, onboarding tim | "Aku mau jelasin arsitektur ke agent dan ke tim tanpa nulis dokumen 3 halaman" | Diagram cepat → prompt agent → hasil kode sesuai struktur |
| **P2 — Product Engineer** ("Bima", 26)                | Pakai Cursor/Claude Code harian, suka CLI        | "Beri agent peta modul sebelum minta implementasi"                             | Export `.mmd` / MCP / copy prompt                         |
| **P3 — Engineering Manager / Konsultan** ("Sari", 38) | Presentasi arsitektur ke klien/stakeholder       | "Gambar yang bisa direvisi cepat dan didokumentasikan"                         | Template, share link, version history                     |

**Segmen awal (beachhead):** tim produk 5–50 engineer yang sudah pakai coding agent minimal harian. Bukan enterprise dulu.

## 1.4 Goals & Non-Goals

**Goals (12 bulan pertama):**

- G1 — Time-to-first-diagram < 60 detik untuk user baru (drag 3 komponen, 1 konektor, export).
- G2 — 100% output Mermaid valid dan idempoten untuk subset yang didukung (round-trip test corpus).
- G3 — Export ke agent jadi kebiasaan: ≥ 40% board aktif pernah di-export dalam 7 hari.
- G4 — Kolaborasi realtime terasa instan: sync p95 < 150 ms satu region.
- G5 — Retensi D30 ≥ 25% untuk workspace yang mengaktifkan 2+ anggota.
- G6 — Paritas platform: aplikasi desktop Linux (AppImage) punya fitur editor/export yang sama dengan web, ukuran AppImage < 25 MB, dan bisa dipakai offline penuh.

**Non-Goals (v1):**

- Bukan pengganti Figma untuk mockup UI / ilustrasi bebas.
- Bukan editor Mermaid lengkap (sequence, state, class, ER, gantt) di MVP — hanya flowchart/graph. Tipe lain menyusul di Fase 3.
- Bukan platform BI / dashboard.
- Tidak menjual model AI sendiri; integrasi dengan agent lewat file/prompt/MCP.
- Tidak ada aplikasi mobile native di tahun pertama (responsive view + read-only share cukup).
- Desktop hanya untuk **Linux (AppImage)** di v1; Windows dan macOS tidak ditargetkan sebelum pasca-GA.

## 1.5 Prinsip Produk

1. **Kanvas dulu, kode belakangan.** Semua aksi utama bisa dilakukan tanpa menyentuh teks. Panel kode adalah cermin, bukan gerbang.
2. **Mermaid adalah kontrak.** Apa pun yang terjadi di kanvas harus bisa diserialisasi ke Mermaid valid; apa pun yang diimpor harus bisa digambar ulang.
3. **Posisi bukan semantik.** Koordinat x/y tidak masuk Mermaid; yang masuk hanya struktur. Layout boleh berubah tanpa mengubah kode.
4. **Deterministik.** Serializer harus menghasilkan output stabil untuk model yang sama (urutan tetap, quoting konsisten) supaya diff di git/PR bersih.
5. **Local-first, cloud-optional.** Edit tetap jalan saat offline; sinkron saat online.

## 1.6 Scope & Prioritas

| ID   | Fitur                                               | Prioritas         | Fase | Status di prototipe        |
| ---- | --------------------------------------------------- | ----------------- | ---- | -------------------------- |
| F-01 | Kanvas: pan, zoom, drag, select, delete, undo/redo  | P0                | 1    | Sebagian (belum undo/redo) |
| F-02 | Palet 11 bentuk + container grup                    | P0                | 1    | Sudah                      |
| F-03 | Konektor: port 4 sisi, label, panah, gaya garis     | P0                | 1    | Sudah                      |
| F-04 | Edit inline (double-click) + inspector              | P0                | 1    | Sudah                      |
| F-05 | Auto layout berlapis (TD/LR/BT/RL)                  | P0                | 1    | Sudah                      |
| F-06 | Mermaid round-trip: import teks/file, export `.mmd` | P0                | 1    | Sudah                      |
| F-07 | Export agent: Copy Mermaid, prompt siap tempel      | P0                | 1    | Sudah                      |
| F-08 | Akun + cloud save (workspace, board)                | P0                | 1    | Belum                      |
| F-09 | Share link (view / edit)                            | P0                | 1    | Belum                      |
| F-10 | Kolaborasi realtime + presence (kursor, seleksi)    | P0                | 2    | Belum                      |
| F-11 | Version history + restore                           | P1                | 2    | Belum                      |
| F-12 | Galeri template                                     | P1                | 2    | Belum                      |
| F-13 | Offline mode (IndexedDB)                            | P1                | 2    | Belum                      |
| F-14 | REST API + API key                                  | P1                | 2    | Belum                      |
| F-15 | Komentar pada node                                  | P2                | 3    | Belum                      |
| F-16 | MCP server + CLI (`npx podmesh`)              | P0 (diferensiasi) | 3    | Belum                      |
| F-17 | Tipe diagram lain (sequence, ER, state)             | P2                | 3+   | Belum                      |
| F-18 | Team billing, SSO, audit log                        | P2                | 3    | Belum                      |
| F-19 | AI assist (teks → diagram, diagram → task list)     | P2                | 3+   | Belum                      |
| F-20 | Aplikasi desktop Linux (Tauri 2, AppImage, offline) | P0 (multiplatform) | 2    | Belum                      |

**Definisi MVP (rilis Fase 1, minggu 8):** F-01 s/d F-09 (web). Satu user bisa bikin diagram, simpan di cloud, share link, dan export ke agent. Kolaborasi realtime masuk Fase 2 (minggu 12) dan jadi syarat GA; aplikasi desktop Linux (F-20) juga rilis di Fase 2 dan wajib ada saat GA.

## 1.7 User Stories & Acceptance Criteria

### US-01 — Menggambar dari palet (F-01, F-02)

> Sebagai tech lead, aku ingin drag komponen ke kanvas dan menyusunnya bebas, supaya aku bisa berpikir visual tanpa menulis kode.

**Acceptance criteria:**

- [ ] Palet menampilkan 11 bentuk + 1 container grup; drag ke kanvas menaruh node di titik drop (bukan di tengah).
- [ ] Klik item palet menaruh node di tengah viewport.
- [ ] Node bisa digeser; posisi tersimpan per board.
- [ ] Double-click kanvas kosong membuat kotak baru dan langsung masuk mode edit teks.
- [ ] Undo/redo mencakup tambah, hapus, geser, edit label, ubah bentuk/warna, dan perubahan konektor (minimal 50 langkah per sesi).
- [ ] 500 node + 750 edge tetap ≥ 50 fps saat drag di laptop mid-range (Chrome, 1440×900).

### US-02 — Menyambungkan komponen (F-03)

> Sebagai engineer, aku ingin menarik garis dari satu komponen ke komponen lain dan memberi label, supaya alurnya jelas.

**Acceptance criteria:**

- [ ] Hover/selected node menampilkan 4 port (atas, kanan, bawah, kiri).
- [ ] Drag dari port ke node lain membuat edge; lepas di area kosong membatalkan.
- [ ] Edge punya label opsional, 3 jenis ujung (panah, garis, dua panah), 3 gaya (solid, dotted, tebal).
- [ ] Edge bisa dipilih, dihapus, dan arahnya ditukar.
- [ ] Label edge tampil di tengah kurva dengan halo supaya terbaca di atas garis.
- [ ] Edge mengikuti node saat node digeser (routing ulang otomatis).

### US-03 — Grup / container (F-02)

> Sebagai tech lead, aku ingin mengelompokkan komponen ke dalam kotak bernama, supaya batas layanan/domain terlihat.

**Acceptance criteria:**

- [ ] Drag container ke kanvas membuat grup kosong berukuran 320×210; node yang sudah berada di dalamnya otomatis jadi anggota.
- [ ] Node yang di-drop/digeser ke dalam frame grup menjadi anggota; keluar frame melepas keanggotaan.
- [ ] Frame menyesuaikan ukuran mengelilingi anggota; grup kosong mempertahankan posisi terakhir.
- [ ] Grup bisa digeser utuh (semua anggota ikut), judul bisa diedit, grup bisa dihapus tanpa menghapus node.
- [ ] Satu node hanya boleh jadi anggota satu grup.

### US-04 — Mermaid bolak-balik (F-06)

> Sebagai engineer, aku ingin kode Mermaid yang dihasilkan selalu valid dan bisa diimpor balik tanpa kehilangan struktur.

**Acceptance criteria:**

- [ ] Subset yang didukung: `flowchart`/`graph` arah TD/TB/BT/LR/RL; 13 bentuk; edge dengan 3 panah × 3 gaya + label; `classDef`, `class`, `style`, `linkStyle`; `subgraph` (termasuk kosong).
- [ ] `serialize(parse(x))` idempoten: output pertama = output kedua untuk seluruh test corpus (≥ 150 snippet).
- [ ] Label dengan karakter `[]{}()|<>=;:"#` atau spasi di awal/akhir di-quote otomatis dan tetap valid.
- [ ] Import dari teks/file `.mmd` menampilkan error baris yang jelas bila sintaks salah; kanvas tidak berubah saat gagal.
- [ ] Node tanpa label diserialisasi sebagai id telanjang (`N1`), bukan `N1[]`.
- [ ] Serializer deterministik: urutan node/edge/class mengikuti urutan model, bukan iterasi hash.


### US-05 — Export ke coding agent (F-07)

> Sebagai product engineer, aku ingin menyalin diagram sebagai prompt siap pakai untuk Claude Code/Cursor.

**Acceptance criteria:**

- [ ] Tombol **Copy Mermaid** menyalin kode `.mmd` mentah ke clipboard + toast konfirmasi.
- [ ] Tab **Prompt agent** menampilkan kode dalam blok ```` ```mermaid ```` plus aturan (id = nama node, label relasi = kondisi, dotted = async, classDef = peran, hormati subgraph) dan bisa dicopy sekali klik.
- [ ] **Export `.mmd`** mengunduh file `diagram.mmd`; nama file bisa diganti di dialog export (P1).
- [ ] Prompt builder punya mode `ringkas` (default) dan `detail` (menyebutkan setiap edge satu per satu) — P1.
- [ ] Clipboard gagal (browser lama) → fallback `execCommand('copy')` tetap berhasil.

### US-06 — Akun & cloud save (F-08)

> Sebagai user, aku ingin diagram tersimpan di akunku dan bisa dibuka dari perangkat lain.

**Acceptance criteria:**

- [ ] Login via GitHub atau Google (OAuth) dan magic link email; sesi cookie httpOnly 30 hari.
- [ ] Board tersimpan otomatis (debounce ≤ 2 detik setelah perubahan terakhir) dan bertahan setelah reload.
- [ ] Daftar board per workspace dengan judul, thumbnail, updated_at, pencarian judul.
- [ ] Free plan: maksimal 3 board per workspace; saat limit tercapai muncul dialog upgrade, bukan error diam-diam.
- [ ] Hapus board → soft delete 30 hari, bisa dipulihkan dari trash.

### US-07 — Share link (F-09)

> Sebagai tech lead, aku ingin membagikan diagram ke orang yang belum punya akun.

**Acceptance criteria:**

- [ ] Link share dengan peran `viewer` atau `editor`, opsional expiry (1/7/30 hari) dan opsional password.
- [ ] Viewer bisa pan/zoom, melihat kode Mermaid (read-only), dan copy; tidak bisa mengubah apa pun.
- [ ] Editor anonim bisa mengedit lewat link; perubahan tercatat di history sebagai "Guest".
- [ ] Mencabut link langsung memutus akses (WS koneksi aktif ditutup dalam ≤ 5 detik).

### US-08 — Kolaborasi realtime (F-10)

> Sebagai tim, kami ingin melihat perubahan satu sama lain saat itu juga, tanpa tombol save.

**Acceptance criteria:**

- [ ] Dua user membuka board yang sama: perubahan node/label/edge/posisi muncul di layar lain p95 < 150 ms (satu region).
- [ ] Kursor dan seleksi user lain tampil dengan warna dan nama; hilang setelah 30 detik idle.
- [ ] Edit bersamaan pada node berbeda tidak saling menimpa; edit bersamaan pada node yang sama resolve konsisten (last-writer-wins per field via CRDT) tanpa error.
- [ ] Reconnect otomatis setelah koneksi putus; perubahan offline di-merge tanpa duplikasi.
- [ ] Tidak ada update yang hilang: setiap perubahan klien yang sudah di-ack tampil di semua klien lain.

### US-09 — Version history (F-11)

> Sebagai tech lead, aku ingin melihat versi lama diagram dan mengembalikannya.

**Acceptance criteria:**

- [ ] Snapshot otomatis dibuat saat: perubahan pertama setelah 10 menit idle, setiap 100 update, dan manual ("Simpan versi").
- [ ] Daftar versi menampilkan waktu, pembuat, dan diff ringkas (node/edge ditambah/dihapus/diubah).
- [ ] Restore membuat versi baru (non-destruktif), bukan menimpa history.
- [ ] Retensi: Free 7 hari, Pro 90 hari, Team 1 tahun.

### US-10 — Template (F-12)

> Sebagai user baru, aku ingin mulai dari contoh yang relevan, bukan kanvas kosong.

**Acceptance criteria:**

- [ ] Minimal 12 template awal: arsitektur 3-tier, microservices, event-driven, CI/CD pipeline, auth flow, data pipeline, agent/RAG flow, on-prem network, dll.
- [ ] Template dirender dari Mermaid; memilih template membuat board baru (tidak menimpa board lain).
- [ ] Template workspace bisa disimpan dari board yang ada.

### US-11 — MCP & CLI untuk agent (F-16)

> Sebagai engineer yang pakai Claude Code/Cursor, aku ingin agent bisa membaca diagram langsung dari workspace-ku.

**Acceptance criteria:**

- [ ] MCP server (Streamable HTTP) dengan tool: `list_boards`, `get_board` (JSON model), `export_mermaid`, `create_board` (dari Mermaid), `search_boards`.
- [ ] Autentikasi MCP pakai API key workspace; scope `read` atau `read:write`.
- [ ] CLI `npx podmesh export <board-id> --format mmd|prompt|json` dan `import <file.mmd>`.
- [ ] Contoh konfigurasi untuk Claude Code / Cursor ada di dokumentasi; time-to-connect < 2 menit.

### US-12 — Aplikasi desktop Linux (F-20)

> Sebagai engineer yang kerja di Linux, aku ingin Podmesh bisa dibuka sebagai aplikasi desktop tanpa browser, tetap bisa edit offline, dan file `.mmd` bisa dibuka langsung dari file manager.

**Acceptance criteria:**

- [ ] Satu file `.AppImage` (x86_64; arm64 opsional) jalan di Ubuntu 22.04+, Debian 12+, Fedora 38+ tanpa root; `chmod +x` lalu double-click.
- [ ] Fitur editor setara web: palet, konektor, grup, inline edit, inspector, auto layout, undo/redo, import/export `.mmd`, copy Mermaid, prompt agent.
- [ ] Board lokal (tanpa akun) tersimpan permanen di SQLite lokal dan bisa dibuka kembali setelah restart; board lokal bisa di-import ke workspace saat login.
- [ ] Board cloud di-cache lokal sehingga edit tetap jalan saat offline; perubahan di-merge otomatis saat online kembali.
- [ ] Buka file `.mmd` dari file manager atau drag-drop ke jendela → masuk sebagai board baru.
- [ ] Deep link `podmesh://board/<id>` membuka board di instance aplikasi yang sudah jalan (single instance).
- [ ] Ukuran AppImage < 25 MB; cold start < 2 detik di SSD; memori idle < 150 MB.
- [ ] Update check opt-in, paket update ditandatangani dan diverifikasi sebelum dipasang.
- [ ] Tidak ada akses jaringan selain ke API/WS Podmesh dan endpoint update (CSP + allowlist Tauri).

## 1.8 Alur UX Utama

### Flow A — Kanvas kosong → export (happy path, target < 60 detik)

```mermaid
flowchart LR
  A["Buka app"] --> B["Drag 3 bentuk dari palet"]
  B --> C["Tarik port antar node"]
  C --> D["Double-click label, isi teks"]
  D --> E["Klik Copy Mermaid / Prompt agent"]
  E --> F["Tempel ke coding agent"]
```

**Detail interaksi kanvas:**

| Aksi | Input | Hasil |
|---|---|---|
| Geser kanvas | Drag area kosong, Space+drag, atau wheel-button | Pan |
| Zoom | Scroll / pinch / tombol zoom bar | Zoom ke posisi kursor, 20%–350% |
| Pilih | Klik node/edge/grup | Inspector muncul, port node tampil |
| Edit teks | Double-click node | Input overlay di posisi node |
| Koneksi | Drag dari port | Preview kurva + highlight target |
| Tambah cepat | Double-click kanvas kosong, atau `N` | Kotak baru + langsung edit teks |
| Hapus | `Del`/`Backspace` | Node + edge terkait hilang (undo tersedia) |
| Rapikan | `L` / tombol Auto layout | Layout berlapis ulang, posisi bisa digeser lagi |
| Fit | `0` / tombol Fit | Semua node + grup masuk viewport |

### Flow B — Import Mermaid yang sudah ada

1. User klik **Import** (file `.mmd`) atau tempel ke panel Mermaid → **Apply**.
2. Kode divalidasi; kalau gagal, error ditampilkan di panel, kanvas tidak berubah.
3. Kalau valid: model dibangun, layout otomatis dihitung, viewport di-fit.
4. Syntax yang tidak didukung (mis. `click`, `elk`, markdown string) memunculkan peringatan kuning "sebagian diabaikan" dan daftar barisnya.

### Flow C — Share & kolaborasi

1. Owner klik **Share** → pilih peran (viewer/editor), expiry, password opsional → link disalin.
2. Penerima buka link → board terbuka di mode sesuai peran (tanpa login untuk viewer/editor link).
3. Dua orang mengedit → kursor berwarna, perubahan realtime, avatar presence di topbar.

### Flow D — Desktop offline → sync

1. User unduh `Podmesh-x.y.z-x86_64.AppImage`, `chmod +x`, jalankan.
2. Tanpa login: buat board lokal → edit → export `.mmd` / copy prompt (semua jalan offline).
3. Login → board lokal bisa di-upload ke workspace; board cloud yang pernah dibuka otomatis di-cache.
4. Putus jaringan → lanjut edit board cloud dari cache SQLite → online → Yjs sync mengirim delta yang tertinggal tanpa duplikasi.

## 1.9 Requirement Fungsional Detail

### 1.9.1 Model kanonik & aturan Mermaid

Model kanonik (dipakai di klien, server, export):

```ts
type Direction = 'TD' | 'BT' | 'LR' | 'RL';
type Shape = 'rect' | 'round' | 'stadium' | 'subroutine' | 'cylinder' | 'circle'
           | 'diamond' | 'hexagon' | 'asymmetric' | 'parallelogram' | 'trapezoid';
type Arrow = 'arrow_point' | 'arrow_open' | 'double_arrow_point';
type Stroke = 'normal' | 'dotted' | 'thick';

interface BoardModel {
  version: 1;
  direction: Direction;
  nodes: { id: string; label: string; shape: Shape; classes: string[]; styles: Record<string,string> }[];
  edges: { id: string; from: string; to: string; arrow: Arrow; stroke: Stroke; label: string; styles?: Record<string,string> }[];
  groups: { id: string; title: string; nodes: string[] }[];
  classDefs: { name: string; styles: Record<string,string> }[];
}
```

**Aturan serialisasi (kontrak):**

1. Header `flowchart <DIR>`; `TB` dinormalisasi ke `TD`.
2. `classDef` ditulis paling atas, lalu node di luar grup, lalu `subgraph ... end`, lalu edge, lalu `class`, lalu `style` node, lalu `linkStyle`.
3. Label di-quote jika mengandung `[]{}()|<>=;:"#`, newline (`<br/>`), atau spasi tepi. Backslash dan kutip di-escape.
4. Label kosong atau sama dengan id → node ditulis sebagai id telanjang.
5. Edge: `-->`, `---`, `<-->`, `-.->`, `-.->`+label `-. label .->`, `==>`, `== label ==>`, label pipa `-->|label|`.
6. Posisi/layout **tidak** diserialisasi.
7. Id node dipertahankan apa adanya selama valid sebagai identifier Mermaid (`[A-Za-z_][A-Za-z0-9_-]*`); id baru dari kanvas: `N1, N2, ...` (node) dan `g1, g2, ...` (grup).

**Batasan v1 (didokumentasikan ke user):** tidak mendukung `click`/link, `classDef` dengan `font-family` kompleks, markdown strings, ELK layout, directive `%%{init}%%`, tipe diagram selain flowchart. Importer mempertahankan baris yang tidak dikenali di `extras` dan menampilkan warning; exporter menulisnya kembali di akhir file supaya tidak hilang saat round-trip.

### 1.9.2 Panel kode & agent export

- Panel kanan (collapsible, `C`) dengan dua tab: **Mermaid** (editable + Apply) dan **Prompt agent** (read-only + Copy).
- Edit manual di tab Mermaid menandai `dirty`; Apply mem-parse dan mengganti model; perubahan kanvas selalu menimpa isi tab Mermaid (dengan konfirmasi bila dirty? — tidak: kanvas adalah sumber kebenaran, perubahan kode yang belum di-apply hilang; tampilkan toast "perubahan kode belum diterapkan" saat user mengedit kanvas).
- Prompt builder adalah fungsi murni `buildAgentPrompt(model, opts)` di paket shared, dipakai juga oleh API export.

### 1.9.3 Auto layout

- Layered layout (Sugiyama ringan): layer = longest-path dari root; node satu layer disusun di sumbu silang dan dipusatkan; gap rank 84 px, gap sibling 52 px; margin 56 px.
- Arah BT/RL dicerminkan pada sumbu utama.
- Cycle ditangani dengan seed node tak terlihat; self-loop tidak memengaruhi layer.
- Auto layout hanya mengubah posisi, tidak pernah mengubah model.

### 1.9.4 Import / ekspor file

- Import: `.mmd`, `.txt`, `.md` (ambil blok ```mermaid pertama bila ada).
- Export: `.mmd`; P1: `.json` (model kanonik), `.svg`, `.png` (render server-side).
- Ukuran maksimal import 1 MB teks; board maksimal 2.000 node / 4.000 edge di UI (di atas itu warning performa).


## 1.10 Non-Functional Requirements

| Kategori | Target | Cara ukur |
|---|---|---|
| Performa render | 60 fps drag dengan 500 node; ≥ 30 fps di 2.000 node | Profiler + benchmark Playwright |
| Performa sync | p95 < 150 ms (region sama), p99 < 400 ms | Metrik server + synthetic client |
| Waktu muat | LCP < 1,5 s p75; editor interaktif < 2 s p75 | RUM |
| Ketersediaan | 99,9% bulanan (API + WS) | Uptime monitor |
| Durabilitas | RPO ≤ 5 menit, RTO ≤ 1 jam | Backup PITR + drill |
| Skala awal | 1.000 workspace, 10.000 board, 300 koneksi WS konkuren per instance | Load test k6 |
| Keamanan | OWASP ASVS L2 untuk area auth/API; tidak ada XSS di label; CSP ketat | Audit + test |
| Privasi | Data di region SG (awal); GDPR-ready (export/hapus akun) | Checklist |
| Aksesibilitas | WCAG 2.1 AA untuk shell UI (navigasi keyboard, kontras, fokus) | Audit axe |
| Kompatibilitas | Web: 2 versi terakhir Chrome, Safari, Firefox, Edge; layar ≥ 1024 px | Matriks uji |
| Kompatibilitas desktop | Linux x86_64 (AppImage): Ubuntu 22.04+, Debian 12+, Fedora 38+; butuh WebKitGTK 4.1 & FUSE 2/3 (fallback `--appimage-extract-and-run`); ukuran AppImage < 25 MB; cold start < 2 dtk | Smoke test AppImage di CI + manual distro |
| i18n | UI Indonesia + Inggris; kode/format tidak diterjemahkan | Manual |

## 1.11 Metrik Keberhasilan

**North Star:** *Weekly agent exports per active workspace* — jumlah board yang di-export (copy Mermaid / prompt / `.mmd` / API / MCP) per workspace aktif per minggu.

| Tahap funnel | Metrik | Target 3 bulan post-GA |
|---|---|---|
| Akuisisi | Sign-up/minggu; sumber (open-source, SEO, MCP directory) | 500 |
| Aktivasi | % user baru yang membuat ≥ 3 node + 1 edge + 1 export di sesi pertama | ≥ 35% |
| Retensi | D7 / D30 workspace | 40% / 25% |
| Kolaborasi | % board dengan ≥ 2 editor | ≥ 30% |
| Nilai | Export/board aktif/minggu | ≥ 1,2 |
| Kepuasan | NPS / CSAT setelah export | ≥ 40 |

**Event analitik minimum:** `board_created`, `node_added`, `edge_added`, `group_created`, `layout_applied`, `code_applied`, `export_clicked{format}`, `prompt_copied`, `share_link_created`, `share_link_opened`, `member_invited`, `mcp_tool_called{tool}`.

## 1.12 Risiko Produk & Mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Fidelity Mermaid bocor (syntax user tidak didukung) | Kepercayaan turun | Kontrak subset + warning eksplisit + corpus round-trip di CI |
| Kompetitor (tldraw, Excalidraw, Miro) tambah export Mermaid | Diferensiasi tipis | Fokus di agent-native: prompt, MCP, CLI, template agent flow; open-source core untuk distribusi |
| Coding agent makin pintar baca gambar | Nilai export Mermaid turun | Posisi sebagai "spec yang bisa direview & di-diff", bukan sekadar gambar |
| CRDT terasa rumit / bug sync | Churn | Pakai Yjs + Hocuspocus yang matang; test chaos reconnect; batasi field yang di-CRDT-kan |
| Kanvas berat di diagram besar | Pengalaman buruk | Viewport culling, memoization, fallback canvas renderer di Fase 3, batas ukuran board |
| Free tier disalahgunakan | Biaya infra | Limit 3 board, ukuran dokumen, rate limit, tanpa export gambar di free |
| Desktop Linux pecah karena perbedaan WebKitGTK / FUSE | Pengalaman desktop buruk | Build di baseline Ubuntu 22.04, smoke test AppImage di CI (xvfb), dokumentasikan fallback `--appimage-extract-and-run`, deteksi versi WebKit saat startup |

## 1.13 Rencana Rilis & Taktik Eksekusi

### Roadmap 16 minggu

```mermaid
flowchart LR
  F0["Fase 0 · Minggu 1-2<br/>Fondasi: monorepo, model, auth"] --> F1["Fase 1 · Minggu 3-8<br/>MVP single-user: editor, cloud, share, export"]
  F1 --> F2["Fase 2 · Minggu 9-12<br/>Kolaborasi + desktop Linux: realtime, history, template, API, AppImage"]
  F2 --> F3["Fase 3 · Minggu 13-16<br/>Agent & GA: MCP, CLI, billing, launch"]
```

| Fase | Minggu | Deliverable | Exit criteria |
|---|---|---|---|
| 0 — Fondasi | 1–2 | Monorepo, paket `@podmesh/model`, skema DB, auth spike, pipeline CI | `pnpm test` hijau; login OAuth jalan di staging |
| 1 — MVP | 3–8 | F-01 s/d F-09 | 10 design partner bisa bikin & export diagram tanpa bantuan |
| 2 — Kolaborasi | 9–12 | F-10 s/d F-14, F-20 (desktop AppImage) | Dua user edit bareng 30 menit tanpa konflik/kehilangan data; AppImage jalan di 3 distro Linux dan lolos smoke test offline |
| 3 — Agent & GA | 13–16 | F-16, billing, hardening, docs, launch | MCP tersambung ke Claude Code & Cursor; 99,9% uptime 2 minggu berturut |

### Taktik eksekusi (cara mengeksekusi)

1. **Dogfood harian.** Tim pakai produk sendiri untuk mendesain arsitektur produk ini; setiap gesekan jadi issue.
2. **Design partner (8–10 tim).** Rekrut dari komunitas lokal & network; sesi 30 menit tiap 2 minggu; mereka dapat Pro gratis 6 bulan, kita dapat feedback + studi kasus.
3. **Open-source core editor (MIT), SaaS untuk kolaborasi/cloud.** Repo publik berisi editor + codec + layout (yang sudah ada di prototipe), backend SaaS tertutup. Ini mesin distribusi: developer bisa audit round-trip Mermaid-nya.
4. **MCP-first distribution.** Daftarkan MCP server ke direktori Claude Code / Cursor / VS Code; sertakan `npx` one-liner di README. Target: 300 instalasi MCP dalam 60 hari.
5. **Template sebagai konten SEO.** Setiap template = halaman publik yang bisa di-preview dan "Use this template" (butuh login saat dipakai). Incar kata kunci "mermaid flowchart generator", "system design diagram template", "diagram for cursor".
6. **Launch sequence:** Show HN ("Show HN: Draw it like a whiteboard, export it as Mermaid for your coding agent") → Product Hunt → posting di komunitas lokal (Telegram/Discord/meetup) → 2 artikel teknis ("How we guarantee Mermaid round-trip", "Giving Claude Code a map of your codebase with MCP").
7. **Pricing sederhana, export tidak pernah dipaywall.** Free: 3 board, 1 workspace, history 7 hari. Pro $8/user/bulan: unlimited board, history 90 hari, private, API. Team $12/user/bulan: SSO, audit log, shared template, history 1 tahun. Export selalu gratis di semua tier.
8. **Ritme rilis:** trunk-based, deploy harian ke staging, rilis ke produksi tiap Kamis, feature flag untuk fitur berisiko (realtime, MCP).

### Rencana tim & biaya

| Peran | Jumlah | Fokus |
|---|---|---|
| Product Engineer (FE) | 2 | Editor, renderer, interaksi, a11y (web + desktop) |
| Desktop Engineer (Tauri/Rust) | 0,5 | Shell desktop, AppImage packaging, updater, integrasi OS Linux |
| Backend Engineer (TS) | 1 | API, realtime, DB, MCP |
| Product Designer | 0,5 | Palet, inspector, template, marketing site |
| Founder/PM | 1 | PRD, design partner, GTM |

**Biaya infra bulanan (perkiraan awal):** Fly.io 2 mesin API/WS $30–60, Neon Postgres $19–25, Upstash Redis $10–15, Cloudflare R2 $5, Resend $20, Sentry free/$26, domain $2 → **± $100–150/bulan** sebelum traksi. Setelah 1.000 workspace aktif: ± $400–700/bulan.

## 1.14 Open Questions

1. Apakah komentar (F-15) perlu di GA atau cukup di Pro?
2. Sequence/ER diagram: seberapa cepat harus masuk setelah GA? (Riset: 40% user sistem desain butuh sequence.)
3. Apakah editor open-source juga menyertakan realtime server (self-host) atau hanya single-user?
4. Kebijakan data residency untuk enterprise: kapan butuh region EU/ID?
5. Apakah perlu "board publik" yang bisa di-embed di README (iframe) — potensi viral loop.

---

# BAGIAN 2 — RANCANGAN TEKNIS

## 2.1 Pilihan Backend: TypeScript vs Go

**Keputusan: TypeScript — Node.js 22 LTS + Fastify 5 + Hocuspocus (Yjs).** Go tetap dipakai nanti untuk beban spesifik (lihat §2.13), bukan untuk backend utama.

### Matriks keputusan (skor 1–5, bobot total 100)

| Kriteria | Bobot | TS (Node) | Go | Alasan |
|---|---|---|---|---|
| Ekosistem realtime/CRDT (Yjs, Hocuspocus) | 30% | 5 | 2 | Yjs native JS; Go harus relay buta atau binding Rust `yrs` yang belum matang |
| Berbagi model/kode dengan frontend | 20% | 5 | 2 | `@podmesh/model` (codec, layout, prompt builder) satu paket untuk klien & server — round-trip dijamin oleh kode yang sama |
| Performa runtime | 15% | 3 | 5 | Go unggul di CPU-bound & memori; tapi beban utama produk ini I/O-bound (WS fan-out, DB) |
| Kecepatan delivery | 10% | 5 | 3 | Satu bahasa, satu toolchain, hiring lebih mudah untuk startup |
| Ekosistem DB/migrasi/validasi | 10% | 5 | 3 | Drizzle + Zod + Fastify schema; Go pakai sqlc/pgx (bagus tapi lebih verbose) |
| Talenta tersedia | 10% | 4 | 3 | TS lebih banyak di pasar junior–mid; Go untuk senior backend |
| Biaya operasional | 5% | 3 | 5 | Go single binary & memori kecil; Node butuh ~150–250 MB/proses |
| **Skor tertimbang** | **100%** | **4,45** | **2,80** | |

### Kapan Go masuk (dan di mana)

- **Export/render worker** (Mermaid → SVG/PNG, diagram besar): CPU-bound, cocok di Go dengan Chromium/Resvg, atau tetap Node dengan pool worker. Dievaluasi di Fase 3 berdasarkan profil CPU.
- **Gateway WS skala besar** (> 5.000 koneksi per node atau event loop Node tersaturasi): Go + `yrs` (Rust) atau relay protokol Yjs biner (server tidak perlu memahami isi update untuk fan-out; cukup simpan & broadcast, tapi butuh y-protocols sync di Go — risiko tinggi, jadi ditunda).
- **API publik read-heavy** bila perlu: bisa dipecah tanpa mengubah model karena kontraknya REST + `@podmesh/model` di klien.

**Konsekuensi yang diterima:** butuh disiplin memori Node (heap, backpressure WS), dan worker CPU-bound dipisah proses (worker_threads/BullMQ) agar tidak memblokir event loop.


## 2.2 Arsitektur Sistem

```mermaid
flowchart LR
  subgraph Web["Web App (Browser)"]
    UI["Editor React + SVG"] <--> YDOC["Yjs Doc + IndexedDB"]
    UI --> MODEL["@podmesh/model: codec, layout, prompt"]
  end

  subgraph Desktop["Desktop Linux (Tauri 2 · AppImage)"]
    DUI["Editor React + SVG"] <--> DY["Yjs Doc + SQLite"]
    DUI --> DMODEL["@podmesh/model"]
  end

  subgraph Server["Server · Node 22 + Fastify"]
    WS["Hocuspocus WS /sync"]
    API["REST API /v1"]
    AUTH["Auth + RBAC"]
    MCP["MCP Server /mcp"]
    WORKER["Worker: snapshot, render"]
  end

  subgraph Data["Data Layer"]
    PG[("Postgres 16")]
    RD[("Redis 7")]
    S3[("Cloudflare R2")]
  end

  subgraph Agents["Coding Agents"]
    CLI["CLI npx podmesh + file .mmd + prompt"]
  end

  YDOC <-->|"Yjs sync + awareness"| WS
  DY <-->|"Yjs sync + awareness"| WS
  UI -->|"REST"| API
  DUI -->|"REST"| API
  WS --> AUTH
  API --> AUTH
  WS --> PG
  WS <--> RD
  API --> PG
  API --> S3
  API --> WORKER
  WORKER --> PG
  MCP --> PG
  API --> MCP
  CLI --> API
  MODEL --> CLI
```

**Komponen & tanggung jawab:**

| Komponen | Teknologi | Tanggung jawab |
|---|---|---|
| `apps/web` | React 19, TypeScript, Vite, Zustand, Yjs, Hocuspocus provider | Editor, renderer, inspector, panel export, share view |
| `apps/desktop` | Tauri 2 (Rust) + build web yang sama, WebKitGTK, SQLite | Shell desktop Linux, AppImage, file dialog, deep link, local store, updater — lihat §2.15 |
| `apps/api` | Node 22, Fastify 5, Zod, Drizzle ORM | REST API, auth, board CRUD, export, share link, API key |
| `apps/realtime` | Hocuspocus 3 (bisa satu proses dengan API, dipisah saat scale) | WebSocket Yjs, awareness, auth room, persist debounce — lihat §2.7 |
| `apps/worker` | BullMQ | Snapshot berkala, render PNG/SVG, email, cleanup |
| `apps/mcp` | MCP SDK TypeScript (Streamable HTTP) | Tool untuk agent, auth API key |
| `packages/model` | TypeScript murni, tanpa DOM | `parseCanonical`, `serializeMermaid`, `buildAgentPrompt`, `autoLayout`, `sizeNode`, tipe bersama |
| `packages/ui` | React + CSS | Palet, inspector, komponen shell (dipakai web + desktop) |
| `packages/client` | TypeScript, Hocuspocus provider, adapter platform | Koneksi WS, reconnect, local store abstraction (IndexedDB / SQLite), platform API (clipboard, file, deep link) |

## 2.3 Stack & Struktur Monorepo

```
podmesh/
├─ apps/
│  ├─ web/            # React + Vite (editor web)
│  ├─ desktop/        # Tauri 2 shell Linux + AppImage (reuse build web)
│  ├─ api/            # Fastify REST
│  ├─ realtime/       # Hocuspocus WS
│  ├─ worker/         # BullMQ jobs
│  └─ mcp/            # MCP server
├─ packages/
│  ├─ model/          # codec mermaid, layout, prompt, schema (zod), tanpa DOM
│  ├─ ui/             # komponen React bersama web + desktop
│  ├─ client/         # Hocuspocus client, local store adapter, platform API
│  └─ config/         # eslint, tsconfig, tailwind preset
├─ infra/             # Dockerfile, fly.toml, migrasi, seed
└─ docs/              # PRD, ADR, runbook
```

- **Package manager:** pnpm workspaces + Turborepo.
- **Bahasa:** TypeScript strict (`noUncheckedIndexedAccess`), Zod untuk validasi runtime di boundary (API, WS payload, file import). Rust hanya untuk shell `apps/desktop/src-tauri`.
- **Database:** Postgres 16 (Neon, region Singapore), Drizzle ORM + drizzle-kit migrate. Redis 7 (Upstash) untuk pub/sub Hocuspocus, rate limit, cache. R2 untuk thumbnail & export gambar.
- **Auth:** better-auth (email magic link + OAuth GitHub/Google), session cookie httpOnly `SameSite=Lax`, `Secure`; JWT pendek (5 menit) untuk upgrade WS.
- **Observability:** pino → Better Stack/Logtail; OpenTelemetry → Grafana Cloud; Sentry untuk error klien & server.
- **CI/CD:** GitHub Actions (typecheck, lint, vitest, playwright, build); deploy Fly.io via `fly deploy` setelah CI hijau; preview environment per PR untuk `apps/web` (Cloudflare Pages); job terpisah di runner `ubuntu-22.04` membangun AppImage (`tauri build --bundles appimage`) dan menjalankan smoke test di xvfb, lalu upload ke GitHub Releases saat tag `v*`.

## 2.4 Model Data Kanonik & Skema Yjs

Prinsip: **satu model kanonik di `@podmesh/model`**, dan **satu dokumen Yjs per board** yang menjadi sumber kebenaran saat runtime. Model kanonik adalah proyeksi deterministik dari Yjs (untuk export & API), bukan disimpan terpisah sebagai sumber kebenaran.

### Struktur dokumen Yjs

```ts
// doc.getMap('meta')      -> { direction, title }
// doc.getMap('nodes')     -> nodeId -> Y.Map { label, shape, classes: Y.Array<string>, styles: Y.Map<string>, pos: Y.Map<{x,y}> }
// doc.getMap('edges')     -> edgeId -> Y.Map { from, to, arrow, stroke, label, styles: Y.Map<string> }
// doc.getMap('groups')    -> groupId -> Y.Map { title, nodes: Y.Array<string>, bounds: Y.Map<{x,y,w,h}> }
// doc.getMap('classDefs') -> name -> Y.Map<string> (styles)
// doc.getMap('extras')    -> baris Mermaid yang tak didukung, dipertahankan saat round-trip
```

- **Kenapa Y.Map per node/edge:** konflik edit dua user pada field berbeda (mis. A ubah label, B geser posisi) resolve per-field tanpa saling menimpa.
- **Urutan:** `nodes`/`edges` adalah map → urutan deterministik untuk serialisasi diambil dari `order` (Y.Array berisi id) atau dari `createdAt` yang di-set sekali. Rekomendasi: Y.Array `nodeOrder` dan `edgeOrder` agar urutan output stabil dan bisa di-reorder.
- **Posisi** disimpan di `pos` pada node (bukan map terpisah) agar ikut terhapus saat node dihapus; ukuran node dihitung ulang dari label (`sizeNode`) dan tidak disimpan.
- **Undo/redo:** `Y.UndoManager` dengan `trackedOrigins: new Set([localOrigin])`, captureTimeout 500 ms, scope seluruh root types. Riwayat undo per user, tidak mengganggu user lain.
- **Awareness (tidak persist):** `{ user: {id, name, color, avatar}, cursor: {x,y}, selection: {kind, id} }`, throttle 50 ms.
- **Ukuran dokumen:** target < 500 KB untuk 500 node; batas keras 5 MB (server menolak update yang melewati).

### Proyeksi ke `BoardModel`

`materializeModel(doc)` membaca Yjs → `BoardModel` (tanpa posisi). `materializeScene(doc)` menambah posisi. Semua fungsi murni dan di-memo dengan `observeDeep` + rAF throttle agar tidak render berlebihan saat drag.

## 2.5 Skema Database

```mermaid
erDiagram
  USERS ||--o{ WORKSPACE_MEMBERS : joins
  WORKSPACES ||--o{ WORKSPACE_MEMBERS : has
  WORKSPACES ||--o{ BOARDS : owns
  USERS ||--o{ BOARDS : creates
  BOARDS ||--o{ BOARD_SNAPSHOTS : versions
  BOARDS ||--o{ SHARE_LINKS : shares
  WORKSPACES ||--o{ API_KEYS : issues
  BOARDS ||--o{ AUDIT_LOGS : records

  USERS {
    uuid id PK
    text email UK
    text name
    text avatar_url
    timestamptz created_at
  }
  WORKSPACES {
    uuid id PK
    text name
    text slug UK
    text plan
    timestamptz created_at
  }
  WORKSPACE_MEMBERS {
    uuid workspace_id FK
    uuid user_id FK
    text role
    timestamptz joined_at
  }
  BOARDS {
    uuid id PK
    uuid workspace_id FK
    uuid created_by FK
    text title
    text visibility
    bytea yjs_state
    text mermaid
    int version
    jsonb thumbnail
    timestamptz updated_at
    timestamptz deleted_at
  }
  BOARD_SNAPSHOTS {
    uuid id PK
    uuid board_id FK
    bytea yjs_state
    text mermaid
    text label
    uuid created_by FK
    timestamptz created_at
  }
  SHARE_LINKS {
    uuid id PK
    uuid board_id FK
    text token_hash UK
    text role
    text password_hash
    timestamptz expires_at
    timestamptz revoked_at
  }
  API_KEYS {
    uuid id PK
    uuid workspace_id FK
    text name
    text key_hash UK
    text scopes
    timestamptz last_used_at
  }
  AUDIT_LOGS {
    bigserial id PK
    uuid workspace_id FK
    uuid actor_id
    text action
    jsonb metadata
    timestamptz created_at
  }
```

**Catatan desain tabel:**

- `boards.yjs_state` (bytea) = state Yjs terbaru; `boards.mermaid` = hasil serialize terakhir (untuk list/export cepat tanpa memuat Yjs). Keduanya ditulis dalam transaksi yang sama oleh handler persist.
- `boards.version` naik tiap persist; dipakai untuk optimistic concurrency di REST `PATCH`.
- `thumbnail` = JSONB `{svg: string}` kecil (di-generate klien saat idle, dipotong 4 KB) untuk kartu di dashboard; bukan gambar penuh.
- Index: `boards(workspace_id, updated_at desc) where deleted_at is null`; `board_snapshots(board_id, created_at desc)`; `share_links(token_hash)`; `api_keys(key_hash)`.
- Semua id `uuid v7` (time-sortable) dari aplikasi; `created_at/updated_at timestamptz default now()`.
- Soft delete board 30 hari; job harian menghapus permanen + blob terkait.

## 2.6 Pipeline Mermaid: Parse, Serialize, Round-trip

```mermaid
flowchart LR
  TXT["Teks Mermaid"] --> P1["Parser resmi Mermaid 11 (browser)"]
  P1 --> DB["db.getVertices / getEdges / getSubGraphs"]
  DB --> NORM["Normalisasi ke BoardModel"]
  NORM --> YJS["Tulis ke Yjs (transaksi)"]
  YJS --> SER["serializeMermaid(model)"]
  SER --> OUT[".mmd / prompt / snapshot"]
  NORM --> LAY["autoLayout(model)"]
  LAY --> VIEW["Posisi node di Yjs"]
```

**Dua jalur parsing:**

| Jalur | Di mana | Parser | Kapan |
|---|---|---|---|
| Import user (arbitrer) | Klien (browser) | Mermaid 11 resmi via `mermaidAPI.getDiagramFromText` | User tempel/import kode apa pun yang valid di Mermaid |
| Validasi server / API import | `apps/api` | Parser kanonik murni TS di `@podmesh/model` (subset kita) | API `POST /boards/:id/import`, MCP `create_board` |

- **Kenapa tidak pakai Mermaid di server?** Mermaid butuh DOM; menjalankannya di Node butuh jsdom/Playwright dan berat. Untuk MVP, server hanya menerima **Mermaid kanonik** (hasil serializer kita) — cukup untuk API/MCP/CLI. Di Fase 2, tambahkan worker Playwright pool (timeout 2 detik) untuk menerima Mermaid arbitrer via API.
- **Parser kanonik** adalah parser rekursif-descend kecil untuk subset §1.9.1 (header, classDef, node+shape, subgraph, edge+label, class, style, linkStyle). Ini juga yang dipakai untuk memvalidasi output serializer di CI (self-check tanpa browser).
- **Round-trip test:** `packages/model/test/corpus/*.mmd` (≥ 150 file, termasuk kasus tepi: label dengan `[]`, kutip, newline, unicode, emoji, self-loop, multi-edge, subgraph bersarang, node hanya id, classDef banyak). Test: parse → serialize → parse → serialize; assert output identik dan model identik. Ditambah fuzz ringan (generate model acak → serialize → parse kanonik → bandingkan).
- **Normalisasi:** `graph`/`TB` → `flowchart TD`; spasi berlebih dirapikan; urutan mengikuti `nodeOrder`/`edgeOrder`; label yang tidak perlu di-unquote dibersihkan.


## 2.7 Arsitektur Realtime Socket & Persistensi

### 2.7.1 Keputusan transport & protokol

| Kandidat | Keputusan | Alasan |
|---|---|---|
| **WebSocket biner (Hocuspocus 3 + Yjs)** | **Dipakai** | Satu koneksi bidirectional, framing biner ringan, ekosistem CRDT paling matang, delta Yjs kecil, reconnect + awareness built-in |
| Socket.IO | Tidak | Fallback polling tidak dibutuhkan (target browser modern + desktop), framing & room abstraction custom menambah overhead dan duplikasi logika Hocuspocus |
| SSE / long-poll | Tidak | Satu arah; update klien tetap butuh jalur lain, latensi lebih tinggi |
| WebRTC data channel | Tidak | Kompleksitas signaling/NAT tidak sebanding untuk server fan-out terpusat |
| Raw WebSocket + protokol sendiri | Tidak | Harus membangun ulang sync state-vector, awareness, dedup, reconnect — Hocuspocus sudah menyediakannya |

- **Endpoint:** `wss://api.podmesh.dev/sync` (produksi, TLS di-terminate di Fly Proxy), `ws://localhost:3001/sync` (lokal). Web dan desktop memakai endpoint yang sama.
- **Protokol:** Hocuspocus binary protocol di atas WebSocket. Setiap frame = varint message type + payload. Tipe frame: `Sync` (0), `Awareness` (1), `Auth` (2), `QueryAwareness` (3), `BroadcastStateless` (4). Payload sync/awareness memakai `y-protocols` (sync step 1/2, update, awareness update).
- **Kenapa biner:** update Yjs adalah byte array; encoding base64/JSON menambah 33%+ ukuran dan CPU di fan-out. Dengan biner, delta 200 byte tetap ~200 byte di jaringan.
- **Tidak ada REST untuk update konten.** REST hanya untuk metadata, auth, export, share, dan token WS. Semua mutasi kanvas lewat CRDT.

### 2.7.2 Topologi & alur data

```mermaid
flowchart LR
  subgraph Clients["Klien"]
    WEB["Web · HocuspocusProvider"]
    DESK["Desktop Linux · HocuspocusProvider + SQLite"]
  end

  subgraph Edge["Edge"]
    LB["TLS LB / Fly Proxy"]
  end

  subgraph RT["apps/realtime (N instance)"]
    WSA["WS node A · RoomManager + Y.Doc cache"]
    WSB["WS node B · RoomManager + Y.Doc cache"]
  end

  subgraph Infra["Shared State"]
    REDIS[("Redis Pub/Sub + revocation + rate limit")]
    PG[("Postgres: boards.yjs_state, boards.mermaid")]
    API["apps/api · ws-token + share + RBAC"]
  end

  WEB -->|"POST /ws-token"| API
  DESK -->|"POST /ws-token"| API
  WEB -->|"wss sync + awareness"| LB
  DESK -->|"wss sync + awareness"| LB
  LB --> WSA
  LB --> WSB
  WSA <-->|"publish/subscribe room"| REDIS
  WSB <-->|"publish/subscribe room"| REDIS
  WSA -->|"load/store debounce"| PG
  WSB -->|"load/store debounce"| PG
  API -->|"revoke event"| REDIS
```

- **Room = `boardId`.** Satu board bisa punya banyak koneksi; satu instance memuat satu `Y.Doc` per room di memori.
- **Tidak perlu sticky session.** Setiap instance bisa melayani board mana pun; update disebar lewat Redis ke instance lain yang memegang room yang sama. Yjs update bersifat komutatif, asosiatif, dan idempoten, jadi urutan lintas instance tidak penting.
- **Postgres = sumber durable.** Redis hanya transport ephemeral (pub/sub), revocation cache, rate limit, dan koordinasi room. Kehilangan Redis tidak menghilangkan data yang sudah ter-persist.
- **Client lokal = sumber pemulihan.** Web (IndexedDB) dan desktop (SQLite) menyimpan dokumen lokal; jika instance crash sebelum persist, client yang reconnect akan mengirim delta yang belum ada di server lewat SyncStep2.

### 2.7.3 Handshake, autentikasi & state machine

1. **Ambil token.** Client memanggil `POST /v1/boards/:id/ws-token` dengan session cookie (atau share token). API memeriksa role (`owner`/`editor`/`viewer`), lalu mengembalikan `{ token, expiresAt, wsUrl, role }`.
2. **JWT WS.** Masa berlaku 5 menit, ditandatangani EdDSA/HS256. Claims: `sub` (userId atau guestId), `bid` (boardId), `role`, `sid` (session/share-link id), `jti`, `iat`, `exp`, `typ: "ws"`. Token hanya untuk handshake — koneksi yang sudah terbuka tidak diputus saat token expired; akses dicabut lewat event revoke.
3. **Connect.** Client membuka `wss://.../sync` lalu mengirim frame `Auth` berisi token sebagai frame pertama (Hocuspocus `token` option). **Token tidak ditaruh di query string** supaya tidak bocor ke access log/proxy. Server menutup koneksi bila tidak ada Auth dalam 5 detik (close code `4001`).
4. **Verifikasi.** `onAuthenticate` memeriksa signature, `exp`, `aud`, `bid`; untuk share link cek `revoked:share:<sid>` di Redis (fallback DB) dan `expires_at`; cek rate limit koneksi per IP/user. Gagal → `4001`/`4003`.
5. **Konteks koneksi.** Server menyimpan `{ connId, instanceId, userId, role, color, boardId }` di connection context. Viewer tetap menerima sync, tetapi frame `Update` dari viewer ditolak dan koneksi ditutup bila mengulang.
6. **Sync awal.** Server mengirim `SyncStep1(stateVector)` → client membalas `SyncStep2(delta lokal)` + `SyncStep1(stateVector lokal)` → server membalas `SyncStep2(delta server)` → keduanya `synced`.
7. **Awareness.** Setelah synced, client mengirim awareness state (user, cursor, selection); server membalas `QueryAwareness` untuk state client lain di room.

```mermaid
sequenceDiagram
  participant C as Client (Web/Desktop)
  participant API as REST API
  participant WS as Realtime Instance
  participant R as Redis
  participant P as Postgres
  C->>API: POST /v1/boards/:id/ws-token (cookie / share token)
  API-->>C: JWT 5 menit {sub, bid, role, sid}
  C->>WS: WS /sync · frame Auth {token}
  WS->>WS: verifikasi JWT (signature, exp, aud, bid)
  WS->>R: cek revoked:share:<sid> + rate limit
  WS->>P: SELECT yjs_state, version WHERE id = board_id
  WS->>WS: Y.applyUpdate ke Y.Doc room
  WS-->>C: SyncStep1 (state vector)
  C-->>WS: SyncStep2 (delta lokal) + SyncStep1
  WS-->>C: SyncStep2 (delta server)
  WS->>R: SUBSCRIBE room:<boardId>
  Note over C,WS: status synced · awareness aktif
```

**State machine koneksi (client):**

```
CONNECTING → AUTHENTICATING → SYNCING → SYNCED
                  │              │        │
                  ▼              ▼        ▼
               FAILED ◄────── CLOSED ◄── RECONNECTING (backoff + jitter)
```

- `CONNECTING`: WebSocket membuka; `AUTHENTICATING`: frame Auth terkirim; `SYNCING`: SyncStep1/2 bertukar; `SYNCED`: status hijau di topbar.
- `RECONNECTING`: dipicu `close`/`error`/`offline`; ambil ws-token baru bila close code `4001` atau token hampir expired.
- `CLOSED` final: `4003` (revoked/forbidden) atau user logout — tidak reconnect otomatis; tampilkan pesan.

### 2.7.4 Pesan, framing & kontrol

| Tipe frame | Arah | Payload | Catatan |
|---|---|---|---|
| `Auth` | C → S | `{ token: string }` | Frame pertama; timeout 5 dtk |
| `SyncStep1` | 2 arah | `stateVector: Uint8Array` | Negosiasi delta yang belum dimiliki |
| `SyncStep2` | 2 arah | `update: Uint8Array` | Hanya perubahan yang belum dimiliki penerima |
| `Update` | 2 arah | `update: Uint8Array` | Delta inkremental tiap transaksi lokal; di-relay ke room + Redis |
| `Awareness` | 2 arah | `update: Uint8Array` (JSON state per clientId) | Cursor, selection, user; tidak di-persist; TTL 30 dtk |
| `QueryAwareness` | S → C | kosong | Minta awareness state semua client di room saat join |
| `BroadcastStateless` | S → C | `{ type, payload }` JSON | Event kontrol server (lihat tabel di bawah) |

**Event kontrol (`BroadcastStateless`):**

| Event | Payload | Efek di client |
|---|---|---|
| `revoked` | `{ scope: "share" \| "session" \| "board", reason }` | Hentikan koneksi, tampilkan "akses dicabut", kembali ke dashboard |
| `role_changed` | `{ role: "viewer" \| "editor" }` | Update UI read-only tanpa reconnect |
| `board_deleted` | `{ boardId }` | Tutup board, arahkan ke trash/dashboard |
| `board_renamed` | `{ boardId, title }` | Update judul di topbar & daftar |
| `limit_warning` | `{ kind, current, max }` | Toast peringatan (dokumen mendekati 5 MB, koneksi room mendekati 50) |
| `snapshot_created` | `{ snapshotId, label, createdAt }` | Update panel version history |

- **Batas frame:** maksimal 256 KB per frame; frame lebih besar → close `4009`.
- **Heartbeat:** server mengirim WS Ping setiap 25 detik; koneksi tanpa Pong/aktivitas selama 60 detik ditutup (dead peer). Client Hocuspocus mendeteksi timeout dan masuk `RECONNECTING`.
- **Ordering:** TCP menjamin urutan per koneksi. Antar koneksi tidak butuh urutan global karena Yjs menggabungkan update secara komutatif.
- **Dedup echo:** envelope Redis membawa `{ instanceId, connId }`; instance asal mengabaikan pesan miliknya sendiri, dan broadcast lokal melewati koneksi pengirim. Tidak ada loop.

### 2.7.5 Room manager & siklus hidup dokumen

`RoomManager` di `apps/realtime` memegang `Map<boardId, Room>`:

```ts
interface Room {
  boardId: string;
  doc: Y.Doc;
  awareness: Awareness;
  connections: Map<string, ConnectionContext>;
  state: 'loading' | 'active' | 'persisting' | 'evicted';
  dirty: boolean;
  loadPromise: Promise<void> | null;
  persistTimer: NodeJS.Timeout | null;
  persistInFlight: Promise<void> | null;
  lastPersistedVersion: number;
  updateCount: number;
  idleSince: number | null;
}
```

**Load / cold start:**

- Koneksi pertama ke board → single-flight `loadPromise` (banyak koneksi bersamaan tidak memuat dua kali).
- Cek Redis key `room:<boardId>:owner` (heartbeat 10 dtk, TTL 30 dtk). Bila ada instance lain yang memegang room dan mungkin punya perubahan belum ter-persist, kirim `state_request` lewat Redis; owner membalas state Yjs penuh (atau flush lalu kirim). Timeout 150 ms → fallback.
- Fallback: `SELECT yjs_state, version FROM boards WHERE id = $1 AND deleted_at IS NULL`. Tidak ada row / `yjs_state` null → `new Y.Doc()`. Board tidak ada → close `4004`.
- Timeout load 5 dtk → close `1013` (try again later), jangan biarkan koneksi menggantung.
- Cache: LRU maksimum 500 room atau TTL idle 5 menit setelah koneksi terakhir putus; evict hanya setelah persist sukses.

**Persist pipeline:**

- Trigger: update terakhir + debounce **2 detik**, paksa flush tiap **30 detik** selama dirty, flush saat koneksi terakhir room putus, dan flush saat graceful shutdown (maks 10 dtk).
- Di dalam transaksi yang sama: proyeksi `serializeMermaid(materializeModel(doc))` memakai `@podmesh/model` (tanpa DOM), lalu:

```sql
BEGIN;
SELECT pg_advisory_xact_lock(hashtext($1)); -- board_id: serialisasi penulis lintas instance
UPDATE boards
SET yjs_state = $2, mermaid = $3, version = version + 1, updated_at = now()
WHERE id = $1 AND deleted_at IS NULL;
COMMIT;
```

- Retry 3× dengan backoff 200 ms → 1 dtk → 5 dtk; bila tetap gagal, room tetap dirty, `persist_failures_total` naik, alert menyala. Update tidak hilang dari memori; client juga masih memegang state lokal.
- Cek ukuran dokumen sebelum persist: `Y.encodeStateAsUpdate(doc).byteLength > 5 MB` → tolak update pemicu, kirim `limit_warning`, close `4010` bila klien memaksa.
- `boards.version` naik tiap persist; dipakai optimistic concurrency di REST `PATCH`.
- **Snapshot:** worker menerima job `snapshot` saat (a) 10 menit idle setelah perubahan, (b) setiap 100 update, (c) user klik "Simpan versi". Snapshot menyimpan `yjs_state` + `mermaid` + label.

### 2.7.6 Awareness & presence

- State awareness per client: `{ user: { id, name, color, avatarUrl?, clientType: "web"|"desktop" }, cursor: { x, y }, selection: { kind, id } | null }`. Koordinat cursor dalam world space (bukan screen), jadi tetap benar di zoom/pan berbeda.
- **Throttle:** cursor maksimal 20 Hz (interval 50 ms) dan di-coalesce per frame; selection dikirim segera saat berubah.
- **Warna:** deterministik dari hash `userId` (guest: acak saat connect), konsisten di semua client.
- **TTL:** state client dihapus otomatis setelah 30 detik tanpa update awareness; disconnect langsung menghapus state.
- **Tidak di-persist:** awareness tidak masuk Postgres/Yjs doc; reconnect mengirim ulang state.
- **Privasi:** hanya id/nama/warna yang dibroadcast; email dan metadata akun tidak ikut.
- **Viewer** tetap terlihat di presence (read-only badge) dan menerima cursor orang lain.
- **Multi-tab / multi-window:** tiap tab/window punya `clientID` Yjs sendiri; awareness menampilkan beberapa entri dengan nama sama; `UndoManager` hanya melacak origin lokal tab tersebut.

### 2.7.7 Batas, backpressure & rate limiting

| Batas | Nilai default | Aksi saat dilanggar |
|---|---|---|
| Frame WS | 256 KB | Close `4009` |
| Update per klien | 50 update/dtk (token bucket, burst 100) | Close `4008` |
| Dokumen per board | 5 MB (target < 500 KB untuk 500 node) | Tolak update, `limit_warning`, close `4010` |
| Koneksi per room | 50 | Tolak koneksi baru `1013` |
| Koneksi per instance | 300 target (benchmark sebelum GA) | LB tambah instance / tolak `1013` |
| Auth timeout | 5 dtk | Close `4001` |
| Heartbeat | Ping 25 dtk, timeout 60 dtk | Close `1001`/`1013` |
| Outbound buffer per socket | 1 MB (`bufferedAmount`) selama > 2 dtk | Close `1013` (slow consumer) |
| Room idle | 5 menit tanpa koneksi | Flush lalu evict |

**Close codes aplikasi:**

| Code | Arti | Client behavior |
|---|---|---|
| `1000` | Normal | Jangan reconnect |
| `1001` | Going away (deploy/shutdown) | Reconnect dengan backoff |
| `1013` | Try again later (overload/loading) | Reconnect dengan backoff |
| `4001` | Unauthorized / token invalid / auth timeout | Ambil ws-token baru lalu reconnect; bila gagal → login |
| `4003` | Forbidden / share link dicabut | Stop, tampilkan pesan |
| `4004` | Board tidak ditemukan / sudah dihapus | Stop, arahkan ke dashboard |
| `4008` | Rate limit / pelanggaran viewer write | Backoff lebih panjang, tampilkan peringatan |
| `4009` | Frame terlalu besar | Stop (bug client), laporkan ke Sentry |
| `4010` | Dokumen melebihi batas | Stop, tampilkan dialog "board terlalu besar" |

**Backpressure:** kirim dengan prioritas `Sync/Update > control > Awareness`. Saat antrean keluar menumpuk, frame awareness di-drop lebih dulu (cursor boleh hilang sesaat, update tidak). Broadcast fan-out dibatch per tick event loop (≤ 16 ms) untuk room dengan banyak koneksi.

### 2.7.8 Skala horizontal, Redis & konsistensi

- **Redis extension Hocuspocus** (`@hocuspocus/extension-redis`) untuk pub/sub update + awareness antar instance. Channel dikelompokkan per room (prefix `podmesh:room:<boardId>`), plus channel kontrol global `podmesh:control` untuk revoke/role change/board delete.
- **Tidak ada sticky session:** koneksi boleh mendarat di instance mana pun. Saat reconnect, client bisa mendarat di instance berbeda dan menyinkronkan state vector dengan state yang dimuat dari Postgres/handoff.
- **Urutan & konflik:** Yjs CRDT menyelesaikan konflik per field; dua user mengedit node berbeda tidak saling menimpa, dua user mengedit field yang sama resolve deterministik. Server tidak melakukan last-writer-wins manual.
- **Echo loop:** envelope membawa `instanceId` + `connId`; pesan dari instance sendiri diabaikan saat subscribe; broadcast lokal mengecualikan pengirim.
- **Redis mati (degraded mode):**
  - Koneksi yang sudah ada tetap jalan dengan fan-out lokal per instance; persist ke Postgres tetap jalan.
  - Sinkron lintas instance berhenti sementara; health check melaporkan `degraded`, alert menyala.
  - Koneksi baru tetap dilayani dengan load dari Postgres; saat Redis kembali, extension subscribe ulang dan state vector client menyatukan delta yang tertinggal.
  - Revoke saat Redis mati fallback ke pengecekan DB di `onAuthenticate`; koneksi aktif yang perlu diputus memakai job periodik 5 dtk (memenuhi SLA revoke ≤ 5 dtk).
- **Postgres mati:** load board gagal → close `1013`; room yang sudah di memori tetap melayani edit dan menahan persist (dirty) sampai DB kembali; retry backoff; tidak ada data hilang selama proses hidup. Bila proses juga crash, client lokal memulihkan state saat reconnect.
- **Dua instance menulis board yang sama:** dijaga `pg_advisory_xact_lock(hashtext(board_id))` di transaksi persist; `version` tetap monoton. Handoff via Redis mengurangi jendela dua instance memegang room yang sama.
- **Instance crash / deploy:** graceful shutdown berhenti menerima koneksi baru, kirim close `1001`, flush persist room yang dirty (maks 10 dtk), lalu exit. Client reconnect otomatis ke instance lain.

### 2.7.9 Reconnect, offline & mode desktop

- **Backoff:** exponential 0.5 dtk → 1 → 2 → 4 → 8 → 10 dtk dengan jitter ±20%, tanpa batas percobaan selama tab/aplikasi aktif. Reset saat `synced`.
- **Trigger reconnect:** `close` non-final, `offline` event, `visibilitychange` (tab kembali visible), resume dari suspend (desktop), perubahan jaringan.
- **Token:** selalu minta ws-token baru saat reconnect (token 5 menit hampir pasti expired); bila `4003`/`4004` jangan retry.
- **Offline edit:** dokumen tetap hidup di local store — web: `y-indexeddb`; desktop: SQLite via command Tauri (`local_boards.yjs_state`). Update lokal masuk Yjs doc dan antre secara implisit; saat online, `SyncStep1/2` mengirim hanya delta yang belum dimiliki server. Tidak ada duplikasi karena update Yjs idempoten.
- **Desktop spesifik:** aplikasi tetap terhubung saat jendela di-minimize; saat sistem suspend, koneksi ditutup dan disambung ulang saat resume; board lokal (tanpa akun) tidak membuka WS sama sekali sampai user login/sync; deep link `podmesh://board/<id>` membuka jendela dan langsung connect.
- **Dua tab/user:** masing-masing punya provider sendiri; local store bersama (IndexedDB/SQLite) melakukan merge lewat Yjs sehingga tab baru langsung melihat state terbaru walau offline.

### 2.7.10 Observability & SLO realtime

| Metrik | Tipe | Label | Alert |
|---|---|---|---|
| `ws_connections_active` | Gauge | instance | > 80% kapasitas |
| `ws_connect_duration_ms` | Histogram | status | p95 > 1 dtk |
| `ws_auth_failures_total` | Counter | reason | lonjakan > 50/menit |
| `ws_disconnect_reason_total` | Counter | code | spike `4001`/`4008` |
| `ws_message_bytes` | Histogram | direction, type | frame > 256 KB |
| `ws_outbound_queue_depth` | Gauge | instance | > 80% buffer |
| `sync_fanout_latency_ms` | Histogram | — | p95 > 150 ms |
| `persist_duration_ms` | Histogram | — | p95 > 500 ms |
| `persist_failures_total` | Counter | — | > 0 selama 5 menit |
| `room_load_duration_ms` | Histogram | source (db/handoff) | p95 > 1 dtk |
| `room_evictions_total` | Counter | reason | lonjakan tak wajar |
| `redis_pubsub_lag_ms` | Gauge | — | > 200 ms |

- **SLO:** p95 latensi edit→tampil di klien lain < 150 ms (region sama), p99 < 400 ms; koneksi berhasil (handshake+sync) p95 < 1 dtk; revoke ≤ 5 dtk; 99,9% ketersediaan WS bulanan.
- **Tracing (OTel):** span `ws.connect` (auth → load → sync) dan `ws.persist` (projection → SQL → commit) dengan atribut `board_id`, `instance_id`, `role`; jangan pernah log token.
- **Log:** pino JSON untuk connect/disconnect/persist/revoke dengan `request_id`/`conn_id`; error rate & stack ke Sentry.
- **Load test:** k6 + klien Yjs sintetis; skenario 300 koneksi/instance, 50 update/dtk/klien, 1 board 50 editor, reconnect storm; verifikasi tidak ada update hilang setelah reconnect.

### 2.7.11 Struktur modul `apps/realtime`

```
apps/realtime/src/
├─ server.ts        # Hocuspocus server + Fastify /healthz
├─ auth.ts          # onAuthenticate, verifikasi JWT, cek revoke/role
├─ rooms.ts         # RoomManager: single-flight load, LRU, handoff via Redis
├─ persist.ts       # debounce, advisory lock, proyeksi Mermaid, retry
├─ limits.ts        # token bucket, ukuran frame/dokumen, close codes
├─ redis.ts         # pub/sub, owner heartbeat, revocation cache
├─ hooks.ts         # onConnect/onDisconnect/onStoreDocument/onChange
└─ metrics.ts       # prom-client + OTel span helpers
```

### 2.7.12 Ringkasan skenario kegagalan

| Skenario | Perilaku sistem | Pemulihan |
|---|---|---|
| Client offline | Edit tetap di local store; UI menandai "offline" | Reconnect → SyncStep1/2 kirim delta, merge tanpa duplikasi |
| Instance crash sebelum persist | Update belum ada di Postgres, tapi ada di client | Client reconnect ke instance lain, kirim delta lewat SyncStep2 |
| Redis down | Fan-out lokal per instance tetap; persist tetap | Redis kembali → subscribe ulang; client sync menyatukan state |
| Postgres down | Room di memori tetap melayani; persist ditahan dirty | DB kembali → retry persist; room tidak di-evict selama dirty |
| Share link dicabut | API publish `revoke` di Redis; instance tutup koneksi terkait `4003` | SLA ≤ 5 dtk; fallback polling DB bila Redis mati |
| Slow consumer | Buffer keluar > 1 MB selama 2 dtk | Close `1013`; client reconnect dan sync ulang |
| Frame/update berlebihan | Token bucket / batas frame | Close `4008`/`4009`; viewer write ditolak |
| Dokumen > 5 MB | Update ditolak, `limit_warning` | Close `4010`; user memecah board |
| Dua instance pegang room | Update digabung CRDT; persist diserialisasi advisory lock | `version` monoton; handoff Redis mengecilkan jendela |

## 2.8 Permukaan API

### REST (prefix `/v1`, JSON, auth cookie atau `Authorization: Bearer pm_...`)

| Method | Path | Auth | Deskripsi |
|---|---|---|---|
| GET | `/me` | session | Profil + workspace milik user |
| POST | `/auth/magic-link` | publik | Kirim link login email |
| GET | `/auth/oauth/:provider` | publik | Redirect OAuth GitHub/Google |
| GET | `/workspaces` | session | Daftar workspace |
| POST | `/workspaces` | session | Buat workspace |
| GET | `/workspaces/:wid/boards?q=` | member | List board (judul, thumbnail, updated_at) |
| POST | `/workspaces/:wid/boards` | member | Buat board (`{title, templateId?, mermaid?}`) |
| GET | `/boards/:id` | member/link | Metadata + model kanonik |
| PATCH | `/boards/:id` | editor | Ganti judul / visibility |
| DELETE | `/boards/:id` | owner | Soft delete |
| POST | `/boards/:id/import` | editor | `{mermaid}` → parse, ganti model, tulis Yjs |
| GET | `/boards/:id/export?format=mmd\|prompt\|json` | member/link | Export (default `mmd`, `text/plain`) |
| POST | `/boards/:id/ws-token` | member/link | JWT 5 menit untuk WS |
| GET | `/boards/:id/snapshots` | member | Daftar versi |
| POST | `/boards/:id/snapshots` | editor | Simpan versi manual `{label}` |
| POST | `/boards/:id/snapshots/:sid/restore` | editor | Restore (buat versi baru dari snapshot) |
| GET/POST | `/boards/:id/share-links` | owner | List / buat link (`role`, `expiresIn`, `password?`) |
| DELETE | `/share-links/:id` | owner | Cabut link |
| GET | `/share/:token` | publik | Resolve share link → board (read-only/editor) |
| GET | `/templates` | session | Galeri template |
| POST | `/workspaces/:wid/templates` | member | Simpan board jadi template workspace |
| GET/POST/DELETE | `/api-keys` | admin | Kelola API key workspace (scope `read`, `read:write`) |

**Konvensi:** error `{ error: { code, message, details? } }`; rate limit per IP untuk auth (10/menit) dan per API key (120/menit); pagination cursor; semua mutasi mencatat audit log untuk aksi sensitif (share, delete, api key).

### WebSocket

- Endpoint: `wss://api.podmesh.dev/sync` (Hocuspocus). Parameter koneksi: `board`; token dikirim lewat frame `Auth` pertama (bukan query string).
- Protokol: Hocuspocus binary protocol di atas WebSocket — `Sync` (y-protocols sync step 1/2 + update), `Awareness`, `Auth`, `QueryAwareness`, `BroadcastStateless`. Tidak ada REST untuk update konten — semua lewat CRDT.
- Detail handshake, state machine, framing, limit, close code, persist, skala Redis, dan skenario kegagalan ada di **§2.7**.

### MCP Server (`/mcp`, Streamable HTTP)

| Tool | Input | Output |
|---|---|---|
| `list_boards` | `{ query?, limit? }` | `[{ id, title, updatedAt, nodeCount, edgeCount }]` |
| `get_board` | `{ boardId }` | `BoardModel` JSON (node, edge, grup, classDef) |
| `export_mermaid` | `{ boardId, format?: "mmd" \| "prompt" }` | teks Mermaid / prompt agent |
| `create_board` | `{ title, mermaid, workspaceId? }` | `{ boardId, url }` |
| `search_boards` | `{ query }` | daftar board relevan (judul + label node) |

Autentikasi: `Authorization: Bearer pm_...` (API key). Scope `read` untuk semua tool baca; `read:write` untuk `create_board`.

### CLI

```bash
npx podmesh login                      # device flow / tempel API key
npx podmesh export <board-id> -f mmd   # stdout atau --out diagram.mmd
npx podmesh export <board-id> -f prompt
npx podmesh import ./arsitektur.mmd --title "Arsitektur v2"
npx podmesh list
```

## 2.9 Arsitektur Frontend

```mermaid
flowchart TD
  Y["Yjs Doc (source of truth)"] -->|observeDeep + rAF| M["materializeScene()"]
  M --> R["React: Scene SVG (memoized nodes/edges)"]
  UI["Zustand: selection, viewport, inspector, panel"] --> R
  P["Pointer controller: drag, link, pan, zoom"] --> UI
  P -->|transaksi Yjs| Y
  R -->|events| P
  M --> C["@podmesh/model: serializeMermaid + prompt"]
  C --> ED["Panel export (readonly mirror)"]
```

- **State:** Yjs = dokumen (node, edge, grup, classDef, posisi). Zustand = state UI ephemeral (selection, viewport, hover, mode drag, isi inspector) — tidak pernah disinkron.
- **Renderer:** React merender SVG (`<g class="world">` dengan transform viewport). Node/edge di-memo per id; drag memakai rAF dan hanya meng-update transform node yang digeser (bukan re-render seluruh scene) — untuk MVP React state per-node cukup; optimasi lanjut: mutasi DOM langsung saat drag (imperative) lalu commit ke Yjs saat pointerup dengan update posisi tiap 50 ms.
- **Culling:** node di luar viewport (dengan margin 200 px) tidak dirender saat zoom < 100% atau node > 800.
- **Komponen:** `Palette`, `Canvas`, `NodeShape`, `EdgePath`, `Port`, `Inspector`, `CodePanel`, `PromptPanel`, `ShareDialog`, `PresenceBar`, `TemplateGallery`.
- **Reuse prototipe:** `mermaid-codec.js`, `layout.js`, `scene.js` dipindah ke `packages/model` + `apps/web/renderer` dengan TypeScript; logika round-trip & shape path sudah teruji.
- **Multiplatform (web + desktop):** seluruh UI, renderer, dan interaksi tinggal di `packages/ui` + `apps/web`; `apps/desktop` membungkus build statis yang sama dengan Tauri 2 dan hanya menambah *platform adapter* (file dialog, clipboard, deep link, file association `.mmd`, local store SQLite). Tidak ada fork UI — perbaikan di web otomatis ikut ke desktop. Detail di §2.15.
- **Aksesibilitas:** palet & inspector button asli (focusable); kanvas punya `role="application"` + daftar node di panel "Outline" (keyboard: Tab ke node, Enter edit, Del hapus).
- **i18n:** `react-intl` ringan atau dictionary `id.ts`/`en.ts`.

## 2.10 Keamanan & Multi-tenancy

| Area | Kontrol |
|---|---|
| Autentikasi | OAuth + magic link; session cookie httpOnly/Secure/SameSite=Lax; rotasi sesi; 2FA opsional (P1) |
| Otorisasi | Cek role di setiap handler API dan di `onAuthenticate` WS; role: owner > editor > viewer; share link = grant sementara |
| Isolasi tenant | Semua query board diawali `workspace_id`; row-level check di service layer; test IDOR di CI |
| Input | Zod di semua boundary; batas ukuran body (1 MB), file import (1 MB), WS message (256 KB), dokumen (5 MB) |
| XSS | Label dirender via `textContent`/SVG text node; tidak ada `innerHTML` dari input user; CSP `default-src 'self'`; export meng-escape `"` dan `\` |
| Share link | Token 32 byte acak, disimpan hash (SHA-256); password opsional di-hash argon2; revoke memutus WS via pub/sub |
| API key | Prefix `pm_` + 32 byte; disimpan hash; ditampilkan sekali; scope ketat; rotasi & revoke |
| Rate limit | Redis token bucket per IP/user/workspace/API key; khusus auth & WS upgrade |
| Secrets | Fly secrets / env; tidak ada di repo; rotasi terjadwal |
| Data | TLS in transit; enkripsi at-rest dari provider; backup terenkripsi; PII minimal (email, nama) |
| Audit | `audit_logs` untuk login, share, delete, api key, billing |
| Desktop | WebView hanya memuat aset lokal (tanpa remote content), CSP sama dengan web, allowlist Tauri minimal (dialog, fs terbatas, sql, deep-link, single-instance), update paket diverifikasi signature, checksum AppImage dipublikasikan |

## 2.11 Observability, Backup, Deployment

- **Logging:** pino JSON; setiap request punya `request_id`; log WS connect/disconnect/persist dengan `board_id`, `user_id`, `duration`.
- **Metrik (Prometheus):** `ws_connections_active`, `ws_message_bytes`, `sync_fanout_latency_ms`, `persist_duration_ms`, `persist_failures_total`, `export_requests_total{format}`, `http_request_duration_seconds`, `room_load_duration_ms` — daftar lengkap & alert realtime di §2.7.10.
- **Tracing (OTel):** span untuk request API → DB, dan untuk siklus persist (load → apply → save).
- **Error:** Sentry klien + server, source map ter-upload di CI.
- **Alert:** error rate > 1% 5 menit; persist failure > 0; WS reconnect spike > 20%/menit; DB koneksi > 80%; latency p95 > 500 ms.
- **Backup:** Neon PITR 7 hari (Pro 30 hari); dump harian ke R2 (retensi 30 hari); drill restore bulanan (target RTO 1 jam, RPO 5 menit).
- **Deploy:** Fly.io region `sin` (Singapore); 2 mesin API + 1 mesin worker; rolling deploy; health check `/healthz` (DB + Redis); migrasi dijalankan sebagai release command sebelum deploy; rollback = deploy image sebelumnya (migrasi harus backward-compatible 1 versi).
- **Lingkungan:** local (docker compose: postgres, redis, minio), staging (Fly staging + Neon branch), production.


## 2.12 Testing & Kualitas

| Layer | Tools | Cakupan target |
|---|---|---|
| Unit `@podmesh/model` | Vitest | Codec round-trip corpus ≥ 150, fuzz, layout, prompt builder — coverage ≥ 90% |
| Unit API | Vitest + testcontainers (Postgres, Redis) | Handler, RBAC, share link, rate limit |
| Integrasi realtime | Vitest + 2 klien Hocuspocus + Redis testcontainer | Sync step, konflik edit, reconnect, persist debounce, revoke, close code, room handoff, Redis down |
| Desktop | Vitest (platform adapter) + `tauri-driver`/WebDriver + smoke test AppImage (xvfb) | Launch AppImage, buka file `.mmd`, offline save/buka ulang, deep link, ukuran & startup |
| E2E | Playwright | Flow A (drag→connect→export), import invalid, share link viewer, kolaborasi 2 browser context |
| Beban | k6 (HTTP + WS) | 300 WS konkuren/instance, 50 update/dtk/klien, p95 sync < 150 ms |
| Chaos | skrip | Matikan Redis/DB sementara, restart instance saat sesi aktif — tidak ada data hilang setelah reconnect |
| Aksesibilitas | axe-core di Playwright | 0 violation serius di halaman utama |
| Visual | Playwright screenshot | Palet, inspector, 12 template |

**Definition of Done per fitur:** test unit + e2e untuk happy path & 1 error path; telemetry event; dokumentasi singkat di `docs/`; feature flag bila menyentuh realtime/persistensi.

## 2.13 Performa & Jalur Skala

**Anggaran performa klien:** 500 node/750 edge → 60 fps drag; 2.000 node → ≥ 30 fps; memori tab < 250 MB; ukuran bundle awal < 250 KB gzip (editor di-lazy load; Mermaid hanya dimuat saat tab import/parse dibutuhkan — untuk export tidak perlu Mermaid runtime karena serializer kita sendiri).

**Anggaran server:** 1 vCPU/512 MB Node menangani ± 300 koneksi WS aktif dan ± 150 update/dtk agregat (benchmark sebelum GA); persist 1 board < 20 ms; fan-out Redis < 10 ms.

**Jalur skala bertahap:**

1. **0–1.000 workspace:** 1 region, 2 mesin API+WS, 1 worker, Neon 0,25 CU. Cukup.
2. **1.000–10.000 workspace:** pisahkan `realtime` dari `api`; tambah mesin WS; Redis pub/sub sudah siap; read replica Postgres untuk list/export; snapshot worker di-scale.
3. **> 10.000 atau event loop jenuh:** evaluasi Go untuk (a) gateway WS dengan `yrs` binding, atau (b) render service (SVG/PNG) CPU-bound; API tetap TS. Keputusan berbasis profil, bukan spekulasi.

## 2.14 Estimasi, Timeline, Tim

| Fase | Durasi | Deliverable | Estimasi effort |
|---|---|---|---|
| 0 Fondasi | 2 minggu | Monorepo, `@podmesh/model` (port dari prototipe + test corpus), skema DB, auth | 1,5 orang-minggu BE + 1 FE |
| 1 MVP | 6 minggu | Editor React + Yjs single-user, cloud save, share link, export | 2 FE + 1 BE + 0,5 design |
| 2 Kolaborasi | 4 minggu | Realtime, presence, history, template, API key, desktop Tauri + AppImage | 2 FE + 1 BE + 0,5 desktop |
| 3 Agent & GA | 4 minggu | MCP, CLI, billing, hardening, docs, launch | 1,5 FE + 1 BE + 0,5 design |
| **Total** | **16 minggu** | GA | **± 38 orang-minggu** |

**Urutan kritis:** `@podmesh/model` harus selesai di Fase 0 (dipakai semua); realtime sebaiknya mulai dirancang di Fase 1 (skema Yjs sudah final) walau UI kolaborasi menyusul; MCP bergantung pada API key + export endpoint (Fase 2); desktop bergantung pada `packages/client` + stabilnya build web, jadi dikerjakan paralel di Fase 2.

## 2.15 Aplikasi Desktop Linux (Tauri 2 + AppImage)

### 2.15.1 Keputusan: Tauri 2 vs Electron

| Kriteria | Tauri 2 (dipilih) | Electron |
|---|---|---|
| Ukuran distribusi | ± 10–25 MB (AppImage) | ± 90–150 MB |
| Memori idle | ± 80–150 MB (WebKitGTK sistem) | ± 200–350 MB (Chromium bundled) |
| Runtime yang dibundel | Tidak ada Node/Chromium; shell Rust kecil | Chromium + Node penuh |
| Reuse kode web | Build statis Vite yang sama | Sama |
| Konsistensi rendering | Bergantung WebKitGTK (perlu uji distro) | Chromium konsisten |
| Kebutuhan produk | Editor SVG ringan, offline, file lokal, update — tidak butuh Node di desktop | Overkill |

**Keputusan: Tauri 2** — target utama adalah developer Linux yang menghargai binary kecil, startup cepat, dan integrasi OS. Electron hanya dipertimbangkan ulang bila hasil uji WebKitGTK menunjukkan bug render yang memblokir (keputusan di akhir Fase 2 berdasarkan smoke test distro).

### 2.15.2 Arsitektur desktop

```mermaid
flowchart LR
  subgraph Tauri["apps/desktop (Tauri 2 · Linux)"]
    WEBVIEW["WebView WebKitGTK<br/>build statis apps/web + packages/ui"]
    CMD["Rust commands<br/>file, deep link, single-instance, updater"]
    SQL[("SQLite lokal<br/>local_boards, yjs_state")]
  end

  subgraph Shared["Kode bersama"]
    CLIENT["packages/client<br/>HocuspocusProvider + LocalStore adapter"]
    MODEL["@podmesh/model"]
  end

  WEBVIEW <--> CLIENT
  WEBVIEW --> MODEL
  CLIENT <-->|"invoke command"| CMD
  CMD <--> SQL
  CLIENT <-->|"wss + REST"| CLOUD["Podmesh cloud (API + realtime)"]
```

- **Renderer:** build statis `apps/web` (React 19 + SVG) dimuat di WebView; tidak ada server Node lokal. Semua logika model/layout/export tetap di `@podmesh/model` (TypeScript murni).
- **Platform adapter (`packages/client`):** antarmuka `PlatformApi` dengan implementasi web dan Tauri:

```ts
interface PlatformApi {
  kind: 'web' | 'desktop';
  copyText(text: string): Promise<void>;
  saveFile(name: string, content: string): Promise<void>;
  openFile(accept: string[]): Promise<{ name: string; content: string } | null>;
  onOpenFile(cb: (file: { name: string; content: string }) => void): () => void; // deep link + file association
  localStore: LocalStore; // IndexedDB (web) | SQLite (desktop)
  checkForUpdate?(): Promise<UpdateInfo | null>; // desktop saja
}

interface LocalStore {
  loadBoard(boardId: string): Promise<Uint8Array | null>; // Yjs state
  saveBoard(boardId: string, state: Uint8Array, meta: { title: string; mermaid: string; updatedAt: number }): Promise<void>;
  listLocalBoards(): Promise<LocalBoardMeta[]>;
  deleteBoard(boardId: string): Promise<void>;
}
```

- **Local store desktop:** SQLite (plugin SQL Tauri / command Rust) dengan tabel `local_boards(id TEXT PK, title TEXT, yjs_state BLOB, mermaid TEXT, workspace_id TEXT NULL, updated_at INTEGER)`. Alasan tidak memakai IndexedDB di desktop: menghindari kuota/eviction WebKitGTK dan memberi kontrol backup file. Web tetap memakai `y-indexeddb`.
- **Mode board:**
  - **Board lokal** (tanpa login): hanya ada di SQLite, tidak membuka WS; bisa export `.mmd`/prompt; tombol "Pindahkan ke workspace" meng-upload ke cloud saat login.
  - **Board cloud:** disimpan di server, di-cache di SQLite; edit offline masuk Yjs doc lokal dan disinkronkan saat online (mekanisme reconnect §2.7.9).
- **Native commands Rust (allowlist minimal):**
  - `dialog` open/save untuk `.mmd`/`.txt`/`.md`.
  - `fs` baca/tulis hanya path yang dipilih user (scope via capability).
  - `sql` untuk local store.
  - `deep-link` (`podmesh://board/<id>`), `single-instance` (fokus jendela yang ada, bukan buka proses baru).
  - `updater` (opt-in) dengan verifikasi signature.
- **File association:** MIME `text/vnd.podmesh.mmd` / ekstensi `.mmd` didaftarkan lewat desktop entry; membuka file dari file manager memicu event `onOpenFile` → import Mermaid seperti Flow B.
- **Clipboard:** memakai API clipboard WebView; fallback command Tauri bila API browser tidak tersedia di WebKitGTK.
- **Multi-window:** v1 single window; deep link ke board lain mengganti board aktif di jendela yang sama (bisa multi-window pasca-GA).

### 2.15.3 Packaging & distribusi

- **Target:** AppImage x86_64 (wajib), arm64 (opsional). Linux only di v1.
- **Build baseline:** runner CI `ubuntu-22.04` untuk glibc baseline; `pnpm --filter web build` lalu `tauri build --bundles appimage`.
- **Runtime dependency:** WebKitGTK 4.1 (`webkit2gtk-4.1`) dan GTK 3 tersedia di distro target (Ubuntu 22.04+, Debian 12+, Fedora 38+). AppImage tidak membundel WebKitGTK; cek versi saat startup dan tampilkan pesan jelas bila tidak ada. Bila FUSE tidak tersedia, dokumentasikan `./Podmesh-*.AppImage --appimage-extract-and-run`.
- **Artefak:** `Podmesh-<versi>-x86_64.AppImage` + `SHA256SUMS` + signature updater (`.sig`) di GitHub Releases; ukuran target < 25 MB.
- **Auto-update:** opt-in, default hanya cek manual di menu Help; paket diunduh dari endpoint update, signature diverifikasi, lalu AppImage diganti atomik saat restart. Bila gagal, tetap di versi lama.
- **Desktop entry:** nama "Podmesh", ikon, kategori Development/Graphics, MIME `.mmd`, scheme `x-scheme-handler/podmesh`.
- **Telemetry:** sama dengan web (Sentry + event analitik), bisa dimatikan di Settings; tidak ada akses jaringan lain.

### 2.15.4 Testing & CI desktop

- **Unit:** adapter platform (mock invoke), format local store, parsing deep link.
- **Integrasi:** `tauri-driver` + WebDriver di CI Linux: launch app, buat board lokal, simpan, restart, buka ulang, buka `.mmd`, cek isi board.
- **Smoke AppImage:** jalankan AppImage hasil build di `xvfb-run` dengan `--appimage-extract-and-run`; assert proses hidup, jendela terbuka (window title via xdotool), tidak ada crash di log; cek ukuran file < 25 MB.
- **Manual matriks distro sebelum rilis:** Ubuntu 22.04, Ubuntu 24.04, Debian 12, Fedora 38+ (minimal 3 distro per rilis).
- **Checklist rilis:** versi sinkron dengan `apps/web`, changelog, checksum, signature update, catatan dependensi WebKitGTK.

---

## Lampiran A — Contoh output Mermaid & prompt agent

**Mermaid (dari kanvas):**

```mermaid
flowchart TD
classDef primary fill:#eef2ff,stroke:#4f46e5,color:#312e81
classDef data fill:#ecfdf5,stroke:#059669,color:#064e3b
  U((User))
  GW[API Gateway]
  SVC[User Service]
  DB[(Postgres)]
  subgraph svc[Backend Services]
    SVC
    Q[[Event Bus]]
  end
  U -->|request| GW
  GW -->|auth ok| SVC
  SVC -->|query| DB
  SVC -.->|emit event| Q
  class U primary
  class DB data
```

**Prompt agent (mode ringkas):**

````text
Berikut diagram arsitektur dalam format Mermaid. Pakai ini sebagai source of truth
untuk struktur/komponen/alur — jangan ubah nama node atau relasi kecuali saya minta.

```mermaid
<kode di atas>
```

Aturan:
- Nama node = id di kode (U, GW, SVC, ...), label = teks di dalam kurung.
- Relasi berlabel (-->|label|) menandakan kondisi/aksi; garis dotted = async/signal.
- classDef/class menandai peran (primary/data); hormati grouping subgraph.
- Kalau perlu kode lebih detail, turunkan dari diagram ini, bukan bikin dari nol.
````

## Lampiran B — Checklist kesiapan MVP

- [ ] `@podmesh/model` lulus corpus round-trip 150+ dan fuzz di CI.
- [ ] Auth OAuth + magic link jalan; sesi aman (cookie httpOnly, CSRF).
- [ ] Board CRUD + autosave (debounce 2 dtk) + list board dengan thumbnail.
- [ ] Share link viewer/editor + revoke memutus akses.
- [ ] Export `.mmd`, copy Mermaid, prompt agent — semua dari satu `buildAgentPrompt`.
- [ ] Undo/redo 50 langkah; keyboard shortcut lengkap; tidak ada regresi drag.
- [ ] E2E Playwright hijau untuk 5 flow utama; axe 0 violation serius.
- [ ] Observability dasar: error tracking, log terstruktur, 4 dashboard metrik, 3 alert.
- [ ] Backup PITR aktif + 1 drill restore sukses.
- [ ] Halaman status & runbook insiden 1 halaman.
- [ ] 8 design partner mencoba dan memberi skor "akan pakai lagi" ≥ 4/5.
- [ ] Realtime: 2 instance + Redis lolos test chaos (Redis mati, instance restart, reconnect storm) tanpa update hilang.
- [ ] Desktop: AppImage < 25 MB lolos smoke test di CI dan 3 distro Linux; offline save/reopen dan deep link jalan.

## Lampiran C — Status prototipe vs rancangan

| Rancangan | Prototipe (`whiteboard.html`) | Gap ke MVP |
|---|---|---|
| F-01 kanvas | pan/zoom/drag/select/delete | undo/redo, multi-select |
| F-02 palet + grup | 11 bentuk + grup, adopsi node, drag utuh | resize manual, nesting grup |
| F-03 konektor | port 4 sisi, label, panah, gaya, swap | routing ortogonal (opsional) |
| F-04 inspector | label, bentuk, warna, class, grup | rename id, duplikat node |
| F-05 auto layout | layered TD/LR/BT/RL | spacing per layar, layout per grup |
| F-06 round-trip | Mermaid 11 di klien, idempoten | corpus test otomatis, warning syntax |
| F-07 export | copy, `.mmd`, prompt, import | mode prompt detail, export JSON/SVG/PNG |
| F-08/F-09 cloud & share | localStorage saja | seluruh backend Fase 1 |
| F-20 desktop | belum ada (web saja) | Tauri 2 shell + AppImage + SQLite lokal + offline sync (§2.15) |
