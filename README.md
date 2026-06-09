# MonitorApp 
Aplikasi web sederhana untuk memantau produktivitas, tugas, bug, dan standup harian tim developer secara real-time. Proyek ini dibuat untuk memenuhi tugas UAS Rekayasa Perangkat Lunak & Sistem Informasi.

---

## Fitur Utama

### 1. Login & Pembagian Role (Tech Lead vs Developer)
Sistem login sudah aman menggunakan enkripsi password `bcrypt` dan token `JWT`. Hak aksesnya dibagi dua:
*   **Tech Lead (Ketua Tim)**: Punya akses penuh. Bisa buat/atur sprint, kelola tugas, bug, edit role anggota tim, dan menghapus data (*Delete*).
*   **Developer (Anggota Tim)**: Fokus update status tugas, laporin bug, dan isi laporan harian (*Daily Standup*).

### 2. Dashboard Analitik (Biar Gampang Ambil Keputusan)
Ada visualisasi grafik keren pakai **Chart.js** yang langsung berubah secara real-time:
*   **Sprint Velocity**: Grafik batang planned vs actual story points biar tau kapasitas kerja tim tiap sprint.
*   **Task Distribution**: Chart lingkaran (*pie chart*) untuk melihat penyebaran status tugas (*Backlog, In Progress, In Review, Done*).
*   **Cycle Time**: Grafik garis rata-rata waktu penyelesaian tugas dalam satuan jam.
*   **Bug Reopen Rate**: Persentase bug yang dibuka kembali karena masih ada eror.
*   **Summary Stats**: Angka cepat jumlah user, sprint aktif, task kelar, open bugs, dan standup hari ini.

### 3. Manajemen Data Lengkap (CRUD)
*   **Sprint**: Buat sprint baru, pasang target story points, dan update statusnya.
*   **Task**: Bikin tugas baru, atur story points, tunjuk developernya, dan pindahin status alur kerjanya.
*   **Bug**: Laporin bug, kasih tingkat keparahan (*severity*), dan catat berapa kali bug tersebut di-reopen.
*   **Daily Standup**: Tempat developer isi laporan harian (kemarin ngerjain apa, hari ini mau apa, ada kendala/blocker apa enggak).
*   **Manajemen Tim**: Kelola anggota, ubah peran (*Edit Role*), atau hapus anggota tim lewat modal popup.

### 4. Download Laporan PDF
Sekali klik, data dashboard langsung di-convert jadi laporan PDF yang rapi (lengkap dengan grafik dan tabel workload tim) lewat library `PDFKit`.

---

## Teknologi yang Digunakan

*   **Backend**: Node.js, Express.js, MySQL (Database), JWT (Sesi Login), bcrypt (Enkripsi password).
*   **Frontend**: HTML5, CSS (Vanilla kustom, responsif di HP/Laptop), JavaScript Vanilla (tanpa framework ribet, pakai fetch API).
*   **Library PDF & Chart**: PDFKit, Chart.js.

---

## Folder Proyek

```text
├── src/
│   ├── config/             # Koneksi ke database
│   ├── controllers/        # Logika bisnis aplikasi
│   ├── middlewares/        # Penjaga rute (auth) & penanganan eror terpusat
│   ├── models/             # Query SQL ke database
│   ├── routes/             # Rute/endpoint API
│   └── app.js              # File utama server Express
├── public/                 # Tampilan frontend (HTML, CSS, JS)
│   ├── css/
│   ├── js/
│   ├── login.html
│   ├── register.html
│   ├── dashboard.html
│   ├── tasks.html
│   ├── bugs.html
│   ├── standups.html
│   └── team.html
├── database.sql            # File SQL buat bikin tabel database
├── .env.example            # Contoh konfigurasi file .env
├── package.json            # Daftar library node_modules
└── README.md               # Dokumentasi ini
```

---

## Cara Install & Menjalankan di Lokal

### Persiapan
*   Sudah install **Node.js** di laptop/komputer.
*   Sudah ada **MySQL Server** aktif.

### Langkah-langkah
1.  **Buka Terminal** masuk ke folder proyek ini.
2.  **Install Library**:
    ```bash
    npm install
    ```
3.  **Setup Database**:
    *   Buat database baru di MySQL, misalnya beri nama `monitor_db`.
    *   Import file `database.sql` ke database baru tersebut.
4.  **Atur File Konfigurasi**:
    *   Duplikat file `.env.example` dan ganti namanya jadi `.env`.
    *   Buka file `.env` lalu sesuaikan dengan database MySQL Anda:
        ```env
        PORT=3000
        DB_HOST=localhost
        DB_USER=root
        DB_PASSWORD=password_mysql_kamu
        DB_NAME=monitor_db
        JWT_SECRET=tulis_key_bebas_di_sini
        ```
5.  **Jalankan Aplikasi**:
    *   Mode pengembangan (auto-reload saat kode diubah):
        ```bash
        npm run dev
        ```
    *   Mode biasa:
        ```bash
        npm start
        ```
6.  Buka browser dan akses alamat: `http://localhost:3000`.