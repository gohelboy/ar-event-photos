import { useLayoutEffect } from "react";

// What each event needs next, in the words the host sees.
export const STATUS = {
  "needs-photos": "Add the photos next",
  "needs-video": "Choose the video next",
  preparing: "Getting the photos ready",
  ready: "Ready for guests",
  paused: "Paused. Guests can't open it.",
};

// Each kind has its own look on every page. The looks are in styles/looks.css,
// and the server keeps the same list of ids.
export const GROUPS = [
  {
    label: "Weddings",
    types: [
      {
        id: "wedding",
        label: "Wedding",
        example: "Priya & Arjun's wedding",
        note: "Thank you for celebrating with us!",
        words: /\b(wedding|weds|marriage|reception|shaadi|shadi|nikah|vivah|lagna|baraat)\b|शादी|विवाह|लग्न|निकाह/i,
      },
      {
        id: "engagement",
        label: "Engagement",
        example: "Neha & Kabir's engagement",
        note: "Thank you for blessing our new beginning!",
        words: /\b(engagement|engaged|sagai|roka|ring ceremony|proposal)\b|सगाई|रोका/i,
      },
      {
        id: "haldi",
        label: "Haldi & Mehndi",
        example: "Priya's haldi",
        note: "Thank you for adding colour to our day!",
        words: /\b(haldi|pithi|me?he?ndi|henna|mayun)\b|हल्दी|मेहंदी|पीठी/i,
      },
      {
        id: "sangeet",
        label: "Sangeet",
        example: "Priya & Arjun's sangeet",
        note: "Thank you for dancing with us!",
        words: /\b(sangeet|dance night|ladies sangeet)\b|संगीत/i,
      },
      {
        id: "anniversary",
        label: "Anniversary",
        example: "Maa & Papa, 25 years",
        note: "Thank you for sharing our day!",
        words: /\b(anniversary|jubilee|\d+ years)\b|सालगिरह/i,
      },
    ],
  },
  {
    label: "Family",
    types: [
      {
        id: "birthday",
        label: "Birthday",
        example: "Aarav turns 5",
        note: "Thank you for celebrating my birthday!",
        words: /\b(birthday|b-?day|turns \d+|\d+(st|nd|rd|th) birth)\b|जन्मदिन/i,
      },
      {
        id: "baby",
        label: "Baby",
        example: "Welcome, baby Kiara",
        note: "Thank you for your love and blessings!",
        words: /\b(baby|naming|godh? ?bharai|annaprashan|namkaran|mundan|christening|newborn)\b|नामकरण|गोद ?भराई/i,
      },
      {
        id: "graduation",
        label: "Graduation",
        example: "Class of 2027",
        note: "Thank you for cheering us on!",
        words: /\b(graduat\w*|convocation|class of \d+|farewell batch|degree)\b/i,
      },
      {
        id: "home",
        label: "New home",
        example: "Our new home",
        note: "Thank you for blessing our new home!",
        words: /\b(housewarming|new (home|house|flat)|gr(i|u)ha? ?pravesh|vastu)\b|गृह ?प्रवेश/i,
      },
      {
        id: "memorial",
        label: "In memory",
        example: "Remembering Dada ji",
        note: "Thank you for remembering with us.",
        words: /\b(memory|memorial|remembering|tribute|condolence|prayer meet\w*|shradh\w*)\b|श्रद्धांजलि/i,
      },
    ],
  },
  {
    label: "Indian festivals",
    types: [
      {
        id: "diwali",
        label: "Diwali",
        example: "Diwali with the Sharmas",
        note: "Happy Diwali! May your home be full of light.",
        words: /\b(diwali|deepavali|dhanteras|laxmi puja|lakshmi puja|bhai dooj)\b|दिवाली|दीपावली|दीवाली/i,
      },
      {
        id: "holi",
        label: "Holi",
        example: "Holi on the terrace",
        note: "Happy Holi! Thank you for the colours.",
        words: /\b(holi|dhuleti|rang ?panchami)\b|होली/i,
      },
      {
        id: "navratri",
        label: "Navratri",
        example: "Garba night 2027",
        note: "Happy Navratri! Thank you for playing garba with us.",
        words: /\b(navratri|navaratri|garba|dandiya|raas)\b|नवरात्रि|गरबा|डांडिया/i,
      },
      {
        id: "durgapuja",
        label: "Durga Puja",
        example: "Durga Puja at our para",
        note: "Shubho Pujo to you and your family!",
        words: /\b(durga|pujo|dussehra|dasara|vijayadashami|bijoya)\b|दुर्गा|दशहरा|দুর্গা/i,
      },
      {
        id: "ganesh",
        label: "Ganesh Utsav",
        example: "Our Ganesh Chaturthi",
        note: "Ganpati Bappa Morya! Thank you for coming for darshan.",
        words: /\b(ganesh|ganesha|ganpati|ganapati|vinayaka?|chaturthi)\b|गणेश|गणपति/i,
      },
      {
        id: "rakhi",
        label: "Raksha Bandhan",
        example: "Rakhi with Bhaiya",
        note: "Happy Raksha Bandhan!",
        words: /\b(rakhi|raksha ?bandhan)\b|राखी|रक्षा ?बंधन/i,
      },
      {
        id: "janmashtami",
        label: "Janmashtami",
        example: "Janmashtami at the temple",
        note: "Happy Janmashtami! Jai Shri Krishna.",
        words: /\b(janmashtami|gokulashtami|dahi ?handi|krishna)\b|जन्माष्टमी|दही ?हांडी/i,
      },
      {
        id: "sankranti",
        label: "Kite festival",
        example: "Uttarayan on the roof",
        note: "Happy Uttarayan! Thank you for flying kites with us.",
        words: /\b(sankranti?|uttarayan|kites?)\b|संक्रांति|उत्तरायण/i,
      },
      {
        id: "pongal",
        label: "Pongal",
        example: "Pongal at Paati's house",
        note: "Happy Pongal! May this year overflow with joy.",
        words: /\bpongal\b|பொங்கல்/i,
      },
      {
        id: "onam",
        label: "Onam",
        example: "Onam sadya at home",
        note: "Happy Onam to you and your family!",
        words: /\b(onam|sadya|vishu)\b|ഓണം/i,
      },
      {
        id: "independence",
        label: "Independence Day",
        example: "15 August at school",
        note: "Happy Independence Day! Jai Hind.",
        words: /\b(independence|republic day|15(th)? aug(ust)?|26(th)? jan(uary)?)\b|स्वतंत्रता|गणतंत्र/i,
      },
      {
        id: "festival",
        label: "Any festival",
        example: "Baisakhi with the Singhs",
        note: "Wishing you and your family a happy festival!",
        words: /\b(festival|puja|pooja|utsav|mela|lohri|baisakhi|vaisakhi|ugadi|gudi padwa|karwa ?chauth|teej|chhath|bihu|gurpurab|jayanti|shivratri|navami)\b|पूजा|उत्सव|लोहड़ी|बैसाखी|छठ/i,
      },
    ],
  },
  {
    label: "World",
    types: [
      {
        id: "eid",
        label: "Eid",
        example: "Eid at Nani's house",
        note: "Eid Mubarak to you and your family!",
        words: /\b(eid|ramadan|ramzan|iftar)\b|ईद/i,
      },
      {
        id: "christmas",
        label: "Christmas",
        example: "Christmas at the Fernandes'",
        note: "Merry Christmas, and thank you for coming!",
        words: /\b(christmas|xmas|santa|carols?)\b|क्रिसमस/i,
      },
      {
        id: "lunar",
        label: "Lunar New Year",
        example: "Lunar New Year dinner",
        note: "Wishing you luck and joy this year!",
        words: /\b(lunar|chinese new year|tet|seollal|year of the \w+)\b|春节|新年/i,
      },
      {
        id: "newyear",
        label: "New Year",
        example: "New Year at Rohan's",
        note: "Happy New Year! Thank you for starting it with us.",
        words: /\b(new year'?s?|nye)\b|नया साल|नव ?वर्ष/i,
      },
      {
        id: "valentine",
        label: "Valentine's",
        example: "Valentine's Day for two",
        note: "Thank you for sharing the love!",
        words: /\b(valentine'?s?)\b/i,
      },
      {
        id: "easter",
        label: "Easter",
        example: "Easter egg hunt",
        note: "Happy Easter to you and your family!",
        words: /\beaster\b/i,
      },
      {
        id: "halloween",
        label: "Halloween",
        example: "Halloween on our street",
        note: "Thank you for the tricks and the treats!",
        words: /\b(halloween|trick or treat)\b/i,
      },
    ],
  },
  {
    label: "More",
    types: [
      {
        id: "party",
        label: "Party",
        example: "Rohan's farewell party",
        note: "Thank you for a great night!",
        words: /\b(party|farewell|reunion|freshers|prom|get.?together)\b|पार्टी/i,
      },
      {
        id: "trip",
        label: "Trip",
        example: "Goa with the gang",
        note: "Until the next trip!",
        words: /\b(trip|tour|travel|holiday|vacation|honeymoon|trek|road ?trip)\b/i,
      },
      {
        id: "sports",
        label: "Sports",
        example: "Sunday League final",
        note: "Thank you for playing and cheering!",
        words: /\b(sports?|cricket|football|tournament|league|match|marathon|championship|cup|final)\b/i,
      },
      {
        id: "business",
        label: "Business",
        example: "Northwind product launch",
        note: "Thank you for joining us today.",
        words: /\b(conference|launch|summit|expo|seminar|workshop|corporate|company|office|business|opening|awards?|meetup|ltd|inc)\b/i,
      },
      {
        id: "other",
        label: "Something else",
        example: "Our big day",
        note: "Thank you for coming!",
      },
    ],
  },
];

const TYPES = GROUPS.flatMap((group) => group.types);

export const typeOf = (id) => TYPES.find((type) => type.id === id) || TYPES.at(-1);

// Broad words such as "wedding" or "party" only count when nothing closer fits:
// "Wedding anniversary" is an anniversary.
const GENERAL = ["wedding", "festival", "party", "sports", "business"];
export function guessType(name) {
  const fits = TYPES.filter((type) => type.words?.test(name));
  return (fits.find((type) => !GENERAL.includes(type.id)) || fits[0] || TYPES.at(-1)).id;
}

// Dresses the whole page for this kind of event, down to the browser's own bar.
export function useLook(type) {
  useLayoutEffect(() => {
    if (!type) return undefined;
    const root = document.documentElement;
    const bar = document.querySelector('meta[name="theme-color"]');
    const usual = bar.content;
    root.dataset.look = type;
    bar.content = getComputedStyle(root).getPropertyValue("--color-enamel");
    return () => {
      delete root.dataset.look;
      bar.content = usual;
    };
  }, [type]);
}
