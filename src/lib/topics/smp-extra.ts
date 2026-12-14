import { Subject } from "./types";

export const SMP_EXTRA_SUBJECTS: Record<string, Subject[]> = {
  "Kelas 7 SMP": [
    {
      name: "Pendidikan Agama Islam (PAI) & Budi Pekerti",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Al-Qur'an, Hadis & Hukum Tajwid",
          subtopics: ["Q.S. An-Nisa:59 & An-Nahl:64 tentang menaati aturan dan Al-Qur'an", "Hukum bacaan Alif Lam Syamsiyah dan Qamariyah", "Mengenal Hadis sebagai sumber hukum Islam kedua", "Menghindari sikap ghibah dan membudayakan tabayyun"],
        },
        {
          name: "Iman Kepada Malaikat & Asmaul Husna",
          subtopics: ["Asmaul Husna Al-'Alim, Al-Khabir, As-Sami', Al-Basir", "Tugas spesifik 10 Malaikat dan hikmah beriman kepada Malaikat", "Mawas diri (muhasabah) dalam kehidupan pelajar"],
        },
        {
          name: "Thaharah, Shalat Berjamaah & Sejarah Bani Umayyah",
          subtopics: ["Hadas kecil, hadas besar, mandi wajib, wudhu & tayammum", "Ketentuan Shalat Berjamaah, makmum masbuk & Shalat Jumat", "Rukhsah dalam ibadah (Jamak, Qashar, tayammum)", "Sejarah peradaban Islam masa Dinasti Bani Umayyah di Damaskus"],
        },
      ],
    },
    {
      name: "Seni Budaya (Rupa, Musik, Tari & Teater)",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Seni Rupa: Menggambar Flora, Fauna & Alam Benda",
          subtopics: ["Prinsip komposisi, proporsi, keseimbangan & perspektif", "Teknik arsir, dussel, pointilis, dan aquarel", "Ragam hias Nusantara pada media kayu dan tekstil"],
        },
        {
          name: "Seni Musik, Tari & Teater Dasar",
          subtopics: ["Teknik vokal unisono dan paduan suara", "Permainan musik ansambel campuran", "Level dan pola lantai gerak tari tradisional", "Teknik olah tubuh, olah vokal, dan olah rasa dalam fragmen"],
        },
      ],
    },
    {
      name: "Prakarya & Kewirausahaan SMP",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Kerajinan Serat, Tekstil & Rekayasa Teknologi Konstruksi",
          subtopics: ["Pengolahan bahan serat alam dan tekstil", "Membuat miniatur jembatan dan teknologi konstruksi", "Budidaya tanaman sayuran hidroponik & organik", "Pengolahan buah dan sayuran segar menjadi minuman sehat"],
        },
      ],
    },
    {
      name: "PJOK (Pendidikan Jasmani, Olahraga & Kesehatan)",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Permainan Invasi, Net, Atletik & Kebugaran Jasmani",
          subtopics: ["Teknik dasar passing, kontrol, dan shooting sepak bola/basket", "Teknik dasar passing dan servis bola voli", "Lari jarak pendek (start jongkok) dan tolak peluru dasar", "Latihan daya tahan, kekuatan otot & pola makan sehat bergizi"],
        },
      ],
    },
    {
      name: "Bahasa Arab SMP",
      curriculum: "Madrasah / Pesantren (Kemenag)",
      topics: [
        {
          name: "At-Ta'aruf, Al-Marafiq Al-Madrasiyyah & Adawat",
          curriculum: "Madrasah / Pesantren (Kemenag)",
          subtopics: ["Percakapan perkenalan (At-Ta'aruf) menggunakan Dhamir", "Kosakata peralatan sekolah dan ruangan madrasah", "Pengenalan Mubtada dan Khabar sederhana", "Angka 1-100 dan jam (As-Sa'ah) dalam Bahasa Arab"],
        },
      ],
    },
    {
      name: "Bahasa Daerah & Asing Pilihan",
      curriculum: "Bahasa & Keterampilan",
      topics: [
        {
          name: "Bahasa Daerah, Jepang, Mandarin & Jerman Dasar",
          curriculum: "Bahasa & Keterampilan",
          subtopics: ["Teks deskripsi & unggah-ungguh bahasa daerah", "Bahasa Jepang dasar: Hiragana & perkenalan (Hajimemashite)", "Bahasa Mandarin dasar: Pinyin, nada, dan angka 1-100", "Bahasa Jerman dasar: Begrüßung & Zahlen"],
        },
      ],
    },
    {
      name: "Cambridge Lower Secondary Stage 7",
      curriculum: "Cambridge International",
      topics: [
        {
          name: "Cambridge Lower Secondary Math, Science & English (Stage 7)",
          curriculum: "Cambridge International",
          subtopics: ["Integers, Expressions, Equations & Angle Properties", "Cells, Microorganisms, Particle Theory & Separating Mixtures", "Forces, Energy Transfers & Earth in Space", "Writing Summaries, Fiction Analysis & Global Perspectives"],
        },
      ],
    },
    {
      name: "Olimpiade SMP (OSN Matematika & IPA)",
      curriculum: "Olimpiade & Kompetisi",
      topics: [
        {
          name: "Fondasi OSN Matematika & IPA SMP",
          curriculum: "Olimpiade & Kompetisi",
          subtopics: ["Teori bilangan: FPB/KPK Euclid & modulo dasar", "Aljabar: manipulasi bentuk aljabar & ketaksamaan dasar", "Geometri segitiga & kesebangunan awal", "Fisika mekanika & biologi sel tingkat olimpiade"],
        },
      ],
    },
  ],
  "Kelas 8 SMP": [
    {
      name: "Pendidikan Agama Islam (PAI) & Budi Pekerti",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Pelestarian Alam (Ar-Rum:41) & Tajwid Ra serta Lam Jalalah",
          subtopics: ["Kandungan Q.S. Ar-Rum:41, Ibrahim:32 & Az-Zukhruf:13", "Hukum bacaan Ra Tafkhim & Tarqiq serta Lam Jalalah", "Etika Islam terhadap lingkungan dan keberlanjutan alam"],
        },
        {
          name: "Iman Kepada Kitab Allah & Nabi Rasul",
          subtopics: ["Mengenal 4 Kitab suci Allah dan Suhuf", "Sifat-sifat Nabi dan Rasul serta Rasul Ulul Azmi", "Akhlak amanah, jujur, dan menjauhi perbuatan tercela"],
        },
        {
          name: "Shalat Gerhana, Istisqa, Jenazah & Masa Abbasiyah",
          subtopics: ["Tata cara Shalat Kusuf/Khusuf, Istisqa, dan Jenazah", "Masa keemasan ilmu pengetahuan Dinasti Abbasiyah di Baghdad", "Moderasi beragama (Wasathiyah) dan toleransi antar umat"],
        },
      ],
    },
    {
      name: "Seni Budaya & Prakarya SMP",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Gambar Model, Ilustrasi Digital, Musik Tradisi & Tari",
          subtopics: ["Menggambar model objek manusia dan proporsi tubuh", "Membuat komik dan ilustrasi poster manual/digital", "Memainkan alat musik tradisional Nusantara", "Merancang kerajinan limbah keras (kaca, kerang, plastik) & pengolahan serealia"],
        },
      ],
    },
    {
      name: "PJOK (Pendidikan Jasmani, Olahraga & Kesehatan)",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Strategi Permainan Bola, Bela Diri & Pergaulan Sehat",
          subtopics: ["Variasi dan kombinasi permainan bola basket/voli/bulu tangkis", "Lompat jauh gaya jongkok & lari estafet", "Jurus pencak silat berpasangan & senam ketangkasan", "Pencegahan pergaulan bebas dan bahaya NAPZA"],
        },
      ],
    },
    {
      name: "Bahasa Arab & Bahasa Asing SMP",
      curriculum: "Madrasah / Pesantren (Kemenag)",
      topics: [
        {
          name: "Yaumiyyatuna, Al-Hiwayah & Ar-Riyadhah",
          curriculum: "Madrasah / Pesantren (Kemenag)",
          subtopics: ["Fi'il Mudhari' dan kalimat aktivitas sehari-hari", "Bercerita tentang hobi dan olahraga dalam Bahasa Arab", "Jumlah Fi'liyyah dan Jumlah Ismiyyah dasar", "Bahasa Jepang/Mandarin/Korea percakapan tingkat pemula lanjut"],
        },
      ],
    },
    {
      name: "Cambridge Lower Secondary Stage 8",
      curriculum: "Cambridge International",
      topics: [
        {
          name: "Cambridge Lower Secondary Math, Science & English (Stage 8)",
          curriculum: "Cambridge International",
          subtopics: ["Linear Graphs, Pythagoras, Surface Area & Probability", "Respiration, Blood Circulation, Solubility & Exothermic Reactions", "Light Reflection/Refraction, Electromagnets & Climate", "Persuasive Writing, Bias Detection & Structuring Arguments"],
        },
      ],
    },
    {
      name: "Olimpiade SMP (OSN Matematika, IPA & IPS)",
      curriculum: "Olimpiade & Kompetisi",
      topics: [
        {
          name: "Pemantapan OSN-K & OSN-P SMP",
          curriculum: "Olimpiade & Kompetisi",
          subtopics: ["Persamaan Diophantine linear & kongruensi modulo", "Teorema Menelaus, Ceva, dan lingkaran dalam geometri", "Kombinatorika: prinsip inklusi-eksklusi & Pigeonhole Principle", "Soal HOTS Optika, Fluida, Genetika & Dinamika Kependudukan"],
        },
      ],
    },
  ],
  "Kelas 9 SMP": [
    {
      name: "Pendidikan Pancasila (PPKN)",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Dinamika Perwujudan Pancasila & Pembukaan UUD 1945",
          subtopics: ["Pancasila dari masa awal kemerdekaan hingga Reformasi", "Pancasila sebagai ideologi terbuka", "Makna alinea 1-4 Pembukaan UUD NRI Tahun 1945", "Kedaulatan rakyat dan sistem pemerintahan Indonesia"],
        },
        {
          name: "Keberagaman, Harmoni Sosial & Bela Negara",
          subtopics: ["Faktor penyebab konflik SARA & upaya pencegahannya", "Harmoni dalam keberagaman sosial, budaya, ekonomi & gender", "Semangat dan komitmen bela negara dalam NKRI"],
        },
      ],
    },
    {
      name: "Pendidikan Agama Islam (PAI) & Budi Pekerti",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Semangat Keilmuan (Al-Mujadilah:11) & Tajwid Mad",
          subtopics: ["Kandungan Q.S. Al-Mujadilah:11 & Az-Zumar:9 tentang ilmu", "Macam-macam hukum bacaan Mad Far'i (Mad Wajib, Jaiz, Arid Lissukun)", "Etika mencari ilmu dan menghormati guru"],
        },
        {
          name: "Iman Hari Akhir, Qadha-Qadar, Kurban, Akikah & Peradaban Turki Usmani",
          subtopics: ["Peristiwa alam barzakh, yaumul ba'ats, hisab, dan mizan", "Ketentuan penyembelihan hewan Kurban dan Akikah", "Sejarah Daulah Syafawiyah, Mughal, dan Turki Usmani", "Masuknya Islam ke Nusantara dan dakwah Wali Songo"],
        },
      ],
    },
    {
      name: "Seni Budaya & Prakarya SMP",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Seni Lukis, Seni Grafis, Pameran & Elektronika Dasar",
          subtopics: ["Aliran seni lukis (Realisme, Impresionisme, Ekspresionisme)", "Teknik cetak grafis (cetak tinggi, dalam, datar, saring)", "Instalasi listrik rumah tangga & dasar rangkaian elektronika", "Pengolahan hasil peternakan & perikanan menjadi pangan bergizi"],
        },
      ],
    },
    {
      name: "PJOK (Pendidikan Jasmani, Olahraga & Kesehatan)",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Permainan Strategis, Kebugaran & P3K Lanjut",
          subtopics: ["Pola penyerangan dan pertahanan dalam permainan beregu", "Tes kebugaran jasmani Indonesia (TKJI) & pengukuran BMI", "P3K kondisi darurat (pingsan, kram, keseleo) dan aktivitas fisik teratur"],
        },
      ],
    },
    {
      name: "IPA Kimia (Kelas 9)",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Atom, Ion, Molekul & Reaksi Kimia Sederhana",
          subtopics: ["Partikel penyusun atom (proton, neutron, elektron)", "Nomor atom, nomor massa, dan isotop", "Pembentukan ion dan ikatan kimia sederhana", "Asam, Basa, Garam, indikator pH & reaksi penetralan"],
        },
        {
          name: "Teknologi Ramah Lingkungan & Tanah",
          subtopics: ["Komposisi tanah dan organisme tanah", "Prinsip teknologi ramah lingkungan (biogas, panel surya, fitoremediasi)"],
        },
      ],
    },
    {
      name: "Bahasa Arab & Bahasa Asing SMP (Kelas 9)",
      curriculum: "Madrasah / Pesantren (Kemenag)",
      topics: [
        {
          name: "Ra'su As-Sanah Al-Hijriyah, Nuzulul Qur'an & Wisata Alam",
          curriculum: "Madrasah / Pesantren (Kemenag)",
          subtopics: ["Fi'il Madhi & Tashrif Fi'il Madhi dasar", "Memahami teks bacaan sejarah Islam dalam Bahasa Arab", "Jumlah Ismiyyah dengan Kana wa Akhwatuha dasar"],
        },
      ],
    },
    {
      name: "Cambridge Lower Secondary Checkpoint Prep (Stage 9)",
      curriculum: "Cambridge International",
      topics: [
        {
          name: "Cambridge Lower Secondary Checkpoint (Stage 9)",
          curriculum: "Cambridge International",
          subtopics: ["Simultaneous Equations, Quadratics & Circle Theorems", "Periodic Table Trends, Reactivity Series & Rates of Reaction", "Photosynthesis, Inheritance, Pressure & Moments", "Checkpoint Essay Structuring & Inference Skills"],
        },
      ],
    },
    {
      name: "Persiapan Ujian Sekolah, TKA & SMA Unggulan",
      curriculum: "Olimpiade & Kompetisi",
      topics: [
        {
          name: "Bedah Soal Seleksi SMA Unggulan (MAN IC, Pradita, Taruna Nusantara)",
          curriculum: "Olimpiade & Kompetisi",
          subtopics: ["Strategi soal penalaran Matematika & aljabar kompetisi", "Analisis grafik percobaan Fisika, Kimia & Biologi", "Literasi bacaan panjang Bahasa Indonesia & Bahasa Inggris", "Simulasi TPA (Tes Potensi Akademik) Logika & Spasial"],
        },
      ],
    },
  ],
};
