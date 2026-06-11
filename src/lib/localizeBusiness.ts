import type { Business } from '../types';
import { Locale } from './i18n';

export const categoryTranslations: Record<string, Record<string, string>> = {
  id: {
    'Food': 'Makanan',
    'Health': 'Kesehatan',
    'Services': 'Layanan',
    'Automotive': 'Otomotif',
    'Fashion': 'Fashion',
    'Lifestyle': 'Gaya Hidup',
    'Entertainment': 'Hiburan'
  },
  en: {
    'Food': 'Food',
    'Health': 'Health',
    'Services': 'Services',
    'Automotive': 'Automotive',
    'Fashion': 'Fashion',
    'Lifestyle': 'Lifestyle',
    'Entertainment': 'Entertainment'
  }
};

export const featureTranslations: Record<string, Record<string, string>> = {
  id: {
    'Free Wifi': 'Wifi Gratis',
    'Complimentary Drinks': 'Minuman Gratis',
    'Premium Products': 'Produk Premium',
    'Fully Accessible': 'Akses Ramah Kursi Roda',
    'Warranty Support': 'Dukungan Garansi',
    'Eco Friendly': 'Ramah Lingkungan',
    'Fresh Roast': 'Kopi Segar',
    'Outdoor Seating': 'Tempat Duduk Outdoor',
    'Fast Pick-up': 'Pengambilan Cepat',
    'Sensory Trial': 'Uji Coba Sensorik',
    'Luxury Space': 'Ruang Mewah',
    'Vegan Friendly': 'Ramah Vegan',
    'Warranty': 'Garansi Resmi',
    'Waiting Lounge': 'Ruang Tunggu',
    'Personal Styling': 'Styling Pribadi',
    'Spacious Rooms': 'Ruang Luas',
    'Self Checkout': 'Mandiri Mandiri',
    'Heart Rate Tech': 'Teknologi Detak Jantung',
    'Smoothie Bar': 'Bar Smoothie',
    '24/7 Security': 'Keamanan 24/7',
    'Gigabit Wifi': 'Wifi Gigabit',
    'Wheelchair Friendly': 'Akses Kursi Roda',
    'Charging Stations': 'Tempat Pengisian Daya'
  }
};

export const businessTranslations = {
  id: {
    // b_barber (Golden Barbershop)
    b_barber: {
      description: 'Pengalaman barbershop klasik yang dirancang untuk pria modern. Nikmati potongan rambut premium, cukur handuk panas, dan suasana yang santai.',
      address: 'Jalan Utama 123, Suite 4B, Pusat Kota',
      visitNotes: 'Silakan datang 5 menit lebih awal. Kami menyarankan untuk mencuci rambut Anda sebelum kunjungan.',
      services: {
        s_bb_1: {
          name: 'Potong Rambut Klasik',
          description: 'Potongan rambut pria tradisional yang disesuaikan dengan keinginan Anda, diakhiri dengan cukuran leher menggunakan pisau cukur lurus.',
          instructions: 'Harap sampaikan preferensi gaya rambut tertentu kepada kapster Anda.'
        },
        s_bb_2: {
          name: 'Cukur Handuk Panas',
          description: 'Rasakan cukuran handuk panas tradisional menggunakan pisau cukur lurus dengan krim cukur premium dan aftershave.',
          instructions: 'Rileks dan nikmati.'
        },
        s_bb_3: {
          name: 'Potong Rambut & Cukur Jenggot',
          description: 'Paket perawatan lengkap. Potongan rambut klasik dipadukan dengan pembentukan dan perapian jenggot yang presisi.',
          instructions: 'Beri tahu kami seberapa panjang jenggot yang ingin Anda pertahankan.'
        }
      }
    },
    // b1 (The Apple Store)
    b1: {
      description: 'Rasakan perpaduan inovasi dan dukungan. Lokasi gerai utama kami menawarkan panduan teknis ahli di Genius Bar, eksplorasi produk langsung bersama spesialis, dan pengaturan personal untuk semua perangkat Anda.',
      address: 'Apple Fifth Avenue, 767 5th Ave, New York, NY 10153',
      visitNotes: 'Kami menyarankan Anda tiba 5 menit sebelum slot waktu Anda.',
      services: {
        s1: {
          name: 'Dukungan Genius Bar',
          description: 'Dukungan teknis personal untuk masalah perangkat keras dan lunak yang diberikan oleh teknisi bersertifikasi Apple.',
          instructions: 'Silakan bawa perangkat Anda dan pastikan data Anda sudah dicadangkan (back up) sebelum janji temu.'
        },
        s2: {
          name: 'Pengaturan Produk',
          description: 'Konfigurasi perangkat baru termasuk migrasi akun, pengaturan email, dan instalasi aplikasi penting.',
          instructions: 'Siapkan Apple ID dan kata sandi Anda untuk pengaturan yang lancar.'
        },
        s3: {
          name: 'Belanja Personal',
          description: 'Sesi tatap muka dengan Spesialis untuk menemukan produk yang paling sesuai dengan gaya hidup atau bisnis Anda.',
          instructions: 'Lapor ke spesialis setibanya Anda di toko.'
        },
        s1_4: {
          name: 'Penggantian Layar',
          description: 'Penggantian modul layar lengkap menggunakan suku cadang asli.',
          instructions: 'Data perangkat akan terhapus selama perbaikan. Pencadangan data (backup) wajib dilakukan.'
        },
        s1_5: {
          name: 'Penggantian Baterai',
          description: 'Pasang baterai baru untuk memulihkan performa dan kapasitas maksimal.',
          instructions: 'Pastikan tingkat daya baterai di bawah 30% sebelum tiba jika memungkinkan.'
        }
      }
    },
    // b2 (Blue Bottle Coffee)
    b2: {
      description: 'Tempat perlindungan bagi pencinta kopi yang didedikasikan untuk seni seduhan yang sempurna. Kami mencari biji kopi terbaik dari seluruh dunia dan memanggangnya dalam jumlah kecil untuk menjaga profil rasa unik mereka.',
      address: 'Blue Bottle Coffee, 300 W 46th St, New York, NY 10036',
      visitNotes: 'Jam tersibuk kami biasanya antara pukul 08.00 hingga 10.00 pagi.',
      services: {
        s4: {
          name: 'Kopi Seduh Manual (Pourover)',
          description: 'Ekstraksi manual untuk kejelasan rasa yang optimal dan profil rasa yang hidup.',
          instructions: ''
        },
        s5: {
          name: 'Minuman Espresso',
          description: 'Tembakan espresso yang diekstrak secara presisi dipadukan dengan susu bertekstur busa mikro selembut sutra.',
          instructions: ''
        },
        s6: {
          name: 'Kue-kue (Pastry)',
          description: 'Kue-kue artisan yang dikirim segar setiap pagi dari dapur mitra lokal.',
          instructions: ''
        },
        s2_4: {
          name: 'Cold Brew',
          description: 'Diseduh perlahan selama lebih dari 12 jam untuk profil kopi yang sangat halus dan manis alami.',
          instructions: ''
        },
        s2_5: {
          name: 'Beli Biji Kopi',
          description: 'Beli sekantong biji kopi (12oz) racikan khas kami atau biji kopi single origin.',
          instructions: ''
        }
      }
    },
    // b3 (Aesop Skincare)
    b3: {
      description: 'Didirikan di Melbourne pada tahun 1987, Aesop menawarkan formula perawatan kulit, rambut, dan tubuh canggih yang dibuat dengan perhatian cermat terhadap detail.',
      address: 'Aesop, 1070 Madison Ave, New York, NY 10028',
      visitNotes: 'Konsultasi berlangsung paling santai selama sore hari di hari kerja.',
      services: {
        s7: {
          name: 'Konsultasi Kulit',
          description: 'Analisis mendalam mengenai masalah kulit Anda diikuti dengan pemilihan regimen perawatan yang terkurasi.',
          instructions: ''
        },
        s8: {
          name: 'Pijat Tangan',
          description: 'Perawatan restoratif menggunakan balsem dan minyak tangan aromatik khas kami.',
          instructions: ''
        },
        s3_3: {
          name: 'Pencocokan Wewangian Kustom',
          description: 'Temukan aroma khas Anda melalui eksplorasi terpandu dari rangkaian Eau de Parfum kami.',
          instructions: ''
        },
        s3_4: {
          name: 'Facial Kilat (Express)',
          description: 'Facial 30 menit yang merevitalisasi menggunakan produk yang disesuaikan secara khusus dengan jenis kulit Anda.',
          instructions: ''
        },
        s3_5: {
          name: 'Kurasi Kado',
          description: 'Bekerja sama dengan konsultan untuk membuat set kado kustom yang dikemas dengan indah.',
          instructions: ''
        }
      }
    },
    // b4 (Auto Fix Plus)
    b4: {
      description: 'Layanan perbaikan dan perawatan otomotif ahli yang dapat Anda percayai. Fasilitas kami dilengkapi dengan alat diagnostik mutakhir, dan mekanik bersertifikat ASE kami merawat setiap mobil seperti milik mereka sendiri.',
      address: 'Pojokan Ave & Jalan ke-3, Pusat Kota',
      visitNotes: 'Pastikan Anda membawa STNK dan asuransi kendaraan Anda.',
      services: {
        s9: {
          name: 'Ganti Oli Sintetis Penuh',
          description: 'Termasuk hingga 5 kuart oli sintetis premium dan filter baru.',
          instructions: ''
        },
        s4_2: {
          name: 'Ganti Kampas Rem (Depan)',
          description: 'Pasang kampas rem keramik premium dan bubut piringan rem.',
          instructions: ''
        },
        s4_3: {
          name: 'Diagnosis Check Engine',
          description: 'Pemindaian komputer komprehensif dan inspeksi mekanis untuk mengidentifikasi masalah.',
          instructions: ''
        },
        s4_4: {
          name: 'Rotasi & Balancing Ban',
          description: 'Rotasi keempat ban dan balancing untuk memastikan keausan merata dan berkendara yang mulus.',
          instructions: ''
        },
        s4_5: {
          name: 'Isi Ulang AC',
          description: 'Kuras refrigran lama, uji kebocoran, dan isi ulang sistem AC.',
          instructions: ''
        }
      }
    },
    // b5 (ZARA Flagship)
    b5: {
      description: 'Temukan tren fesyen terbaru untuk pria, wanita, dan anak-anak di gerai utama bertingkat kami yang baru saja direnovasi.',
      address: 'Mall 5th Avenue, Lantai Dasar',
      visitNotes: 'Antrean ruang pas (fitting room) bisa sangat panjang pada akhir pekan.',
      services: {
        s10: {
          name: 'Reservasi Ruang Pas',
          description: 'Lewati antrean fisik dan pesan ruang pas standar.',
          instructions: 'Tunggu notifikasi sebelum membawa barang belanjaan Anda ke pintu masuk ruang pas.'
        },
        s5_2: {
          name: 'Sesi Styling Pribadi',
          description: 'Sesi tatap muka dengan penata busana Zara untuk menyusun pakaian musiman Anda.',
          instructions: 'Tersedia di lounge styling lantai 3.'
        },
        s5_3: {
          name: 'Permak Pakaian',
          description: 'Pemotongan keliman ekspres dan penyesuaian kecil untuk memastikan pakaian pas dengan sempurna.',
          instructions: 'Pakaian harus dibeli di toko hari ini.'
        },
        s5_4: {
          name: 'Pengambilan Pesanan Online',
          description: 'Ambil pesanan zara.com Anda langsung dari menara otomatis kami.',
          instructions: 'Siapkan kode QR Anda di pemindai.'
        },
        s5_5: {
          name: 'Konsultasi Pembaruan Lemari Baju',
          description: 'Sesi komprehensif yang berfokus pada transisi gaya pakaian Anda.',
          instructions: 'Biaya dibebaskan dengan pembelian di atas $200.'
        }
      }
    },
    // b6 (Anytime Fitness Premium)
    b6: {
      description: 'Rasakan kebugaran sesuai keinginan Anda di fasilitas premium 24/7 kami. Kami memiliki peralatan kardio terbaik, area angkat beban yang luas, zona latihan fungsional, dan pelatih pribadi elit.',
      address: '100 Fitness Blvd, Core City',
      visitNotes: 'Jam operasional staf untuk tur dan pendaftaran adalah pukul 09.00 - 19.00.',
      services: {
        s11: {
          name: 'Sesi PT 1-lawan-1',
          description: 'Sesi pelatihan pribadi 60 menit yang intens dan disesuaikan.',
          instructions: 'Temui pelatih Anda di zona rumput sintetis.'
        },
        s6_2: {
          name: 'Penilaian Kebugaran',
          description: 'Pemindaian komposisi tubuh, tes mobilitas, dan penetapan tujuan.',
          instructions: 'Jangan makan berat 2 jam sebelumnya.'
        },
        s6_3: {
          name: 'Kelas HIIT Grup',
          description: 'Latihan interval intensitas tinggi yang dipandu oleh instruktur top.',
          instructions: 'Bawa botol air dan handuk sendiri.'
        },
        s6_4: {
          name: 'Pemulihan Yoga',
          description: 'Aliran vinyasa yang berfokus pada pemulihan aktif dan peregangan.',
          instructions: 'Matras disediakan. Kelas bertelanjang kaki.'
        },
        s6_5: {
          name: 'Konsultasi Nutrisi',
          description: 'Susun rencana makan berkelanjutan dengan ahli diet terdaftar kami.',
          instructions: 'Bawa catatan makanan Anda selama 3 hari terakhir.'
        }
      }
    },
    // b7 (Sony Style Center)
    b7: {
      description: 'Hanyutkan diri Anda dalam dunia hiburan Sony yang luar biasa. Showroom interaktif kami memungkinkan Anda merasakan kejernihan luar biasa dari Bravia OLED TV, kekuatan mentah PlayStation 5.',
      address: 'Taman Inovasi, Blok A',
      visitNotes: 'Slot demo akhir pekan cepat penuh. Kami sangat menyarankan pemesanan di awal.',
      services: {
        s7_1: {
          name: 'Demo Home Theater Bravia',
          description: 'Rasakan kualitas sinematik OLED yang dipadukan dengan soundbar Dolby Atmos.',
          instructions: 'Berlokasi di Ruang Demo 1.'
        },
        s7_2: {
          name: 'Uji Coba PlayStation 5',
          description: 'Bermain game langsung dengan rilis terbaru dan pengontrol DualSense.',
          instructions: 'Tunggu di Zona Gaming.'
        },
        s7_3: {
          name: 'Masterclass Kamera Alpha',
          description: 'Pelajari pengaturan dan teknik tingkat lanjut untuk kamera mirrorless Sony Anda.',
          instructions: 'Bawa kamera dan lensa Anda.'
        },
        s7_4: {
          name: 'Pengepasan & Audit Headphone',
          description: 'Uji XM5 dan headphone premium lainnya dengan perangkat Anda sendiri.',
          instructions: 'Pastikan bluetooth ponsel Anda aktif.'
        },
        s7_5: {
          name: 'Konsultasi Ekosistem Teknologi',
          description: 'Pelajari cara mengintegrasikan TV, sistem suara, dan konsol game Anda dengan sempurna.',
          instructions: 'Bicaralah dengan Ahli Integrasi Rumah kami.'
        }
      }
    }
  }
};

export function getLocalizedBusiness(biz: Business, locale: Locale): Business {
  if (locale !== 'id') return biz;

  const translationsId = (businessTranslations.id as Record<string, {
    description?: string;
    address?: string;
    visitNotes?: string;
    services?: Record<string, {
      name?: string;
      description?: string;
      instructions?: string;
    }>;
  }>)[biz.id];

  const localizedServices = (biz.services ?? []).map(svc => {
    const svcTrans = translationsId?.services?.[svc.id];
    return {
      ...svc,
      name: svcTrans?.name || svc.name,
      description: svcTrans?.description || svc.description,
      instructions: svcTrans?.instructions || svc.instructions
    };
  });

  const localizedFeatures = biz.features?.map(feat => {
    const labelTrans = featureTranslations.id[feat.label] || feat.label;
    return {
      ...feat,
      label: labelTrans
    };
  });

  return {
    ...biz,
    description: translationsId?.description || biz.description,
    address: translationsId?.address || biz.address,
    visitNotes: translationsId?.visitNotes || biz.visitNotes,
    // Keep category untranslated internally to avoid breaking filters,
    // but we will translate it dynamically in the presentation layer.
    services: localizedServices,
    features: localizedFeatures
  };
}
