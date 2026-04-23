export const RSS_MAP = {
  "Dawn (Alot Hashachar)": "alotHaShachar",
  "Earliest Tallit and Tefillin (Misheyakir)": "misheyakir",
  "Sunrise (Hanetz Hachamah)": "sunrise",
  "Latest Shema": "sofZmanShma",
  "Latest Shacharit": "sofZmanTfilla",
  "Midday (Chatzot Hayom)": "chatzot",
  "Earliest Mincha (Mincha Gedolah)": "minchaGedola",
  'Mincha Ketanah ("Small Mincha")': "minchaKetana",
  'Plag Hamincha ("Half of Mincha")': "plagHaMincha",
  "Sunset (Shkiah)": "sunset",
  "Nightfall (Tzeit Hakochavim)": "tzeit7083deg",
};

export const ZMANIM_DISPLAY = [
  { k: "alotHaShachar", he: "עלות השחר", en: "Alot HaShachar" },
  { k: "misheyakir", he: "משיכיר", en: "Misheyakir" },
  { k: "sunrise", he: "הנץ החמה", en: "HaNetz HaChama" },
  { k: "sofZmanShma", he: 'ס"ז קריאת שמע', en: "Latest Shema" },
  { k: "sofZmanTfilla", he: 'ס"ז תפילה', en: "Latest Shacharit" },
  { k: "chatzot", he: "חצות היום", en: "Chatzot HaYom" },
  { k: "minchaGedola", he: "מנחה גדולה", en: "Mincha Gedolah" },
  { k: "minchaKetana", he: "מנחה קטנה", en: "Mincha Ketana" },
  { k: "plagHaMincha", he: "פלג המנחה", en: "Plag HaMincha" },
  { k: "sunset", he: "שקיעה", en: "Shkia" },
  { k: "tzeit7083deg", he: "צאת הכוכבים", en: "Tzeit HaKochavim" },
];

const HEB_NUM = {
  1:"א",2:"ב",3:"ג",4:"ד",5:"ה",6:"ו",7:"ז",8:"ח",9:"ט",10:"י",
  11:"יא",12:"יב",13:"יג",14:"יד",15:"טו",16:"טז",17:"יז",18:"יח",19:"יט",20:"כ",
  21:"כא",22:"כב",23:"כג",24:"כד",25:"כה",26:"כו",27:"כז",28:"כח",29:"כט",30:"ל"
};
export const hNum = n => HEB_NUM[n] ? `${HEB_NUM[n]}׳` : String(n);

export const SEFER_HE = {
  "Sefer HaMadda": "ספר המדע",
  "Sefer Ahavah": "ספר אהבה",
  "Sefer Zmanim": "ספר זמנים",
  "Sefer Nashim": "ספר נשים",
  "Sefer Kedushah": "ספר קדושה",
  "Sefer Haflaah": "ספר הפלאה",
  "Sefer Zeraim": "ספר זרעים",
  "Sefer Avodah": "ספר עבודה",
  "Sefer Korbanot": "ספר קרבנות",
  "Sefer Taharah": "ספר טהרה",
  "Sefer Nezikin": "ספר נזיקין",
  "Sefer Kinyan": "ספר קנין",
  "Sefer Mishpatim": "ספר משפטים",
  "Sefer Shoftim": "ספר שופטים",
};
