import { EducationLevel } from "./types";

export const SPECIAL_CURRICULA_LEVELS: EducationLevel[] = [
  // ==========================================
  // PAUD / TK & PRA-SD
  // ==========================================
  {
    level: "PAUD / TK & Calistung (Pra-SD)",
    curriculum: "Kurikulum Merdeka",
    subjects: [
      {
        name: "Calistung & Literasi Dini",
        topics: [
          {
            name: "Pengenalan Huruf, Bunyi Vokal & Konsonan (Pra-Membaca)",
            subtopics: ["Mengenal huruf vokal A-I-U-E-O melalui gambar", "Merangkai suku kata terbuka (ba-bi-bu-be-bo)", "Membaca kata benda sehari-hari dua suku kata", "Menebalkan garis lurus, lengkung & bentuk huruf"],
          },
          {
            name: "Pra-Berhitung & Logika Anak",
            subtopics: ["Mengenal angka 1-20 dengan benda nyata", "Konsep lebih banyak, lebih sedikit & sama banyak", "Penjumlahan & pengurangan visual dengan jari/gambar", "Mengelompokkan warna, ukuran & bentuk geometri dasar"],
          },
        ],
      },
      {
        name: "Motorik, Karakter & Bahasa Inggris Anak",
        topics: [
          {
            name: "Motorik Halus, Adab & English Phonics Dasar",
            subtopics: ["Melatih memegang pensil, menggunting & melipat pola sederhana", "Mengenal huruf Phonics A-Z & lagu anak berbahasa Inggris", "Kosakata warna, hewan & sapaan sederhana dalam Bahasa Inggris", "Kebiasaan baik: antre, berbagi, merapikan mainan & berdoa"],
          },
        ],
      },
    ],
  },

  // ==========================================
  // CAMBRIDGE IGCSE (GRADE 9-10)
  // ==========================================
  {
    level: "Cambridge IGCSE (Grade 9-10)",
    curriculum: "Cambridge International",
    subjects: [
      {
        name: "IGCSE Mathematics (0580 / 0980)",
        topics: [
          {
            name: "Number, Algebra & Graphs",
            subtopics: ["Standard Form, Surds, Bounds & Percentages", "Factorising Quadratics, Simultaneous Equations & Inequalities", "Sequences (Linear, Quadratic, Exponential)", "Linear & Non-Linear Graphs, Gradients & Direct/Inverse Proportion"],
          },
          {
            name: "Geometry, Mensuration & Trigonometry",
            subtopics: ["Angle Properties & Circle Theorems (Alternate Segment, Cyclic Quads)", "Similarity, Congruence & Bearings", "Arc Length, Sector Area, Surface Area & Volume of Prisms/Pyramids/Spheres", "SOHCAHTOA, Sine Rule, Cosine Rule & 3D Trigonometry"],
          },
          {
            name: "Vectors, Transformations, Probability & Statistics",
            subtopics: ["Column Vectors & Vector Geometry Proofs", "Transformations (Reflection, Rotation, Enlargement, Translation)", "Venn Diagrams, Tree Diagrams & Conditional Probability", "Histograms, Cumulative Frequency, Box Plots & Quartiles"],
          },
        ],
      },
      {
        name: "IGCSE Additional Mathematics (0606)",
        topics: [
          {
            name: "Functions, Quadratics, Polynomials & Logarithms",
            subtopics: ["Domain, Range, Composite & Inverse Functions", "Quadratic Inequalities & Discriminant Conditions", "Remainder & Factor Theorems for Cubics", "Indices, Surds & Logarithmic Equations"],
          },
          {
            name: "Calculus, Binomial & Vectors/Kinematics",
            subtopics: ["Binomial Expansion (Pascal & nCr)", "Circular Measure (Radians, Arc & Sector)", "Differentiation (Chain, Product, Quotient Rules, Tangents, Optimization)", "Integration (Indefinite, Definite, Area Under Curve & Kinematics)"],
          },
        ],
      },
      {
        name: "IGCSE Physics (0625)",
        topics: [
          {
            name: "Motion, Forces, Energy & Thermal Physics",
            subtopics: ["Speed-Time & Distance-Time Graphs, Free Fall Acceleration", "Newton's Laws, Momentum, Impulse & Turning Effect (Moments)", "Work, Power, Efficiency & Renewable/Non-Renewable Energy", "Kinetic Particle Model, Specific Heat Capacity & Latent Heat"],
          },
          {
            name: "Waves, Electricity, Magnetism & Nuclear Physics",
            subtopics: ["Reflection, Refraction (Snell's Law), Total Internal Reflection & Lenses", "Electromagnetic Spectrum & Sound Waves", "Circuit Diagrams, Ohm's Law, Potential Dividers & Electrical Safety", "Electromagnetic Induction, Transformers, Alpha/Beta/Gamma Decay & Half-life"],
          },
        ],
      },
      {
        name: "IGCSE Chemistry (0620)",
        topics: [
          {
            name: "Atomic Structure, Bonding & Stoichiometry",
            subtopics: ["Isotopes, Electronic Configuration & Periodic Table Trends", "Ionic, Covalent & Metallic Bonding (Giant Structures)", "Relative Atomic/Formula Mass, Moles, Empirical Formula & Titration Calculations"],
          },
          {
            name: "Electrochemistry, Energetics, Rates & Organic Chemistry",
            subtopics: ["Electrolysis of Molten & Aqueous Solutions", "Exothermic/Endothermic Profile & Bond Energy Calculations", "Rates of Reaction, Reversible Reactions & Haber/Contact Processes", "Acids/Bases/Salts Preparation, Alkanes, Alkenes, Alcohols & Polymers"],
          },
        ],
      },
      {
        name: "IGCSE Biology (0610)",
        topics: [
          {
            name: "Cells, Transport, Enzymes & Human Physiology",
            subtopics: ["Cell Structure, Magnification, Diffusion, Osmosis & Active Transport", "Enzyme Action, Lock-and-Key & Factors Affecting Activity", "Photosynthesis, Plant Transport (Xylem/Phloem) & Human Digestion", "Heart, Circulatory System, Gas Exchange, Excretion & Nervous/Hormonal Control"],
          },
          {
            name: "Genetics, Ecology & Biotechnology",
            subtopics: ["Mitosis, Meiosis, Monohybrid Inheritance & Codominance", "Natural Selection, Food Webs, Carbon & Nitrogen Cycles", "Genetic Engineering, Fermenters & Human Impact on Ecosystems"],
          },
        ],
      },
      {
        name: "IGCSE English (0500 / 0510) & Computer Science (0478)",
        topics: [
          {
            name: "IGCSE First & Second Language English (0500 / 0510)",
            subtopics: ["Writer's Effect & Language Analysis (Paper 1)", "Summary Writing & Directed Writing (Letter, Report, Speech, Article)", "Narrative & Descriptive Composition Techniques", "ESL Listening, Reading Skimming/Scanning & Email/Review Writing"],
          },
          {
            name: "IGCSE Computer Science (0478)",
            subtopics: ["Binary, Hexadecimal, Two's Complement & Data Compression", "Fetch-Decode-Execute Cycle, Logic Gates & Truth Tables", "Pseudocode, Flowcharts, Arrays, Linear/Bubble Sort & File Handling", "SQL Databases, Network Topologies & Cyber Security Threats"],
          },
        ],
      },
      {
        name: "IGCSE Economics (0455), Business (0450) & Accounting (0452)",
        topics: [
          {
            name: "Microeconomics, Macroeconomics & Business Operations",
            subtopics: ["Demand/Supply Elasticity & Market Failure", "Fiscal, Monetary, Supply-Side Policies & Exchange Rates", "Marketing Mix (4Ps), Break-Even Analysis & Financial Statements", "Double-Entry Bookkeeping, Trial Balance, Depreciation & Control Accounts"],
          },
        ],
      },
    ],
  },

  // ==========================================
  // CAMBRIDGE AS & A-LEVEL (GRADE 11-12)
  // ==========================================
  {
    level: "Cambridge AS & A-Level (Grade 11-12)",
    curriculum: "Cambridge International",
    subjects: [
      {
        name: "A-Level Mathematics (9709) & Further Maths (9231)",
        topics: [
          {
            name: "Pure Mathematics 1, 2 & 3 (P1/P3)",
            subtopics: ["Quadratics, Functions, Coordinate Geometry & Circular Measure", "Series (Binomial, AP/GP), Differentiation & Integration", "Logarithmic/Exponential Functions, Trigonometry & Numerical Methods", "Integration by Parts/Substitution, Differential Equations, Vectors & Complex Numbers"],
          },
          {
            name: "Mechanics (M1) & Probability and Statistics (S1 / S2)",
            subtopics: ["Kinematics, Forces, Equilibrium, Newton's Laws, Momentum & Energy", "Representation of Data, Permutations & Combinations", "Binomial, Geometric, Normal & Poisson Distributions", "Hypothesis Testing, Central Limit Theorem & Confidence Intervals"],
          },
        ],
      },
      {
        name: "A-Level Physics (9702)",
        topics: [
          {
            name: "AS Physics: Mechanics, Waves & Electricity",
            subtopics: ["Physical Quantities, Uncertainties & Kinematics Graphs", "Dynamics, Work/Energy/Power, Deformation of Solids & Stress-Strain", "Superposition, Diffraction Gratings, Stationary Waves & Doppler Effect", "Current of Electricity, Kirchhoff's Laws, Potential Dividers & Particle Physics"],
          },
          {
            name: "A2 Physics: Fields, Quantum & Medical Physics",
            subtopics: ["Motion in a Circle, Gravitational Fields & Simple Harmonic Motion", "Ideal Gases, Thermodynamics & Electric Fields/Capacitance", "Magnetic Fields, Electromagnetic Induction & Alternating Currents", "Quantum Physics (Photoelectric Effect), Nuclear Physics, Medical Imaging & Astronomy"],
          },
        ],
      },
      {
        name: "A-Level Chemistry (9701)",
        topics: [
          {
            name: "Physical, Inorganic & Organic Chemistry (AS & A2)",
            subtopics: ["Ionisation Energies, Orbital Shapes, Born-Haber Cycles & Lattice Energy", "Chemical Equilibria (Kc, Kp), Acid-Base Equilibria (Ka, pH, Buffers) & Electrode Potentials", "Period 3 Trends, Group 2, Group 17 & Transition Elements (Ligands & Colors)", "Isomerism, Alkanes/Alkenes, Halogenoalkanes, Carbonyls, Carboxylic Acids, Arenes, Amines & Spectroscopy (IR, MS, NMR)"],
          },
        ],
      },
      {
        name: "A-Level Biology (9700)",
        topics: [
          {
            name: "AS & A2 Biology Core Topics",
            subtopics: ["Cell Ultrastructure, Biological Molecules, Enzymes & Membranes", "Mitotic Cell Cycle, Nucleic Acids, Protein Synthesis & Transport in Plants/Mammals", "Immunity, Infectious Diseases, Homeostasis & Nervous/Hormonal Coordination", "Cellular Respiration (Glycolysis, Krebs), Photosynthesis (Calvin Cycle), Inherited Change & Gene Technology"],
          },
        ],
      },
      {
        name: "A-Level Economics (9708), Computer Science (9618) & Psychology (9990)",
        topics: [
          {
            name: "A-Level Humanities, Computing & Social Sciences",
            subtopics: ["Economics 9708: Utility Theory, Market Structures, AD/AS, International Trade & Development", "Computer Science 9618: Recursion, ADTs (Trees/Graphs), Big-O, OOP, Assembly & AI Concepts", "Psychology 9990: Research Methods & Core Studies (Biological, Cognitive, Learning, Social)"],
          },
        ],
      },
    ],
  },

  // ==========================================
  // IB PROGRAMME (MYP & DIPLOMA / DP)
  // ==========================================
  {
    level: "IB Programme (MYP & Diploma / DP)",
    curriculum: "IB (International Baccalaureate)",
    subjects: [
      {
        name: "IB Mathematics: AA & AI (SL / HL)",
        topics: [
          {
            name: "Number, Algebra, Functions & Calculus (AA & AI)",
            subtopics: ["Sequences, Series, Binomial Theorem & Proof by Induction (HL)", "Logarithms, Exponentials, Quadratics & Modeling", "Trigonometric Functions, Identities & Vectors", "Differentiation, Integration, Kinematics & Differential Equations"],
          },
          {
            name: "Statistics, Probability & IB Math Internal Assessment (IA)",
            subtopics: ["Linear Regression, Spearman's Rank & Chi-Squared Tests", "Binomial, Normal Distributions & Hypothesis Testing", "Voronoi Diagrams & Graph Theory (AI)", "IB Math IA Exploration Topic Ideation, Modeling & Criterion Breakdown"],
          },
        ],
      },
      {
        name: "IB Sciences (Physics, Chemistry, Biology SL/HL)",
        topics: [
          {
            name: "IB Physics, Chemistry & Biology Core + IA Support",
            subtopics: ["IB Physics: Space/Time/Motion, Particulate Nature of Matter, Wave Behaviour, Fields & Nuclear/Quantum", "IB Chemistry: Models of Particulate Nature, Bonding, Energetics, Kinetics, Equilibrium & Reactivity", "IB Biology: Unity & Diversity, Form & Function, Interaction & Interdependence, Continuity & Change", "Scientific Investigation (IA): Research Question, Error Propagation & Evaluation"],
          },
        ],
      },
      {
        name: "IB Economics, Business, English & TOK/EE",
        topics: [
          {
            name: "IB Individuals & Societies, Language & DP Core",
            subtopics: ["IB Economics: Microeconomics Diagrams, Macroeconomics Policy Evaluation & Global Economy", "IB Business Management: BMT Tools (SWOT, STEEPLE, Fishbone, Ansoff, Ratios)", "IB English A/B: Paper 1 Unseen Textual Analysis, Paper 2 Comparative Essay & IO Prep", "Theory of Knowledge (TOK) Exhibition/Essay & Extended Essay (EE) Research Structure"],
          },
        ],
      },
    ],
  },

  // ==========================================
  // KURIKULUM MERDEKA (AKM, P5 & KKA)
  // ==========================================
  {
    level: "Kurikulum Merdeka (AKM, P5 & KKA)",
    curriculum: "Kurikulum Merdeka",
    subjects: [
      {
        name: "Asesmen Nasional (ANBK): AKM Literasi & Numerasi",
        topics: [
          {
            name: "AKM Numerasi (Bilangan, Geometri, Aljabar, Data)",
            subtopics: ["Konteks Personal, Sosial-Budaya & Saintifik pada soal cerita", "Representasi rasio, proporsi & pola bilangan dalam tabel/infografis", "Interpretasi data statistik & peluang dalam kehidupan sehari-hari", "Soal Pilihan Ganda Kompleks, Menjodohkan & Isian Singkat ANBK"],
          },
          {
            name: "AKM Literasi Membaca (Teks Informasi & Sastra)",
            subtopics: ["Menemukan informasi tersurat (Access & Retrieve)", "Menginterpretasi dan mengintegrasikan gagasan (Interpret & Integrate)", "Mengevaluasi isi, format, serta kredibilitas teks (Evaluate & Reflect)"],
          },
        ],
      },
      {
        name: "Projek Penguatan Profil Pelajar Pancasila (P5)",
        topics: [
          {
            name: "Pendampingan Proyek P5 Fase A-F",
            subtopics: ["Tema Gaya Hidup Berkelanjutan & Kearifan Lokal", "Tema Bhinneka Tunggal Ika & Bangunlah Jiwa Raganya", "Tema Suara Demokrasi, Rekayasa Teknologi & Kewirausahaan", "Menyusun Jurnal Proyek, Observasi Lapangan & Gelar Karya P5"],
          },
        ],
      },
      {
        name: "Koding & Kecerdasan Artifisial (KKA) Nasional",
        topics: [
          {
            name: "Kurikulum KKA Fase C, D, E & F",
            subtopics: ["Berpikir Komputasional & Algoritma Dasar hingga Lanjut", "Literasi Data & Etika Pemanfaatan AI Generatif", "Prompt Engineering & Evaluasi Halusinasi AI", "Proyek Inovasi AI Terapan untuk Pelajar"],
          },
        ],
      },
    ],
  },

  // ==========================================
  // KURIKULUM 2013 (K13) — TEMATIK & PEMINATAN
  // ==========================================
  {
    level: "Kurikulum 2013 (K13) — Tematik & Peminatan",
    curriculum: "Kurikulum 2013 (K13)",
    subjects: [
      {
        name: "Tematik Terpadu SD (K13 Revisi)",
        topics: [
          {
            name: "Tema 1-9 Terpadu Kelas 1-6 (PPKN, BI, IPA, IPS, SBdP)",
            subtopics: ["Integrasi Gagasan Pokok Bahasa Indonesia dengan Sikap Pancasila", "Tema Organ Gerak, Udara Bersih, Makanan Sehat & Ekosistem (Kelas 5 K13)", "Tema Selamatkan Makhluk Hidup, Persatuan dalam Perbedaan, Tokoh & Penemuan (Kelas 6 K13)", "Tema Globalisasi, Wirausaha, Menuju Masyarakat Sejahtera & Menjelajah Angkasa Luar"],
          },
        ],
      },
      {
        name: "Peminatan MIPA, IPS & Bahasa (SMA K13)",
        topics: [
          {
            name: "Materi Khas K13 Peminatan SMA (MIPA, IPS & IBB)",
            subtopics: ["Matematika Peminatan K13: Persamaan Trigonometri, Polinomial, Limit Ketakhinggaan & Distribusi Binomial", "Fisika/Kimia/Biologi K13: Hukum Kepler, Sifat Koligatif, Sel Volta, Metabolisme & Mutasi", "Ekonomi/Geografi/Sosiologi/Sejarah Peminatan K13 Lengkap", "Bahasa & Sastra Asing Peminatan K13"],
          },
        ],
      },
    ],
  },

  // ==========================================
  // MADRASAH, PESANTREN & DINIYAH (KEMENAG)
  // ==========================================
  {
    level: "Madrasah, Pesantren & Diniyah (Kemenag)",
    curriculum: "Madrasah / Pesantren (Kemenag)",
    subjects: [
      {
        name: "Al-Qur'an, Hadis & Ilmu Tajwid",
        topics: [
          {
            name: "Tahsin, Ilmu Tajwid Lengkap & Qira'at Dasar",
            subtopics: ["Makharijul Huruf & Shifatul Huruf (Hams, Jahr, Qalqalah, dll)", "Hukum Nun Sukun/Tanwin, Mim Sukun & Idgham Mutamatsilain/Mutajanisain/Mutaqaribain", "Ahkamul Mad (Mad Thabi'i dan 13 cabang Mad Far'i)", "Tanda Waqaf, Gharib Musykilat (Imalah, Isymam, Saktah, Tashil) & Metode Tahfidz"],
          },
          {
            name: "Ulumul Qur'an & Ulumul Hadis",
            subtopics: ["Sejarah turunnya Al-Qur'an, Asbabun Nuzul & Makkiyah-Madaniyah", "Unsur Hadis: Sanad, Matan, Rawi & Pembagian Hadis (Shahih, Hasan, Dha'if)", "Hadis Arbain Nawawi Pilihan & Implementasi dalam Kehidupan"],
          },
        ],
      },
      {
        name: "Akidah Akhlak & Tasawuf Dasar",
        topics: [
          {
            name: "Tauhid, Asmaul Husna, Akhlak Terpuji & Terela",
            subtopics: ["Tauhid Uluhiyah, Rububiyah & Asma wa Sifat", "Akidah Ahlussunnah wal Jama'ah: Sifat Wajib, Mustahil & Jaiz bagi Allah dan Rasul", "Akhlak Terpuji: Ikhlas, Tawakal, Qana'ah, Sabar, Syukur, Tawadhu", "Menjauhi Penyakit Hati: Hasad, Riya, Sum'ah, Ujub, Takabur & Gibah"],
          },
        ],
      },
      {
        name: "Fikih, Ushul Fikih & Mawaris",
        topics: [
          {
            name: "Fikih Ibadah, Muamalah, Munakahat & Jinayat",
            subtopics: ["Thaharah, Shalat Wajib/Sunnah, Zakat (Mal/Fitrah/Profesi), Puasa & Manasik Haji/Umrah", "Fikih Muamalah: Jual beli sah/terlarang, Khiyar, Mudharabah, Musyarakah & Riba", "Fikih Munakahat & Fikih Mawaris (Ashabul Furudh, Ashabah & Hijab)", "Kaidah Ushul Fikih: Al-Amr, An-Nahy, 'Am, Khas & Maqashid Syariah"],
          },
        ],
      },
      {
        name: "Sejarah Kebudayaan Islam (SKI)",
        topics: [
          {
            name: "Peradaban Islam Klasik hingga Islam Nusantara",
            subtopics: ["Periode Makkah, Madinah & Khulafaur Rasyidin", "Dinasti Umayyah (Damaskus & Andalusia) & Abbasiyah (Baitul Hikmah)", "Tiga Kerajaan Besar: Turki Usmani, Syafawiyah & Mughal", "Sejarah Wali Songo, Kerajaan Islam Nusantara & Ulama Besar Indonesia"],
          },
        ],
      },
      {
        name: "Bahasa Arab: Nahwu, Sharaf & Balaghah",
        topics: [
          {
            name: "Ilmu Nahwu (Jurumiyah / Nahwu Wadhih)",
            subtopics: ["Pembagian Kalam (Isim, Fi'il, Harf) & I'rab (Rafa', Nashab, Jar, Jazm)", "Mubtada-Khabar, Fa'il, Maf'ul Bih & Na'ibul Fa'il", "Kana wa Akhwatuha, Inna wa Akhwatuha & Tawabi' (Na'at, Athaf, Taukid, Badal)", "Idhafah, Isim Mausul, Isim Isyarah & Huruf Jar"],
          },
          {
            name: "Ilmu Sharaf (Tashrif Istilahi & Lughawi)",
            subtopics: ["Wazan Tsulatsi Mujarrad (6 Bab) & Tsulatsi Mazid", "Tashrif Fi'il Madhi, Mudhari', Amr, Nahy, Isim Fa'il & Isim Maf'ul", "Bina' Shahih dan Bina' Mu'tal (Mitsal, Ajwaf, Naqish, Lafif)"],
          },
          {
            name: "Muhadatsah, Qira'ah & Balaghah Dasar",
            subtopics: ["Percakapan Bahasa Arab sehari-hari & di lingkungan pesantren/madrasah", "Membaca kitab gundul/kuning dasar (Fathul Qorib / Ta'lim Muta'allim)", "Pengenalan Ilmu Ma'ani, Bayan (Tasybih, Majaz) & Badi'"],
          },
        ],
      },
    ],
  },

  // ==========================================
  // UTBK-SNBT & SELEKSI MANDIRI PTN
  // ==========================================
  {
    level: "UTBK-SNBT & Seleksi Mandiri PTN",
    curriculum: "UTBK-SNBT & Seleksi PTN",
    subjects: [
      {
        name: "TPS: Penalaran Umum (PU)",
        topics: [
          {
            name: "Penalaran Induktif, Deduktif & Kuantitatif",
            subtopics: ["Logika Proposisi: Implikasi, Biimplikasi, Ekuivalensi & Penarikan Kesimpulan (Modus Ponens, Tollens, Silogisme)", "Pernyataan Memperkuat & Memperlemah Argumen serta Kesesuaian Pernyataan", "Pola Bilangan, Pola Huruf & Interpretasi Data Grafik/Tabel Cepat"],
          },
        ],
      },
      {
        name: "TPS: Pengetahuan & Pemahaman Umum (PPU)",
        topics: [
          {
            name: "Semantik, Makna Kata, Ide Pokok & Bahasa Panda",
            subtopics: ["Makna konotatif, denotatif, asosiasi kata & antonim/sinonim kontekstual", "Imbuhan (afiksasi), kata berpolisemi & kesesuaian judul/tujuan teks", "Hubungan antarparagraf, kepaduan gagasan & soal sandi/bahasa buatan (Bahasa Panda)"],
          },
        ],
      },
      {
        name: "TPS: Pemahaman Bacaan & Menulis (PBM)",
        topics: [
          {
            name: "EYD V, Kalimat Efektif & Struktur Paragraf",
            subtopics: ["Penulisan huruf kapital, huruf miring, tanda baca koma/titik koma sesuai EYD V", "Penulisan kata baku, kata serapan, gabungan kata & partikel pun/per", "Identifikasi kalimat efektif, kalimat sumbang & perbaikan kalimat logis"],
          },
        ],
      },
      {
        name: "TPS: Pengetahuan Kuantitatif (PK)",
        topics: [
          {
            name: "Aritmetika, Aljabar, Geometri & Kecukupan Data (P vs Q)",
            subtopics: ["Sifat bilangan, keterbagian, persentase, perbandingan & fungsi f(x)", "Persamaan kuadrat, sistem persamaan, pertidaksamaan & himpunan", "Sudut garis sejajar, segitiga, lingkaran, bangun ruang & koordinat Kartesius", "Strategi soal Perbandingan Kuantitas (P vs Q) dan Kecukupan Pernyataan (1) & (2)"],
          },
        ],
      },
      {
        name: "Literasi Bahasa Indonesia & Bahasa Inggris",
        topics: [
          {
            name: "Bedah Wacana Panjang & Inferensi Teks SNBT",
            subtopics: ["Literasi BI: Menemukan fakta tersirat, simpulan bacaan ilmiah, sosial & sastra", "Literasi Eng: Main Idea, Author's Tone/Attitude, Specific Information & Inference", "Comparing Two Passages / Paired Texts & Thread Comments Analysis"],
          },
        ],
      },
      {
        name: "Penalaran Matematika (PM)",
        topics: [
          {
            name: "Pemodelan Matematika Kontekstual SNBT",
            subtopics: ["Aritmetika sosial: diskon bertingkat, bunga majemuk, cicilan & pajak", "Pemodelan SPLTV, program linear, fungsi kuadrat & kecepatan/debit", "Geometri terapan: jarak tempuh, luas lahan, volume tangki & trigonometri elevasi", "Kombinatorika, peluang kejadian, statistika & diagram data real-life"],
          },
        ],
      },
      {
        name: "Seleksi Mandiri PTN (SIMAK UI, UTUL UGM, SM ITB, KKI)",
        topics: [
          {
            name: "Kemampuan Dasar, IPA & IPS Seleksi Mandiri PTN",
            subtopics: ["Matematika IPA / Sains Lanjut (SIMAK & UTUL)", "Fisika, Kimia & Biologi tingkat tinggi untuk Kedokteran & Teknik", "Ekonomi, Geografi, Sosiologi & Sejarah untuk Soshum Mandiri", "TPA Verbal, Numerik & Figural/Spasial Mandiri & Kedinasan (STAN/STIS)"],
          },
        ],
      },
    ],
  },

  // ==========================================
  // OLIMPIADE SAINS (OSN / KSM / INTERNASIONAL)
  // ==========================================
  {
    level: "Olimpiade Sains (OSN / KSM / Internasional)",
    curriculum: "Olimpiade & Kompetisi",
    subjects: [
      {
        name: "OSN Matematika & Kompetisi (AMO / SASMO / IMO)",
        topics: [
          {
            name: "Teori Bilangan & Aljabar Olimpiade",
            subtopics: ["Keterbagian, GCD, Teorema Euler-Fermat, Wilson & Chinese Remainder Theorem (CRT)", "Lifting The Exponent (LTE) & Persamaan Diophantine Non-Linear", "Ketaksamaan AM-GM, Cauchy-Schwarz, Jensen & Polinomial Simetri"],
          },
          {
            name: "Geometri & Kombinatorika Olimpiade",
            subtopics: ["Power of a Point, Radical Axis, Menelaus, Ceva & Simson Line", "Inversion, Homothety & Projective Geometry Basics", "Prinsip Inklusi-Eksklusi, Bijection, Invariants, Coloring & Graph Theory"],
          },
        ],
      },
      {
        name: "OSN Fisika, Kimia & Biologi",
        topics: [
          {
            name: "OSN Fisika (Mekanika Analitik, Elektrodinamika & Termo)",
            subtopics: ["Kinematika koordinat polar, momen inersia, mekanika benda tegar & osilasi terkopel", "Hukum Gauss, Ampere, Faraday, Rangkaian AC/LC & Relativitas Khusus"],
          },
          {
            name: "OSN Kimia (Fisik, Anorganik, Organik & Analitik)",
            subtopics: ["Termodinamika kimia, kinetika orde lanjut & elektrokimia Nernst", "Stereokimia, mekanisme substitusi/eliminasi/adisi & spektroskopi organik"],
          },
          {
            name: "OSN Biologi (Molekuler, Fisiologi, Genetika & Etologi)",
            subtopics: ["Biokimia sel, regulasi ekspresi gen (Operon, Epigenetik) & bioteknologi", "Fisiologi tumbuhan & hewan komparatif, ekologi populasi & evolusi filogenetik"],
          },
        ],
      },
      {
        name: "OSN Informatika / Competitive Programming (OSN-K to IOI)",
        topics: [
          {
            name: "Matematika Diskrit, C++ STL & Algoritma Kompetitif",
            subtopics: ["Combinatorics, Modular Arithmetic & Bitmask Operations", "Binary Search on Answer, Two Pointers, Prefix Sum & Sliding Window", "Dynamic Programming (Knapsack, LIS, Bitmask DP, Tree DP)", "Graph Algorithms: BFS/DFS, Dijkstra, Bellman-Ford, Kruskal/DSU & Segment Tree"],
          },
        ],
      },
      {
        name: "OSN Astronomi, Ekonomi, Kebumian, Geografi & KSM",
        topics: [
          {
            name: "Olimpiade Bidang Terapan & Kompetisi Sains Madrasah (KSM)",
            subtopics: ["OSN Astronomi: Bola langit, Hukum Kepler, fotometri magnitudo bintang & kosmologi", "OSN Ekonomi: Kalkulus ekonomi mikro, elastisitas silang, IS-LM & akuntansi biaya", "OSN Kebumian & Geografi: Mineralogi, meteorologi sinoptik, oseanografi & pembangunan wilayah", "KSM Kemenag: Integrasi Sains/Matematika dengan ayat Al-Qur'an, Fikih & Konteks Islam"],
          },
        ],
      },
    ],
  },

  // ==========================================
  // TES BAHASA INTERNASIONAL & SOFT SKILLS
  // ==========================================
  {
    level: "Tes Bahasa Internasional & Soft Skills",
    curriculum: "Bahasa & Keterampilan",
    subjects: [
      {
        name: "TOEFL ITP / iBT & IELTS Preparation",
        topics: [
          {
            name: "TOEFL ITP (Listening, Structure & Reading)",
            subtopics: ["Listening Part A (Idioms & Negatives), Part B & Part C Academic Talks", "Structure & Written Expression: Subject-Verb Agreement, Clauses, Inversion & Parallelism", "Reading Comprehension: Main Idea, Inference, Pronoun Reference & Vocabulary in Context"],
          },
          {
            name: "IELTS Academic & General Training",
            subtopics: ["IELTS Listening: Form Completion, Map Labelling & Multiple Choice Distractors", "IELTS Reading: True/False/Not Given, Matching Headings & Summary Completion", "IELTS Writing Task 1 (Charts, Process, Map) & Task 2 (Opinion, Discussion, Problem-Solution Essay)", "IELTS Speaking Part 1, Part 2 Cue Card & Part 3 Abstract Discussion"],
          },
        ],
      },
      {
        name: "Bahasa Jepang (JLPT), Mandarin (HSK) & Korea (TOPIK)",
        topics: [
          {
            name: "JLPT N5-N3, HSK 1-4 & TOPIK I-II",
            subtopics: ["Jepang: Hiragana, Katakana, Kanji Dasar-Menengah, Partikel (Wa/Ga/Wo/Ni/De) & Pola Kalimat Te-form/Ta-form", "Mandarin: Pinyin, 4 Nada, Radikal Hanzi, Tata Bahasa Ba/Bei & Kosakata HSK 1-4", "Korea: Hangul, Batchim, Partikel Topik/Subjek, Konjugasi Sopan (-ayo/-eoyo) & TOPIK Reading"],
          },
        ],
      },
      {
        name: "Public Speaking, Debat & Kepemimpinan Pelajar",
        topics: [
          {
            name: "Komunikasi Efektif, Debat Parlemen & Karya Tulis Ilmiah (LKTI)",
            subtopics: ["Teknik vokal, kontak mata, storytelling & mengatasi demam panggung", "Format Debat Asian/British Parliamentary: Defining Motion, Rebuttal & POI", "Penulisan Esai Ilmiah, Proposal Penelitian Pelajar & Presentasi Pitch Deck"],
          },
        ],
      },
    ],
  },
];
