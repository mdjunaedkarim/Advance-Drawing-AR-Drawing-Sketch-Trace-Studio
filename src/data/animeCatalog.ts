import type { AnimeSearchResult, AnimeSeries } from '../types/app';

export const ANIME_SERIES: AnimeSeries[] = [
  {
    id: 'naruto',
    title: 'Naruto / Naruto Shippuden',
    characters: [
      'Naruto Uzumaki', 'Sasuke Uchiha', 'Sakura Haruno', 'Kakashi Hatake',
      'Itachi Uchiha', 'Minato Namikaze', 'Hinata Hyuga', 'Madara Uchiha',
      'Obito Uchiha', 'Pain (Nagato)', 'Jiraiya', 'Gaara', 'Tsunade',
      'Shikamaru Nara', 'Neji Hyuga', 'Rock Lee', 'Might Guy', 'Kurama',
      'Hashirama Senju', 'Tobirama Senju', 'Orochimaru', 'Killer Bee', 'Konan'
    ],
    colorIdx: 0,
  },
  {
    id: 'boruto',
    title: 'Boruto',
    characters: [
      'Boruto Uzumaki', 'Sarada Uchiha', 'Mitsuki', 'Kawaki',
      'Himawari Uzumaki', 'Momoshiki Otsutsuki', 'Isshiki Otsutsuki', 'Konohamaru Sarutobi'
    ],
    colorIdx: 1,
  },
  {
    id: 'one_piece',
    title: 'One Piece',
    characters: [
      'Monkey D. Luffy', 'Roronoa Zoro', 'Nami', 'Sanji', 'Usopp', 'Tony Tony Chopper',
      'Nico Robin', 'Franky', 'Brook', 'Jinbe', 'Portgas D. Ace', 'Shanks',
      'Trafalgar Law', 'Boa Hancock', 'Sabo', 'Kaido', 'Edward Newgate (Whitebeard)',
      'Yamato', 'Donquixote Doflamingo', 'Charlotte Katakuri'
    ],
    colorIdx: 2,
  },
  {
    id: 'dragon_ball',
    title: 'Dragon Ball Z / Super',
    characters: [
      'Son Goku', 'Vegeta', 'Gohan', 'Piccolo', 'Future Trunks', 'Frieza', 'Cell',
      'Majin Buu', 'Beerus', 'Whis', 'Broly', 'Gogeta', 'Vegito', 'Krillin', 'Android 18', 'Jiren'
    ],
    colorIdx: 3,
  },
  {
    id: 'aot',
    title: 'Attack on Titan',
    characters: [
      'Eren Yeager', 'Mikasa Ackerman', 'Armin Arlert', 'Levi Ackerman', 'Erwin Smith',
      'Hange Zoe', 'Reiner Braun', 'Annie Leonhart', 'Zeke Yeager', 'Historia Reiss',
      'Jean Kirstein', 'Sasha Braus'
    ],
    colorIdx: 4,
  },
  {
    id: 'demon_slayer',
    title: 'Demon Slayer',
    characters: [
      'Tanjiro Kamado', 'Nezuko Kamado', 'Zenitsu Agatsuma', 'Inosuke Hashibira',
      'Giyu Tomioka', 'Kyojuro Rengoku', 'Shinobu Kocho', 'Tengen Uzui',
      'Muichiro Tokito', 'Mitsuri Kanroji', 'Sanemi Shinazugawa', 'Gyomei Himejima',
      'Muzan Kibutsuji', 'Akaza', 'Kokushibo'
    ],
    colorIdx: 5,
  },
  {
    id: 'jjk',
    title: 'Jujutsu Kaisen',
    characters: [
      'Yuji Itadori', 'Megumi Fushiguro', 'Nobara Kugisaki', 'Satoru Gojo',
      'Ryomen Sukuna', 'Yuta Okkotsu', 'Maki Zenin', 'Toge Inumaki',
      'Kento Nanami', 'Toji Fushiguro', 'Suguru Geto', 'Mahito'
    ],
    colorIdx: 6,
  },
  {
    id: 'bleach',
    title: 'Bleach',
    characters: [
      'Ichigo Kurosaki', 'Rukia Kuchiki', 'Orihime Inoue', 'Uryu Ishida',
      'Renji Abarai', 'Byakuya Kuchiki', 'Toshiro Hitsugaya', 'Kenpachi Zaraki',
      'Sosuke Aizen', 'Ulquiorra Cifer', 'Grimmjow Jaegerjaquez', 'Kisuke Urahara', 'Yoruichi Shihoin'
    ],
    colorIdx: 7,
  },
  {
    id: 'mha',
    title: 'My Hero Academia',
    characters: [
      'Izuku Midoriya (Deku)', 'Katsuki Bakugo', 'Shoto Todoroki', 'All Might',
      'Ochaco Uraraka', 'Tenya Iida', 'Shota Aizawa', 'Endeavor',
      'Hawks', 'Tomura Shigaraki', 'Dabi', 'Himiko Toga'
    ],
    colorIdx: 0,
  },
  {
    id: 'death_note',
    title: 'Death Note',
    characters: ['Light Yagami', 'L Lawliet', 'Ryuk', 'Misa Amane', 'Near', 'Mello', 'Rem'],
    colorIdx: 1,
  },
  {
    id: 'fma',
    title: 'Fullmetal Alchemist',
    characters: [
      'Edward Elric', 'Alphonse Elric', 'Roy Mustang', 'Riza Hawkeye',
      'Winry Rockbell', 'Scar', 'King Bradley', 'Greed', 'Envy'
    ],
    colorIdx: 2,
  },
  {
    id: 'hxh',
    title: 'Hunter x Hunter',
    characters: [
      'Gon Freecss', 'Killua Zoldyck', 'Kurapika', 'Leorio Paradinight',
      'Hisoka Morow', 'Chrollo Lucilfer', 'Meruem', 'Isaac Netero', 'Illumi Zoldyck', 'Neferpitou'
    ],
    colorIdx: 3,
  },
  {
    id: 'tokyo_ghoul',
    title: 'Tokyo Ghoul',
    characters: ['Ken Kaneki', 'Touka Kirishima', 'Juuzou Suzuya', 'Rize Kamishiro', 'Eto Yoshimura', 'Kishou Arima'],
    colorIdx: 4,
  },
  {
    id: 'one_punch',
    title: 'One Punch Man',
    characters: ['Saitama', 'Genos', 'Tatsumaki', 'Fubuki', 'Garou', 'King', 'Bang', 'Speed-o\'-Sound Sonic'],
    colorIdx: 5,
  },
  {
    id: 'chainsaw',
    title: 'Chainsaw Man',
    characters: ['Denji', 'Power', 'Makima', 'Aki Hayakawa', 'Pochita', 'Reze', 'Kishibe'],
    colorIdx: 6,
  },
  {
    id: 'spy_family',
    title: 'Spy x Family',
    characters: ['Loid Forger', 'Yor Forger', 'Anya Forger', 'Bond Forger', 'Yuri Briar', 'Damian Desmond'],
    colorIdx: 7,
  },
  {
    id: 'solo_leveling',
    title: 'Solo Leveling',
    characters: ['Sung Jinwoo', 'Cha Hae-In', 'Igris', 'Beru', 'Thomas Andre', 'Go Gunhee'],
    colorIdx: 0,
  },
  {
    id: 'pokemon',
    title: 'Pokemon',
    characters: ['Pikachu', 'Ash Ketchum', 'Charizard', 'Mewtwo', 'Lucario', 'Eevee', 'Greninja', 'Gengar'],
    colorIdx: 1,
  },
  {
    id: 'blue_lock',
    title: 'Blue Lock',
    characters: ['Yoichi Isagi', 'Meguru Bachira', 'Rin Itoshi', 'Seishiro Nagi', 'Shoei Baro', 'Sae Itoshi'],
    colorIdx: 2,
  },
  {
    id: 'black_clover',
    title: 'Black Clover',
    characters: ['Asta', 'Yuno', 'Noelle Silva', 'Yami Sukehiro', 'Julius Novachrono', 'Luck Voltia'],
    colorIdx: 3,
  },
];

const BN_ALIASES: Record<string, string> = {
  'নারুতো': 'naruto',
  'উযুমাকি': 'uzumaki',
  'সাসুকে': 'sasuke',
  'উচিহা': 'uchiha',
  'সাকুরা': 'sakura',
  'কাকাশি': 'kakashi',
  'ইতাচি': 'itachi',
  'মিনাতো': 'minato',
  'হিনাতা': 'hinata',
  'মাদারা': 'madara',
  'ওবিতো': 'obito',
  'পেইন': 'pain',
  'জিরাইয়া': 'jiraiya',
  'গারা': 'gaara',
  'সুনাদে': 'tsunade',
  'শিকামারু': 'shikamaru',
  'নেজি': 'neji',
  'রক লি': 'rock lee',
  'মাইট গাই': 'might guy',
  'কুরামা': 'kurama',
  'হাশিরামা': 'hashirama',
  'তোবিরামা': 'tobirama',
  'ওরোচিমারু': 'orochimaru',
  'কিলার বি': 'killer bee',
  'কোনান': 'konan',
  'বোরুতো': 'boruto',
  'সারাদা': 'sarada',
  'মিৎসুকি': 'mitsuki',
  'কাওয়াকি': 'kawaki',
  'ওয়ান পিস': 'one piece',
  'লুফি': 'luffy',
  'জোরো': 'zoro',
  'নামি': 'nami',
  'সানজি': 'sanji',
  'ড্রাগন বল': 'dragon ball',
  'গোকু': 'goku',
  'ভেজিটা': 'vegeta',
  'গোহান': 'gohan',
  'পিকোলো': 'piccolo',
  'অ্যাটাক অন টাইটান': 'attack on titan',
  'এরেন': 'eren',
  'মিকাসা': 'mikasa',
  'লেভি': 'levi',
  'ডেমন স্লেয়ার': 'demon slayer',
  'তানজিরো': 'tanjiro',
  'নেজুকো': 'nezuko',
  'জেনিৎসু': 'zenitsu',
  'গোজো': 'gojo',
  'সুকুনা': 'sukuna',
  'ইতাদোরি': 'itadori',
  'ইচিগো': 'ichigo',
  'ব্লিচ': 'bleach',
  'দেকু': 'deku',
  'বাকুগো': 'bakugo',
  'লাইট': 'light',
  'রিয়ুক': 'ryuk',
  'এডওয়ার্ড': 'edward',
  'গন': 'gon',
  'কিলুয়া': 'killua',
  'কানেকি': 'kaneki',
  'সাইতামা': 'saitama',
  'ডেনজি': 'denji',
  'মাকিমা': 'makima',
  'আনয়া': 'anya',
  'জিনউ': 'jinwoo',
  'পিকাচু': 'pikachu',
  'পোকেমন': 'pokemon',
  'আস্তা': 'asta',
  'ইসাগি': 'isagi',
};

export function normalizeAnimeQuery(raw: string): string {
  let out = raw.trim().toLowerCase();
  for (const [bn, en] of Object.entries(BN_ALIASES)) {
    if (out.includes(bn)) out = out.replaceAll(bn, en);
  }
  return out.trim();
}

export function searchAnimeCatalog(rawQuery: string): AnimeSearchResult[] {
  const q = normalizeAnimeQuery(rawQuery);
  if (!q) return ANIME_SERIES.map((series) => ({ series, matchedChar: null }));
  const res: AnimeSearchResult[] = [];
  for (const series of ANIME_SERIES) {
    const titleHit = series.title.toLowerCase().includes(q);
    const charMatches = series.characters.filter((c) => c.toLowerCase().includes(q));
    if (charMatches.length > 0) {
      for (const ch of charMatches) res.push({ series, matchedChar: ch });
    } else if (titleHit) {
      res.push({ series, matchedChar: null });
    }
  }
  return res;
}
