import { Subject } from "./types";

export const SD_EXTRA_SUBJECTS: Record<string, Subject[]> = {
  "Kelas 1 SD": [
    {
      name: "Matematika",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Pola Gambar, Bilangan & Arah (Kurikulum Merdeka)",
          curriculum: "Kurikulum Merdeka",
          subtopics: [
            "Mengenali pola warna dan bentuk berulang",
            "Melanjutkan pola bilangan loncat 2",
            "Posisi benda (atas, bawah, kanan, kiri, depan, belakang)",
            "Mengelompokkan dan menghitung data tabel turus sederhana",
          ],
        },
        {
          name: "AKM Numerasi Dasar (Kelas 1)",
          curriculum: "Kurikulum Merdeka",
          subtopics: [
            "Soal cerita belanja uang mainan sederhana",
            "Membaca piktogram (diagram gambar) buah favorit",
            "Estimasi banyak benda dalam wadah",
          ],
        },
      ],
    },
    {
      name: "Bahasa Indonesia",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Literasi Teks Bergambar & Kalimat Ajakan (K13 & Merdeka)",
          curriculum: "Kurikulum 2013 (K13)",
          subtopics: [
            "Membaca teks bergambar dan menebak isi cerita",
            "Mengenal kata ajaib: Tolong, Maaf, Terima Kasih, Permisi",
            "Menulis kalimat ajakan (Ayo, Mari) dan kalimat larangan",
            "Penggunaan tanda tanya (?) dan tanda seru (!) sederhana",
          ],
        },
      ],
    },
    {
      name: "Bahasa Inggris",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Greetings & Self Introduction",
          subtopics: ["Hello, Good Morning & Goodbye", "My Name Is & How Are You", "Polite Words (Please, Thank You, Sorry)", "Classroom Objects (Book, Pencil, Bag)"],
        },
        {
          name: "Numbers, Colors & Shapes",
          subtopics: ["Counting 1 to 20 in English", "Primary & Secondary Colors", "Basic Shapes (Circle, Square, Triangle)", "My Favorite Color & Toy"],
        },
        {
          name: "Family, Animals & Fruits",
          subtopics: ["Family Members (Father, Mother, Sister, Brother)", "Domestic & Wild Animals", "Fruits and Vegetables Vocabulary", "Using 'I Have' and 'I Like'"],
        },
        {
          name: "My Body & Daily Activities",
          subtopics: ["Parts of the Body (Head, Eyes, Hands)", "Action Verbs (Walk, Jump, Read, Eat)", "Simple Commands (Stand up, Sit down)"],
        },
      ],
    },
    {
      name: "Pendidikan Agama Islam (PAI) & Budi Pekerti",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Huruf Hijaiyah & Surah Al-Fatihah",
          subtopics: ["Mengenal huruf Hijaiyah Alif sampai Ya", "Tanda baca harakat Fathah, Kasrah, Dhammah", "Hafalan & makna dasar Surah Al-Fatihah", "Surah Al-Ikhlas dan adab membaca Al-Qur'an"],
        },
        {
          name: "Rukun Iman & Rukun Islam",
          subtopics: ["Menghafal 6 Rukun Iman", "Menghafal 5 Rukun Islam", "Mengenal Asmaul Husna (Ar-Rahman & Ar-Rahim)", "Membaca Dua Kalimat Syahadat"],
        },
        {
          name: "Bersuci (Thaharah) & Akhlak Terpuji",
          subtopics: ["Tata cara berwudhu dengan benar", "Menjaga kebersihan badan dan pakaian", "Berdoa sebelum dan sesudah makan/tidur", "Menyayangi orang tua dan guru"],
        },
        {
          name: "Kisah Keteladanan Nabi",
          subtopics: ["Kisah Nabi Adam AS", "Kisah Nabi Idris AS yang gemar belajar", "Kasih sayang Nabi Muhammad SAW"],
        },
      ],
    },
    {
      name: "Seni Budaya & Prakarya (SBdP)",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Seni Rupa: Garis, Bentuk & Warna",
          subtopics: ["Mengenal macam-macam garis (lurus, lengkung, zig-zag)", "Teknik mewarnai rapi dengan krayon/pensil warna", "Membuat kolase dari kertas origami atau daun kering", "Mencetak cap tangan dan bahan alam"],
        },
        {
          name: "Seni Musik & Lagu Anak",
          subtopics: ["Mengenal bunyi alam dan bunyi buatan", "Menyanyikan lagu wajib anak dengan tempo tepat", "Mengenal pola irama sederhana lewat tepuk tangan"],
        },
        {
          name: "Seni Tari & Ekspresi Gerak",
          subtopics: ["Meniru gerak hewan (kelinci, burung, katak)", "Gerak anggota tubuh mengikuti ketukan", "Ekspresi wajah senang, sedih, dan terkejut"],
        },
      ],
    },
    {
      name: "PJOK (Pendidikan Jasmani, Olahraga & Kesehatan)",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Gerak Dasar Lokomotor & Non-Lokomotor",
          subtopics: ["Berjalan lurus, berlari zig-zag, dan melompat", "Gerakan memutar, membungkuk, dan mengayun", "Menjaga keseimbangan berdiri satu kaki"],
        },
        {
          name: "Gerak Manipulatif & Kebersihan Tubuh",
          subtopics: ["Melempar dan menangkap bola besar/kecil", "Menendang bola ke sasaran", "Kebersihan gigi, kuku, dan pakaian olahraga"],
        },
      ],
    },
    {
      name: "Bahasa Daerah (Jawa / Sunda / Budaya Lokal)",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Kosakata Sehari-hari & Unggah-Ungguh",
          subtopics: ["Perkenalan diri dengan bahasa daerah yang santun", "Nama anggota tubuh dan keluarga (Ngoko/Krama dasar)", "Lagu daerah dan permainan tradisional anak"],
        },
      ],
    },
    {
      name: "Koding & Kecerdasan Artifisial (KKA SD)",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Berpikir Komputasional Tanpa Komputer (Unplugged)",
          subtopics: ["Menyusun urutan instruksi langkah demi langkah", "Mengenal konsep arah (Maju, Belok Kiri, Belok Kanan)", "Mencari kesalahan langkah sederhana (Debugging dasar)"],
        },
      ],
    },
    {
      name: "Cambridge Primary Stage 1",
      curriculum: "Cambridge International",
      topics: [
        {
          name: "Cambridge Primary Math & Science (Stage 1)",
          curriculum: "Cambridge International",
          subtopics: ["Numbers 0-20 & Number Bonds to 10", "2D & 3D Shapes Identification", "Living vs Non-Living Things", "Materials (Wood, Plastic, Metal, Glass)"],
        },
      ],
    },
  ],
  "Kelas 2 SD": [
    {
      name: "Matematika",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Waktu, Bangun Datar & Diagram Gambar (Merdeka)",
          curriculum: "Kurikulum Merdeka",
          subtopics: [
            "Membaca jam analog hingga setengah jam dan seperempat jam",
            "Mengenal sisi, sudut, dan titik sudut bangun datar",
            "Mengelompokkan dan membaca diagram turus & piktogram",
            "Pecahan sederhana setengah (1/2) dan seperempat (1/4) benda konkret",
          ],
        },
      ],
    },
    {
      name: "Bahasa Inggris",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Food, Drinks & Feelings",
          subtopics: ["Food & Drinks Vocabulary (Rice, Milk, Bread, Juice)", "Asking What Do You Like (Yes, I do / No, I don't)", "Expressing Feelings (Happy, Sad, Hungry, Thirsty)"],
        },
        {
          name: "My House & Rooms",
          subtopics: ["Parts of a House (Bedroom, Kitchen, Bathroom, Living Room)", "Prepositions of Place (In, On, Under)", "Furniture Vocabulary (Bed, Table, Chair, Sofa)"],
        },
        {
          name: "Animals, Verbs & Numbers 21-100",
          subtopics: ["Describing Animals (Big, Small, Tall, Fast)", "Can and Can't (A bird can fly)", "Counting Tens up to 100"],
        },
      ],
    },
    {
      name: "Pendidikan Agama Islam (PAI) & Budi Pekerti",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Huruf Hijaiyah Bersambung & Surah An-Nas",
          subtopics: ["Menulis huruf Hijaiyah bersambung (awal, tengah, akhir)", "Hafalan & pesan Surah An-Nas serta Al-Falaq", "Mengenal tanda baca Tanwin dan Sukun"],
        },
        {
          name: "Asmaul Husna & Akhlak Baik",
          subtopics: ["Asmaul Husna Al-Hafiz, Al-Wali, Al-Alim, Al-Khabir", "Sikap jujur, amanah, dan hormat kepada tetangga", "Adab meminta izin dan mengetuk pintu"],
        },
        {
          name: "Shalat Fardhu & Adzan",
          subtopics: ["Lafaz Adzan dan Iqamah", "Nama-nama 5 shalat wajib dan jumlah rakaatnya", "Bacaan dan gerakan shalat dasar", "Kisah keteladanan Nabi Nuh AS & Nabi Ibrahim AS"],
        },
      ],
    },
    {
      name: "Seni Budaya & Prakarya (SBdP)",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Eksplorasi Warna, Melipat & Membentuk",
          subtopics: ["Pencampuran warna primer menjadi sekunder", "Membuat kerajinan tanah liat/plastisin 3 dimensi", "Origami hewan dan benda sederhana"],
        },
        {
          name: "Irama, Alat Musik Ritmis & Tari Daerah",
          subtopics: ["Bermain alat musik ritmis (marakas, tamborin, kendang)", "Menyanyikan lagu daerah dengan ekspresi", "Gerak tari berpasangan sesuai irama"],
        },
      ],
    },
    {
      name: "PJOK (Pendidikan Jasmani, Olahraga & Kesehatan)",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Variasi Gerak Dasar & Senam Lantai Dasar",
          subtopics: ["Lari bolak-balik (shuttle run) & lompat tali dasar", "Gerak keseimbangan sikap pesawat terbang", "Gerak berirama kelompok dengan musik"],
        },
        {
          name: "Kebersihan Lingkungan & Keselamatan",
          subtopics: ["Menjaga kebersihan sekolah dan taman bermain", "Pengenalan keselamatan di kolam renang (pengenalan air)"],
        },
      ],
    },
    {
      name: "Bahasa Daerah (Jawa / Sunda / Budaya Lokal)",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Membaca Cerita Anak & Tembung Krama",
          subtopics: ["Dongeng fabel daerah dan pesan moralnya", "Mengenal angka & nama hewan dalam bahasa daerah", "Ungkapan sopan santun kepada orang yang lebih tua"],
        },
      ],
    },
    {
      name: "Koding & Kecerdasan Artifisial (KKA SD)",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Pola, Pengulangan & Logika Blok Awal",
          subtopics: ["Konsep Loop (mengulang perintah yang sama)", "Pengenalan ScratchJr: menggerakkan karakter", "Memilah benda berdasarkan aturan (Logika Klasifikasi)"],
        },
      ],
    },
    {
      name: "Cambridge Primary Stage 2",
      curriculum: "Cambridge International",
      topics: [
        {
          name: "Cambridge Primary Math & Science (Stage 2)",
          curriculum: "Cambridge International",
          subtopics: ["Place Value up to 100 & Money", "Halves and Quarters of Shapes", "Habitats & Food Chains Basics", "Changing Materials (Bending, Twisting, Heating)"],
        },
      ],
    },
  ],
  "Kelas 3 SD": [
    {
      name: "Matematika",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Hubungan Satuan Waktu, Panjang, Berat & Tabel Data",
          curriculum: "Kurikulum Merdeka",
          subtopics: [
            "Konversi satuan waktu (jam, menit, detik, hari, minggu)",
            "Konversi panjang (m ke cm) dan berat (kg ke gram)",
            "Menentukan durasi kegiatan sehari-hari",
            "Menyajikan data ke dalam tabel dan diagram batang sederhana",
          ],
        },
      ],
    },
    {
      name: "Bahasa Inggris",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Daily Routines & Telling Time",
          subtopics: ["Telling Time (O'clock, Half Past)", "Morning to Night Daily Routines (Wake up, Go to school)", "Simple Present Tense Habits (I eat breakfast at 6 o'clock)"],
        },
        {
          name: "Hobbies, Sports & Days of the Week",
          subtopics: ["Days of the Week & Months of the Year", "Hobbies (Swimming, Drawing, Cycling, Reading)", "Asking 'What is your hobby?' & 'Do you like...?'"],
        },
        {
          name: "Occupations & Public Places",
          subtopics: ["Jobs (Teacher, Doctor, Chef, Firefighter)", "Public Places (Hospital, School, Market, Library)", "Reading Short Descriptive Paragraphs"],
        },
      ],
    },
    {
      name: "Pendidikan Agama Islam (PAI) & Budi Pekerti",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Surah Al-Alaq (1-5), An-Nasr & Tajwid Dasar",
          subtopics: ["Membaca dan memahami pesan Surah Al-Alaq 1-5", "Hukum bacaan Qalqalah dan Mad Thabi'i dasar", "Memahami kandungan Surah An-Nasr"],
        },
        {
          name: "Sifat Wajib Allah, Malaikat & Akhlak Mulia",
          subtopics: ["Sifat Wajib Allah (Wujud, Qidam, Baqa, Wahdaniyah)", "Nama dan tugas 10 Malaikat Allah", "Berbakti kepada orang tua & menghormati guru"],
        },
        {
          name: "Shalat Sunnah Rawatib, Puasa & Kisah Nabi",
          subtopics: ["Ketentuan dan tata cara Shalat Rawatib", "Mengenal ibadah Puasa Ramadhan dan hikmahnya", "Kisah Nabi Yusuf AS dan Nabi Syu'aib AS"],
        },
      ],
    },
    {
      name: "Seni Budaya & Prakarya (SBdP)",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Unsur Dekoratif, Mozaik & Konstruksi 3D",
          subtopics: ["Membuat gambar dekoratif motif tumbuhan/geometris", "Karya seni mozaik dari biji-bijian/pecahan cangkang", "Membuat maket atau karya dari bahan daur ulang"],
        },
        {
          name: "Dinamika Lagu, Ansambel Sederhana & Tari Tradisi",
          subtopics: ["Mengenal tangga nada dasar dan dinamika keras-lembut", "Menyanyi bersama lagu wajib nasional", "Mengenal properti tari daerah Nusantara"],
        },
      ],
    },
    {
      name: "PJOK (Pendidikan Jasmani, Olahraga & Kesehatan)",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Kombinasi Gerak Dasar & Kebugaran Jasmani",
          subtopics: ["Kombinasi jalan, lari, dan lompat dalam permainan", "Latihan kekuatan otot lengan & kelentukan tubuh", "Aktivitas air dasar dan gaya meluncur"],
        },
        {
          name: "Pola Hidup Sehat & Istirahat",
          subtopics: ["Kebutuhan waktu istirahat dan tidur sehat", "Memilih jajanan sehat dan bergizi seimbang"],
        },
      ],
    },
    {
      name: "Bahasa Daerah (Jawa / Sunda / Budaya Lokal)",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Aksara Daerah Dasar & Cerita Rakyat",
          subtopics: ["Pengenalan aksara dasar (Jawa / Sunda / daerah)", "Membaca dan menceritakan kembali legenda daerah", "Dialog santun di sekolah dan rumah"],
        },
      ],
    },
    {
      name: "Koding & Kecerdasan Artifisial (KKA SD)",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Pemrograman Visual Dasar (Scratch / Blockly)",
          subtopics: ["Mengenal sprite, stage, dan event (When Flag Clicked)", "Membuat animasi cerita interaktif sederhana", "Pengenalan kondisi dasar (If-Then)"],
        },
      ],
    },
    {
      name: "Cambridge Primary Stage 3",
      curriculum: "Cambridge International",
      topics: [
        {
          name: "Cambridge Primary Math & Science (Stage 3)",
          curriculum: "Cambridge International",
          subtopics: ["3-Digit Addition & Subtraction Strategies", "Multiplication & Division Fact Families", "Human Skeleton, Muscles & Nutrition", "Friction, Magnets & Shadows"],
        },
      ],
    },
  ],
  "Kelas 4 SD": [
    {
      name: "Bahasa Inggris",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Present Continuous & Activities at Home/School",
          subtopics: ["Using Verb-ing (Reading, Writing, Cooking)", "What are you doing? (I am studying math)", "Rooms & Activities at School"],
        },
        {
          name: "Numbers 1-1000 & Telling Time Precisely",
          subtopics: ["Counting 100 to 1000", "Quarter Past & Quarter To", "Daily Schedule with Clock Times"],
        },
        {
          name: "Transportation & Giving Simple Directions",
          subtopics: ["Land, Sea & Air Vehicles", "How do you go to school? (By bus, on foot)", "Simple Directions (Turn Left, Turn Right, Go Straight)"],
        },
      ],
    },
    {
      name: "Pendidikan Agama Islam (PAI) & Budi Pekerti",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Surah Al-Hujurat:13, At-Tin & Hukum Tajwid",
          subtopics: ["Pesan keragaman dan toleransi dalam Surah Al-Hujurat:13", "Tajwid Idzhar, Idgham, Ikhfa, Iqlab (Nun Sukun/Tanwin)", "Kandungan Surah At-Tin"],
        },
        {
          name: "Iman Kepada Rasul & Mengenal Usia Baligh",
          subtopics: ["Sifat Wajib Rasul (Siddiq, Amanah, Tabligh, Fathanah)", "Tanda-tanda usia baligh menurut fikih & biologi", "Kewajiban ibadah setelah memasuki usia baligh"],
        },
        {
          name: "Shalat Jumat, Dhuha & Kisah Hijrah",
          subtopics: ["Ketentuan dan tata cara Shalat Jumat & Shalat Dhuha", "Kisah hijrah Nabi Muhammad SAW ke Madinah", "Membangun masyarakat yang harmonis di Madinah"],
        },
      ],
    },
    {
      name: "Seni Budaya & Prakarya (SBdP)",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Seni Rupa Perspektif, Montase & Kerajinan Tekstil",
          subtopics: ["Menggambar sketsa perspektif rumah/pemandangan", "Membuat karya montase, kolase, dan aplikasi", "Mengenal ragam batik dan tenun Nusantara"],
        },
        {
          name: "Seni Musik & Tari Kreasi Daerah",
          subtopics: ["Membaca notasi angka & balok sederhana (solmisasi)", "Bernyanyi dengan teknik pernapasan yang tepat", "Mengenal pola lantai tari kreasi daerah"],
        },
      ],
    },
    {
      name: "PJOK (Pendidikan Jasmani, Olahraga & Kesehatan)",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Permainan Bola Besar, Bola Kecil & Atletik Dasar",
          subtopics: ["Passing dan dribbling sepak bola / basket dasar", "Permainan kasti dan bulu tangkis dasar", "Lari jarak pendek, lompat jauh, dan lempar roket"],
        },
        {
          name: "Bela Diri Pencak Silat Dasar & P3K Ringan",
          subtopics: ["Kuda-kuda, pukulan, dan tangkisan dasar Pencak Silat", "Pertolongan pertama pada luka gores & memar"],
        },
      ],
    },
    {
      name: "Bahasa Daerah (Jawa / Sunda / Budaya Lokal)",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Aksara Daerah Lengkap, Geguritan & Tembang",
          subtopics: ["Menulis kata sederhana dengan Aksara Jawa/Sunda", "Membaca puisi daerah (Geguritan / Sajak)", "Tembang dolanan / pupuh tradisional dan nilai budayanya"],
        },
      ],
    },
    {
      name: "Koding & Kecerdasan Artifisial (KKA SD)",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Variabel, Percabangan & Pengenalan AI Sehari-hari",
          subtopics: ["Membuat game skor sederhana di Scratch dengan Variabel", "Mengenal cara kerja sensor & AI sederhana (Voice/Image Recognition)", "Etika keamanan data pribadi saat bermain game online"],
        },
      ],
    },
    {
      name: "Cambridge Primary Stage 4",
      curriculum: "Cambridge International",
      topics: [
        {
          name: "Cambridge Primary Math & Science (Stage 4)",
          curriculum: "Cambridge International",
          subtopics: ["Factors, Multiples & Negative Numbers Basics", "Perimeter & Area of Rectilinear Shapes", "States of Matter & Particle Model", "Simple Electrical Circuits & Sound"],
        },
      ],
    },
    {
      name: "Olimpiade Sains & Matematika SD (OSN SD)",
      curriculum: "Olimpiade & Kompetisi",
      topics: [
        {
          name: "Eksplorasi OSN Matematika SD Tingkat Awal",
          curriculum: "Olimpiade & Kompetisi",
          subtopics: ["Pola bilangan berderet & penjumlahan Gauss", "Kriptaritmetik & teka-teki logika angka", "Menghitung banyak bangun datar tersembunyi", "Strategi problem solving soal cerita tingkat tinggi"],
        },
      ],
    },
  ],
  "Kelas 5 SD": [
    {
      name: "Bahasa Inggris",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Comparative & Superlative Adjectives",
          subtopics: ["Describing People & Objects (Tall, Fast, Expensive)", "Comparative (-er / more ... than)", "Superlative (the -est / the most ...)"],
        },
        {
          name: "Parts of Body, Health & Simple Illnesses",
          subtopics: ["Health Problems (Headache, Toothache, Fever)", "Giving Advice with 'Should' & 'Shouldn't'", "Roleplay at the Doctor's Clinic"],
        },
        {
          name: "Prices, Quantities & Shopping Dialogues",
          subtopics: ["How Much Is It? (Thousands in English)", "Countable & Uncountable Nouns (A bottle of, A slice of)", "Simple Past Introduction (Yesterday, Last Week)"],
        },
      ],
    },
    {
      name: "Pendidikan Agama Islam (PAI) & Budi Pekerti",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Surah Al-Ma'un, Ali Imran:64 & Tajwid Mim Sukun",
          subtopics: ["Kandungan Surah Al-Ma'un tentang kepedulian sosial", "Hukum bacaan Mim Sukun (Ikhfa Syafawi, Idgham Mimi, Idzhar Syafawi)", "Pesan persatuan dan toleransi Surah Ali Imran:64"],
        },
        {
          name: "Hari Akhir, Zakat, Infak & Sedekah",
          subtopics: ["Beriman kepada Hari Akhir dan tanda-tandanya", "Ketentuan Zakat Fitrah, Infak, Sedekah & Hadiah", "Manfaat berbagi bagi kehidupan sosial"],
        },
        {
          name: "Ibadah Haji, Kurban & Khulafaur Rasyidin",
          subtopics: ["Sejarah dan hikmah Ibadah Kurban serta Haji", "Kisah keteladanan Abu Bakar As-Siddiq & Umar bin Khattab RA", "Peristiwa Fathu Makkah dan sikap pemaaf Rasulullah"],
        },
      ],
    },
    {
      name: "Seni Budaya & Prakarya (SBdP)",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Seni Rupa Nusantara, Gambar Cerita & Topeng",
          subtopics: ["Membuat gambar ilustrasi/komik cerita bertema lingkungan", "Mengenal prinsip keseimbangan dan ritme dalam seni rupa", "Membuat kerajinan anyaman atau topeng tradisional"],
        },
        {
          name: "Musik Ansambel, Tangga Nada & Tari Kelompok",
          subtopics: ["Tangga nada diatonis mayor dan minor", "Bermain alat musik melodis (pianika/rekorder) lagu nasional", "Pola lantai lurus, lengkung, dan diagonal pada tari daerah"],
        },
      ],
    },
    {
      name: "PJOK (Pendidikan Jasmani, Olahraga & Kesehatan)",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Teknik Permainan Bola, Atletik & Senam Ketangkasan",
          subtopics: ["Servis & passing bawah bola voli mini", "Lompat kangkang/guling depan senam lantai", "Latihan daya tahan jantung (jogging & sirkuit training)"],
        },
        {
          name: "Pencegahan Penyakit & Bahaya Zat Adiktif",
          subtopics: ["Mengenal penyakit menular & tidak menular", "Bahaya rokok dan zat adiktif bagi pelajar"],
        },
      ],
    },
    {
      name: "Bahasa Daerah (Jawa / Sunda / Budaya Lokal)",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Pidato Bahasa Daerah, Aksara & Paribasan",
          subtopics: ["Menyusun teks pidato (sesorah / biantara) acara sekolah", "Memahami peribahasa/paribasan daerah", "Membaca dan menulis kalimat beraksara daerah"],
        },
      ],
    },
    {
      name: "Koding & Kecerdasan Artifisial (KKA SD)",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Proyek Game Interaktif & Cara Kerja Machine Learning",
          subtopics: ["Membuat kuis atau mini-game multi-level di Scratch", "Memahami konsep Data Latih (Training Data) pada AI pengenalan gambar", "Bias data dan penggunaan AI secara bertanggung jawab"],
        },
      ],
    },
    {
      name: "Cambridge Primary Stage 5",
      curriculum: "Cambridge International",
      topics: [
        {
          name: "Cambridge Primary Math & Science (Stage 5)",
          curriculum: "Cambridge International",
          subtopics: ["Fractions, Decimals, Percentages Equivalence", "Angles in Triangles & Coordinates", "Plant Reproduction & Seed Dispersal", "Evaporation, Condensation & Water Cycle"],
        },
      ],
    },
    {
      name: "Olimpiade Sains & Matematika SD (OSN SD)",
      curriculum: "Olimpiade & Kompetisi",
      topics: [
        {
          name: "Matematika & IPA Olimpiade Tingkat Kabupaten/Kota",
          curriculum: "Olimpiade & Kompetisi",
          subtopics: ["Teori bilangan: keterbagian & sisa pembagian", "Geometri: luas daerah arsiran gabungan & keliling kreatif", "Kombinatorika dasar: aturan pengisian tempat", "Eksperimen fisika & biologi terapan OSN IPA SD"],
        },
      ],
    },
  ],
  "Kelas 6 SD": [
    {
      name: "Matematika",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Rasio, Peluang & Kubus/Balok (Kurikulum Merdeka)",
          curriculum: "Kurikulum Merdeka",
          subtopics: [
            "Konsep rasio dan perbandingan senilai dalam resep/skala",
            "Menentukan peluang kejadian (pasti, mungkin, tidak mungkin)",
            "Susunan kubus satuan dan visualisasi tampak depan/atas/samping",
            "Bedah Soal AKM & Tryout Ujian Sekolah SD",
          ],
        },
      ],
    },
    {
      name: "Bahasa Inggris",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Simple Past Tense & Recount Experience",
          subtopics: ["Regular & Irregular Verbs (Went, Ate, Studied)", "Telling Past Holiday Stories (Last Month, Two Days Ago)", "Negative & Question Forms (Did / Didn't)"],
        },
        {
          name: "Simple Future Tense (Will & Going To)",
          subtopics: ["Talking About Future Plans & Dreams", "Making Predictions About Tomorrow", "Writing Short Future Goals Paragraph"],
        },
        {
          name: "Reading Comprehension & Exam Preparation",
          subtopics: ["Understanding Narrative & Descriptive Texts", "Vocabulary Review & Functional Texts (Notices, Cards)", "Listening & Speaking Practice for Junior High Prep"],
        },
      ],
    },
    {
      name: "Pendidikan Agama Islam (PAI) & Budi Pekerti",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Surah Ad-Duha, Al-A'la & Qadha dan Qadar",
          subtopics: ["Pesan optimisme dalam Surah Ad-Duha", "Memahami kandungan Surah Al-A'la", "Beriman kepada Qadha dan Qadar serta sikap tawakal"],
        },
        {
          name: "Hukum Halal-Haram, Puasa Sunnah & Tabayyun",
          subtopics: ["Memahami dasar makanan/minuman halal dan haram", "Puasa Sunnah Senin-Kamis, Arafah, dan Asyura", "Sikap tabayyun dalam menerima informasi"],
        },
        {
          name: "Khulafaur Rasyidin: Utsman bin Affan & Ali bin Abi Thalib",
          subtopics: ["Kedermawanan & kodifikasi Mushaf masa Utsman bin Affan RA", "Kecerdasan dan keberanian Ali bin Abi Thalib RA", "Menjaga lingkungan sesuai ajaran Islam"],
        },
      ],
    },
    {
      name: "Seni Budaya & Prakarya (SBdP)",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Reklame, Poster, Patung & Pameran Sekolah",
          subtopics: ["Membuat poster/reklame layanan masyarakat yang efektif", "Teknik membuat patung (butsir, cor, pahat, rakit)", "Merancang pameran karya seni kelas akhir"],
        },
        {
          name: "Interval Nada, Lagu Daerah & Tari Kreasi",
          subtopics: ["Memahami interval nada (prim, sekond, terts, kuart, kuint)", "Menampilkan lagu & tari kreasi berpasangan/berkelompok", "Evaluasi dan apresiasi karya seni Nusantara"],
        },
      ],
    },
    {
      name: "PJOK (Pendidikan Jasmani, Olahraga & Kesehatan)",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Permainan Invasi, Net, Senam Irama & Renang",
          subtopics: ["Strategi kerja sama dalam basket/sepak bola mini", "Variasi ayunan lengan dan langkah senam irama", "Keselamatan dan kebersihan alat reproduksi remaja awal"],
        },
      ],
    },
    {
      name: "Bahasa Daerah (Jawa / Sunda / Budaya Lokal)",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Teks Informasi Budaya, Sandhangan Aksara & Seni Pertunjukan",
          subtopics: ["Membaca teks budaya dan wawancara tokoh masyarakat", "Menulis kalimat lengkap dengan aksara daerah + pasangan", "Mengenal seni pertunjukan tradisi (wayang, ludruk, angklung)"],
        },
      ],
    },
    {
      name: "Koding & Kecerdasan Artifisial (KKA SD)",
      curriculum: "Kurikulum Merdeka",
      topics: [
        {
          name: "Proyek Aplikasi Edukasi & Etika AI Generatif",
          subtopics: ["Merancang alur logika (Flowchart) aplikasi sederhana", "Prompting cerdas dan cek fakta saat memakai AI generatif", "Persiapan literasi digital menuju jenjang SMP"],
        },
      ],
    },
    {
      name: "Cambridge Primary Checkpoint Prep (Stage 6)",
      curriculum: "Cambridge International",
      topics: [
        {
          name: "Cambridge Primary Checkpoint Math, Science & English",
          curriculum: "Cambridge International",
          subtopics: ["Algebraic Expressions & Ratios", "Volume of Cuboids & Nets of 3D Shapes", "Human Circulatory & Respiratory Systems", "Reversible vs Irreversible Changes & Circuits"],
        },
      ],
    },
    {
      name: "Olimpiade Sains & Persiapan SMP Favorit",
      curriculum: "Olimpiade & Kompetisi",
      topics: [
        {
          name: "Tryout Intensif OSN & Seleksi Masuk SMP Unggulan",
          curriculum: "Olimpiade & Kompetisi",
          subtopics: ["Aritmetika sosial lanjut & perbandingan bertingkat", "Sudut lingkaran, bangun ruang gabungan & simetri", "Logika deduksi, himpunan & diagram Venn", "Penalaran saintifik & analisis data percobaan IPA"],
        },
      ],
    },
  ],
};
