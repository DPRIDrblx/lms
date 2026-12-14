import { Subject } from "./types";

export const SMA_EXTRA_SUBJECTS: Record<string, Subject[]> = {
  "Kelas 10 SMA/K": [
    {
      name: "Matematika Tingkat Lanjut / Kurikulum Merdeka",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Eksponen, Logaritma & Barisan/Deret (Kurikulum Merdeka)",
          subtopics: ["Sifat pangkat rasional & fungsi eksponen pertumbuhan/peluruhan", "Definisi & hukum logaritma", "Barisan aritmetika, geometri & deret tak hingga", "Sistem Persamaan Linear Tiga Variabel (SPLTV) & SPtLDV"],
        },
        {
          name: "Vektor & Trigonometri Dasar",
          subtopics: ["Konsep vektor di R2 dan R3", "Operasi penjumlahan, pengurangan & perkalian skalar vektor", "Perbandingan trigonometri segitiga siku-siku & sudut istimewa"],
        },
      ],
    },
    {
      name: "Ekonomi",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Konsep Dasar Ilmu Ekonomi & Kelangkaan",
          subtopics: ["Kelangkaan (Scarcity) & Biaya Peluang (Opportunity Cost)", "Kebutuhan vs Keinginan & Skala Prioritas", "Prinsip, Motif & Pembagian Ilmu Ekonomi (Mikro, Makro, Syariah)"],
        },
        {
          name: "Masalah Ekonomi & Sistem Ekonomi",
          subtopics: ["Masalah pokok ekonomi klasik dan modern (What, How, For Whom)", "Sistem ekonomi tradisional, komando, pasar, dan campuran"],
        },
        {
          name: "Permintaan, Penawaran & Keseimbangan Pasar",
          subtopics: ["Hukum dan fungsi Permintaan (Qd) serta Penawaran (Qs)", "Menentukan harga & jumlah keseimbangan pasar (Market Equilibrium)", "Elastisitas harga permintaan & penawaran", "Struktur pasar (Persaingan Sempurna, Monopoli, Oligopoli)"],
        },
        {
          name: "Lembaga Jasa Keuangan & Bank Sentral",
          subtopics: ["Peran Bank Indonesia (BI) & Sistem Pembayaran (QRIS, BI-FAST)", "Otoritas Jasa Keuangan (OJK)", "Perbankan konvensional vs perbankan syariah", "Pasar modal, asuransi, dana pensiun & fintech"],
        },
      ],
    },
    {
      name: "Geografi",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Konsep Dasar, Pendekatan & Prinsip Geografi",
          subtopics: ["10 Konsep Esensial Geografi (Lokasi, Jarak, Aglomerasi, dll)", "3 Pendekatan Geografi (Keruangan, Kelingkungan, Kompleks Wilayah)", "4 Prinsip Geografi (Distribusi, Interelasi, Deskripsi, Korologi)"],
        },
        {
          name: "Peta, Penginderaan Jauh & Sistem Informasi Geografis (SIG)",
          subtopics: ["Komponen peta, menghitung skala dan proyeksi peta", "Komponen Penginderaan Jauh (citra foto & non-foto) & interpretasi citra", "Tahapan kerja SIG (Input, Proses, Output) dan analisis overlay"],
        },
        {
          name: "Dinamika Litosfer, Atmosfer & Hidrosfer",
          subtopics: ["Teori tektonik lempeng, vulkanisme, seisme & mitigasi gempa", "Siklus batuan dan pelapukan/erosi", "Lapisan atmosfer, klasifikasi iklim (Koppen, Schmidt-Ferguson)", "Siklus hidrologi, daerah aliran sungai (DAS) & dinamika laut"],
        },
      ],
    },
    {
      name: "Sosiologi",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Fungsi Sosiologi & Hubungan Sosial",
          subtopics: ["Sejarah lahirnya Sosiologi (Auguste Comte, Durkheim, Weber, Marx)", "Interaksi sosial: syarat (kontak & komunikasi) serta bentuk asosiatif/disosiatif", "Tindakan sosial dan status/peran sosial"],
        },
        {
          name: "Sosialisasi, Nilai, Norma & Penyimpangan Sosial",
          subtopics: ["Tahapan dan agen sosialisasi", "Tingkatan norma (Cara, Kebiasaan, Tata Kelakuan, Adat)", "Teori perilaku menyimpang dan pengendalian sosial"],
        },
        {
          name: "Metode Penelitian Sosial Sederhana",
          subtopics: ["Merumuskan masalah & rancangan penelitian", "Penelitian kuantitatif vs kualitatif", "Teknik pengumpulan data (observasi, wawancara, angket) & laporan"],
        },
      ],
    },
    {
      name: "Sejarah",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Konsep Ilmu Sejarah & Penelitian Sejarah",
          subtopics: ["Berpikir diakronis, sinkronis, kronologi & periodisasi", "Sumber sejarah (primer, sekunder, lisan, tertulis, benda)", "Tahapan penelitian: Heuristik, Kritik/Verifikasi, Interpretasi, Historiografi"],
        },
        {
          name: "Masa Praaksara & Kerajaan Hindu-Buddha Nusantara",
          subtopics: ["Kehidupan manusia purba dan jalur migrasi nenek moyang", "Pembabakan zaman batu dan logam", "Teori masuknya Hindu-Buddha & kejayaan Kutai, Sriwijaya, Mataram Kuno, Majapahit"],
        },
        {
          name: "Jaringan Perdagangan & Kerajaan Islam di Nusantara",
          subtopics: ["Teori masuknya Islam (Gujarat, Mekkah, Persia, Cina)", "Kesultanan Samudera Pasai, Aceh, Demak, Mataram Islam, Gowa-Tallo, Ternate-Tidore", "Akulturasi budaya Islam dengan tradisi lokal Nusantara"],
        },
      ],
    },
    {
      name: "Informatika",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Berpikir Komputasional & Struktur Data Dasar",
          subtopics: ["Dekomposisi, Pengenalan Pola, Abstraksi & Algoritma", "Algoritma Pencarian (Linear & Binary Search) dan Pengurutan (Bubble, Insertion, Merge Sort)", "Konsep Tumpukan (Stack) dan Antrean (Queue)"],
        },
        {
          name: "Sistem Komputer, Jaringan & Pemrograman C/Python",
          subtopics: ["Arsitektur Von Neumann, CPU, RAM & Sistem Bilangan (Biner, Oktal, Heksadesimal)", "Topologi jaringan, IP Address, DNS & keamanan jaringan dasar", "Variabel, percabangan, perulangan, array & fungsi dalam Python/C++"],
        },
        {
          name: "Analisis Data & Dampak Sosial Informatika",
          subtopics: ["Pengumpulan, pembersihan, dan visualisasi data spreadsheet/Python", "Etika AI, HAKI (Hak Kekayaan Intelektual) & jejak digital"],
        },
      ],
    },
    {
      name: "Pendidikan Pancasila (PPKN)",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Pancasila, Konstitusi UUD 1945 & Bhinneka Tunggal Ika",
          subtopics: ["Nilai-nilai Pancasila dalam praktik bernegara", "Sejarah perumusan, pengesahan & amandemen UUD 1945", "Tata urutan peraturan perundang-undangan di Indonesia (UU No. 12/2011)", "Identitas individu, kolaborasi budaya & sengketa batas wilayah NKRI"],
        },
      ],
    },
    {
      name: "Pendidikan Agama Islam (PAI) & Budi Pekerti",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Etos Kerja, Syu'abul Iman & Ekonomi Islam Dasar",
          subtopics: ["Kompetisi dalam kebaikan (Q.S. Al-Maidah:48) & etos kerja (At-Taubah:105)", "Menghindari pergaulan bebas dan zina (Al-Isra:32 & An-Nur:2)", "Hakikat Syu'abul Iman (cabang-cabang iman)", "Prinsip asuransi, bank, dan koperasi syariah bebas riba & gharar"],
        },
      ],
    },
    {
      name: "Seni Budaya, PKWU & PJOK",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Seni Rupa/Musik Kontemporer, Kewirausahaan & Kebugaran",
          subtopics: ["Berkarya seni rupa 2D/3D dan eksplorasi musik digital", "Karakteristik wirausahawan, analisis SWOT & perhitungan BEP dasar", "Permainan olahraga beregu, atletik, dan pencegahan HIV/AIDS"],
        },
      ],
    },
    {
      name: "SMK Produktif & Kejuruan Dasar (Kelas 10)",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Dasar PPLG/RPL, TJKT, DKV & Akuntansi SMK",
          subtopics: ["HTML5, CSS3, Layouting Flexbox/Grid & Pemrograman Terstruktur", "Perakitan PC, instalasi OS, crimping kabel UTP & dasar subnetting", "Prinsip desain grafis, tipografi, vektor & bitmap (DKV)", "Persamaan dasar akuntansi, siklus jurnal umum & buku besar (AKL)"],
        },
      ],
    },
  ],
  "Kelas 11 SMA/K": [
    {
      name: "Matematika Tingkat Lanjut (Kurikulum Merdeka)",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Bilangan Kompleks & Polinomial (Suku Banyak)",
          subtopics: ["Bentuk aljabar, polar, konjugat & operasi bilangan kompleks", "Operasi aljabar polinomial & pembagian bersusun/Horner", "Teorema Sisa, Teorema Faktor & akar-akar rasional polinomial"],
        },
        {
          name: "Matriks & Transformasi Geometri",
          subtopics: ["Jenis, kesamaan, operasi & invers matriks ordo 2x2 dan 3x3", "Determinan (Sarrus & Kofaktor) serta penyelesaian SPL dengan matriks", "Translasi, Refleksi, Rotasi, Dilatasi & komposisi matriks transformasi"],
        },
        {
          name: "Fungsi Komposisi, Fungsi Invers & Lingkaran Lanjut",
          subtopics: ["Daerah asal/hasil, komposisi (f o g)(x) & invers f^-1(x)", "Persamaan garis singgung persekutuan dalam dan luar dua lingkaran", "Kedudukan titik, garis, dan dua lingkaran"],
        },
      ],
    },
    {
      name: "Bahasa Indonesia",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Teks Prosedur, Eksplanasi & Ceramah",
          subtopics: ["Struktur, kaidah kebahasaan & penulisan teks prosedur kompleks", "Menganalisis fenomena alam/sosial dalam teks eksplanasi", "Menyusun kerangka ceramah & teknik retorika persuasif"],
        },
        {
          name: "Karya Ilmiah, Proposal & Resensi",
          subtopics: ["Sistematika proposal kegiatan dan proposal penelitian", "Menulis karya tulis ilmiah: latar belakang, kajian teori, daftar pustaka", "Menyusun resensi buku fiksi dan nonfiksi", "Pementasan drama: naskah, unsur intrinsik & dramaturgi"],
        },
      ],
    },
    {
      name: "Ekonomi",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Badan Usaha, Pendapatan Nasional & Pertumbuhan Ekonomi",
          subtopics: ["BUMN, BUMD, BUMS, Koperasi & penghitungan SHU", "Konsep Pendapatan Nasional (GDP, GNP, NNP, NNI, PI, DI)", "Metode perhitungan (Produksi, Pendapatan, Pengeluaran) & Pendapatan per kapita", "Teori pertumbuhan ekonomi vs pembangunan ekonomi & indeks Gini"],
        },
        {
          name: "Ketenagakerjaan, Indeks Harga & Inflasi",
          subtopics: ["Angkatan kerja, jenis pengangguran & solusi mengatasinya", "Menghitung Indeks Harga (Laspeyres, Paasche) & laju inflasi", "Permintaan/penawaran uang (Teori Kuantitas Irving Fisher)"],
        },
        {
          name: "Kebijakan Moneter & Kebijakan Fiskal (APBN/APBD)",
          subtopics: ["Instrumen Kebijakan Moneter (OMO, Diskonto, GWM, Kredit Selektif)", "Struktur APBN & APBD serta jenis-jenis pajak di Indonesia", "Menghitung PPh Pasal 21 dan PBB terutang"],
        },
      ],
    },
    {
      name: "Geografi",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Posisi Strategis Indonesia, Flora-Fauna & SDA",
          subtopics: ["Indonesia sebagai poros maritim dunia", "Persebaran flora dan fauna Indonesia (Garis Wallace & Weber) serta dunia", "Potensi dan pengelolaan SDA kehutanan, pertambangan, kelautan & pariwisata"],
        },
        {
          name: "Ketahanan Pangan, Dinamika Kependudukan & Mitigasi Bencana",
          subtopics: ["Piramida penduduk, bonus demografi & perhitungan proyeksi penduduk", "Keragaman budaya nasional & ekonomi kreatif", "Jenis bencana alam (geologis, hidrometeorologis) & siklus mitigasi bencana"],
        },
      ],
    },
    {
      name: "Sosiologi",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Kelompok Sosial, Stratifikasi & Diferensiasi",
          subtopics: ["Kelompok sosial primer, sekunder, in-group, out-group, Gemeinschaft/Gesellschaft", "Diferensiasi sosial (ras, etnis, agama, profesi)", "Stratifikasi sosial terbuka, tertutup, dan mobilitas sosial"],
        },
        {
          name: "Permasalahan Sosial, Konflik & Integrasi Sosial",
          subtopics: ["Kemiskinan, kriminalitas, kesenjangan sosial & eksklusi sosial", "Faktor penyebab konflik dan bentuk akomodasi (mediasi, arbitrase, konsiliasi)", "Masyarakat multikultural dan integrasi sosial"],
        },
      ],
    },
    {
      name: "Sejarah",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Kolonialisme Eropa & Pergerakan Nasional Indonesia",
          subtopics: ["Kedatangan Portugis, Spanyol, VOC & Tanam Paksa (Cultuurstelsel)", "Perlawanan daerah (Diponegoro, Imam Bonjol, Pattimura, Aceh)", "Politik Etis & kebangkitan organisasi modern (Budi Utomo, SI, Indische Partij, PNI, Sumpah Pemuda)"],
        },
        {
          name: "Pendudukan Jepang hingga Proklamasi Kemerdekaan 1945",
          subtopics: ["Dampak kebijakan ekonomi, militer & sosial pendudukan Jepang", "BPUPKI, PPKI, Peristiwa Rengasdengklok & Proklamasi 17 Agustus 1945", "Revolusi fisik: pertempuran Surabaya, Ambarawa, Bandung Lautan Api & diplomasi KMB"],
        },
      ],
    },
    {
      name: "Informatika & Pemrograman Lanjut",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Strategi Algoritma, Rekursi & Basis Data Relasional",
          subtopics: ["Divide and Conquer, Greedy Algorithm & Pemrograman Dinamis dasar", "Fungsi rekursif & kompleksitas waktu Big-O", "Pemodelan ERD, Normalisasi 1NF-3NF & Query SQL (SELECT, JOIN, GROUP BY)", "Pengembangan aplikasi web dinamis (API & state management)"],
        },
      ],
    },
    {
      name: "Pendidikan Pancasila & PAI (Kelas 11)",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Hak Asasi Manusia, Demokrasi, Munakahat & Toleransi",
          subtopics: ["HAM, demokrasi Pancasila & sistem hukum/peradilan di Indonesia", "Analisis ancaman ideologi, politik, ekonomi, sosial-budaya & pertahanan", "PAI: Berpikir kritis (Ali Imran:190), adab bermedia sosial & hukum pernikahan (Munakahat)", "Perkembangan peradaban Islam masa modern & tokoh pembaru Islam"],
        },
      ],
    },
    {
      name: "Bahasa Asing & Antropologi (Kelas 11)",
      curriculum: "Bahasa & Keterampilan",
      topics: [
        {
          name: "Sastra Inggris, Antropologi & Bahasa Asing Pilihan",
          curriculum: "Bahasa & Keterampilan",
          subtopics: ["English Literature: Poem, Song Lyrics, Short Story & Cause-Effect Texts", "Antropologi: Etnografi, kebudayaan lokal & relativisme budaya", "Bahasa Jepang (JLPT N5), Mandarin (HSK 2), Jerman (A1-A2) & Bahasa Arab Lanjutan"],
        },
      ],
    },
    {
      name: "SMK Produktif & Kejuruan (Kelas 11)",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Kompetensi Keahlian Menengah SMK (PPLG, TJKT, AKL, DKV)",
          subtopics: ["PPLG: Pemrograman Berorientasi Objek (OOP) & Backend REST API", "TJKT: Routing Statis/Dinamis, VLAN MikroTik & Administrasi Server Linux", "AKL: Akuntansi Perusahaan Dagang, Jurnal Khusus & Kartu Piutang/Persediaan", "DKV: Branding Identity, Fotografi Komersial & Video Editing"],
        },
      ],
    },
  ],
  "Kelas 12 SMA/K": [
    {
      name: "Matematika Tingkat Lanjut (Kurikulum Merdeka)",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Geometri Analitik (Irisan Kerucut) & Vektor Lanjut",
          subtopics: ["Persamaan Parabola, Elips, dan Hiperbola", "Garis singgung irisan kerucut", "Proyeksi vektor ortogonal & sudut antar dua vektor"],
        },
        {
          name: "Kalkulus Lanjut (Limit Ketakhinggaan, Trigonometri & Integral)",
          subtopics: ["Limit tak hingga bentuk rasional & irasional", "Turunan kedua, uji kecekungan & nilai stasioner fungsi trigonometri", "Integral substitusi, integral parsial & aplikasi volume benda putar"],
        },
        {
          name: "Statistika Inferensial & Distribusi Peluang",
          subtopics: ["Variabel acak diskrit & kontinu", "Distribusi Binomial & Distribusi Normal (Kurva Z-Score)", "Uji hipotesis sederhana & regresi linear bivariat"],
        },
      ],
    },
    {
      name: "Bahasa Indonesia",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Surat Lamaran Pekerjaan, Teks Cerita Sejarah & Editorial",
          subtopics: ["Sistematika & kebahasaan surat lamaran pekerjaan + CV profesional", "Membedakan fakta dan imajinasi dalam novel/teks sejarah", "Menganalisis opini, fakta & keberpihakan redaksi dalam teks editorial"],
        },
        {
          name: "Kritik Sastra, Esai & Bedah Teks UTBK Literasi",
          subtopics: ["Menulis kritik sastra dan esai reflektif", "Menilai karya sastra dari pendekatan struktural & sosiologis", "Pemahaman bacaan mendalam, ide pokok tersirat & koherensi paragraf"],
        },
      ],
    },
    {
      name: "Ekonomi & Akuntansi",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Perdagangan Internasional, Neraca Pembayaran & Kurs Valas",
          subtopics: ["Teori keunggulan mutlak (Adam Smith) & komparatif (David Ricardo)", "Kebijakan tarif, kuota, larangan impor, subsidi & dumping", "Menghitung kurs beli dan kurs jual valuta asing", "Neraca pembayaran (Balance of Payments) & kerja sama ekonomi internasional"],
        },
        {
          name: "Siklus Akuntansi Perusahaan Jasa",
          subtopics: ["Analisis bukti transaksi & jurnal umum", "Posting ke buku besar & neraca saldo", "Jurnal penyesuaian (Beban dibayar di muka, penyusutan, perlengkapan)", "Kertas kerja (Worksheet 10 kolom), Laporan Laba/Rugi, Perubahan Modal & Neraca", "Jurnal penutup & neraca saldo setelah penutupan"],
        },
        {
          name: "Siklus Akuntansi Perusahaan Dagang",
          subtopics: ["Syarat pembayaran (2/10, n/30) & syarat penyerahan (FOB Shipping/Destination)", "Jurnal khusus (Pembelian, Penjualan, Penerimaan Kas, Pengeluaran Kas)", "Menghitung HPP (Harga Pokok Penjualan) & metode persediaan (FIFO, LIFO, Average)", "Penutupan akun ikhtisar laba/rugi dan HPP"],
        },
      ],
    },
    {
      name: "Geografi",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Konsep Wilayah, Tata Ruang & Interaksi Desa-Kota",
          subtopics: ["Wilayah formal (uniform) vs fungsional (nodal)", "Teori kutub pertumbuhan & teori lokasi industri (Weber)", "Teori interaksi wilayah (Model Gravitasi, Titik Henti, Indeks Konektivitas)", "Dampak urbanisasi & penataan ruang wilayah RTRW"],
        },
        {
          name: "Negara Maju, Negara Berkembang & Geopolitik Dunia",
          subtopics: ["Indikator negara maju dan berkembang (HDI/IPM, PDB)", "Pola pengembangan wilayah di negara berkembang", "Kerja sama regional (ASEAN, Uni Eropa, APEC, BRICS) & posisi Indonesia"],
        },
      ],
    },
    {
      name: "Sosiologi",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Perubahan Sosial, Globalisasi & Ketimpangan Sosial",
          subtopics: ["Teori perubahan sosial (Evolusi, Siklus, Konflik, Fungsional)", "Faktor pendorong & penghambat perubahan sosial", "Dampak globalisasi (westernisasi, konsumerisme, hedonisme, guncangan budaya)", "Strategi pemberdayaan komunitas berbasis kearifan lokal & evaluasi program"],
        },
      ],
    },
    {
      name: "Sejarah",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Indonesia Era Demokrasi Liberal, Terpimpin, Orde Baru & Reformasi",
          subtopics: ["Ancaman disintegrasi bangsa (PKI Madiun, DI/TII, APRA, PRRI/Permesta, G30S)", "Dinamika politik Demokrasi Parlementer & Dekrit Presiden 5 Juli 1959", "Konferensi Asia-Afrika (KAA) & Gerakan Non-Blok (GNB)", "Pembangunan Orde Baru, Krisis Moneter 1998 & Agenda Reformasi"],
        },
        {
          name: "Sejarah Kontemporer Dunia & Geopolitik Global",
          subtopics: ["Perang Dunia I, Perang Dunia II & berdirinya PBB", "Perang Dingin (Blok Barat vs Blok Timur) hingga runtuhnya Uni Soviet", "Konflik Timur Tengah, Apartheid Afrika Selatan & Perang Vietnam"],
        },
      ],
    },
    {
      name: "Informatika & Teknologi Lanjut (Kelas 12)",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Graf, Tree, Kecerdasan Buatan & Proyek Rekayasa",
          subtopics: ["Representasi Graf (BFS, DFS, Shortest Path Dijkstra dasar) & Tree", "Konsep Machine Learning, Neural Network dasar & Etika AI", "Keamanan siber (enkripsi, hashing, OWASP Top 10 dasar) & Cloud Computing"],
        },
      ],
    },
    {
      name: "Pendidikan Pancasila & PAI (Kelas 12)",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Hak Warga Negara, IPTEK, Mawaris & Islam Kontemporer",
          subtopics: ["Hak dan kewajiban warga negara sesuai UUD 1945 & perlindungan hukum", "Pengaruh kemajuan IPTEK terhadap NKRI dan persatuan bangsa", "PAI: Ketentuan Waris (Faraidh/Mawaris), perhitungan bagian ahli waris & Ijtihad", "Peradaban Islam di dunia (Eropa, Amerika, Afrika) & peran Indonesia"],
        },
      ],
    },
    {
      name: "SMK Produktif & Persiapan Uji Kompetensi Keahlian (UKK)",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Proyek Akhir & Persiapan UKK Kelas 12 SMK",
          subtopics: ["PPLG: Pengembangan Aplikasi Fullstack, Autentikasi & Deployment", "TJKT: Keamanan Jaringan Firewall, VPN & Manajemen Bandwidth", "AKL: Aplikasi Komputer Akuntansi (MYOB / Accurate) & Pajak Terapan", "PKWU: Penyusunan Business Plan, Pitch Deck & Digital Marketing"],
        },
      ],
    },
  ],
};
