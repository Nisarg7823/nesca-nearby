export type Category = {
  label: string;
  /** OpenStreetMap key=value tags. A place matching any of them belongs here. */
  tags: [key: string, value: string][];
  /** Each phrase matches when all of its words appear in the request, in any order. */
  phrases: string[];
};

/** Common words mapped to OpenStreetMap tags. Add a line here to teach the app a new category. */
export const CATEGORIES: Category[] = [
  { label: "Pharmacy", tags: [["amenity", "pharmacy"], ["shop", "chemist"]], phrases: ["pharmacy", "chemist", "medicine", "medical store", "medical shop", "drugstore", "drug store"] },
  { label: "Hospital", tags: [["amenity", "hospital"]], phrases: ["hospital", "emergency room"] },
  { label: "Doctor or clinic", tags: [["amenity", "clinic"], ["amenity", "doctors"]], phrases: ["doctor", "clinic", "gp", "physician"] },
  { label: "Dentist", tags: [["amenity", "dentist"]], phrases: ["dentist", "dental", "teeth"] },
  { label: "Vet", tags: [["amenity", "veterinary"]], phrases: ["vet", "veterinary", "veterinarian", "animal hospital", "pet clinic", "pet doctor"] },
  { label: "Optician", tags: [["shop", "optician"]], phrases: ["optician", "glasses", "spectacles", "eyewear"] },
  { label: "Café", tags: [["amenity", "cafe"]], phrases: ["cafe", "coffee", "espresso", "tea shop"] },
  { label: "Restaurant", tags: [["amenity", "restaurant"]], phrases: ["restaurant", "dinner", "lunch", "eat", "food"] },
  { label: "Fast food", tags: [["amenity", "fast_food"]], phrases: ["fast food", "takeaway", "takeout", "burger"] },
  { label: "Bar or pub", tags: [["amenity", "bar"], ["amenity", "pub"]], phrases: ["bar", "pub", "beer"] },
  { label: "Bakery", tags: [["shop", "bakery"]], phrases: ["bakery", "bread", "cake"] },
  { label: "Supermarket or grocery", tags: [["shop", "supermarket"], ["shop", "convenience"]], phrases: ["supermarket", "grocery", "convenience store", "kirana"] },
  { label: "Phone shop or repair", tags: [["shop", "mobile_phone"], ["craft", "electronics_repair"]], phrases: ["phone", "phone repair", "phone screen", "fix phone", "mobile repair", "mobile shop", "mobile store"] },
  { label: "Computer shop", tags: [["shop", "computer"]], phrases: ["computer", "laptop", "laptop repair", "computer repair"] },
  { label: "Electronics shop", tags: [["shop", "electronics"]], phrases: ["electronics"] },
  { label: "Hardware shop", tags: [["shop", "hardware"], ["shop", "doityourself"]], phrases: ["hardware", "tools", "diy"] },
  { label: "Plumber", tags: [["craft", "plumber"]], phrases: ["plumber", "plumbing", "leak"] },
  { label: "Electrician", tags: [["craft", "electrician"]], phrases: ["electrician", "wiring"] },
  { label: "Car repair", tags: [["shop", "car_repair"]], phrases: ["mechanic", "car repair", "fix car", "car service", "garage"] },
  { label: "Bicycle shop", tags: [["shop", "bicycle"]], phrases: ["bicycle", "bike shop", "bike repair", "cycle shop", "cycle repair"] },
  { label: "Fuel station", tags: [["amenity", "fuel"]], phrases: ["petrol", "fuel", "gas station", "diesel"] },
  { label: "EV charging", tags: [["amenity", "charging_station"]], phrases: ["ev charging", "ev charger", "charging station", "charge car"] },
  { label: "Parking", tags: [["amenity", "parking"]], phrases: ["parking", "park car", "car park"] },
  { label: "ATM", tags: [["amenity", "atm"]], phrases: ["atm", "cash machine", "withdraw cash", "cash"] },
  { label: "Bank", tags: [["amenity", "bank"]], phrases: ["bank"] },
  { label: "Post office", tags: [["amenity", "post_office"]], phrases: ["post office", "send parcel", "send package", "stamps"] },
  { label: "Police", tags: [["amenity", "police"]], phrases: ["police"] },
  { label: "Hairdresser or barber", tags: [["shop", "hairdresser"]], phrases: ["hairdresser", "barber", "haircut", "salon", "hair cut"] },
  { label: "Laundry", tags: [["shop", "laundry"], ["shop", "dry_cleaning"]], phrases: ["laundry", "laundromat", "dry cleaner", "dry cleaning", "wash clothes"] },
  { label: "Gym", tags: [["leisure", "fitness_centre"]], phrases: ["gym", "fitness"] },
  { label: "Hotel", tags: [["tourism", "hotel"], ["tourism", "guest_house"]], phrases: ["hotel", "guest house", "place stay", "room night"] },
  { label: "Park", tags: [["leisure", "park"]], phrases: ["park", "garden"] },
  { label: "Bookshop", tags: [["shop", "books"]], phrases: ["bookshop", "bookstore", "books", "book shop", "book store"] },
  { label: "Library", tags: [["amenity", "library"]], phrases: ["library"] },
  { label: "Clothes shop", tags: [["shop", "clothes"]], phrases: ["clothes", "clothing"] },
  { label: "Tailor", tags: [["shop", "tailor"], ["craft", "tailor"]], phrases: ["tailor", "alterations"] },
  { label: "Florist", tags: [["shop", "florist"]], phrases: ["florist", "flowers"] },
  { label: "Public toilet", tags: [["amenity", "toilets"]], phrases: ["toilet", "restroom", "bathroom", "washroom"] },
  { label: "Coworking space", tags: [["amenity", "coworking_space"], ["office", "coworking"]], phrases: ["coworking", "co working"] },
];

/** Words that carry no meaning for matching, so they are not reported as ignored. */
const FILLER = new Set(
  "a an the to for in on at of and or my me i we our some any somewhere someone something place places shop shops store stores find need want looking get can where is are who that which with good best".split(" "),
);

const singular = (word: string) => {
  if (word.length > 4 && word.endsWith("ies")) return `${word.slice(0, -3)}y`;
  if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1);
  return word;
};

export function words(text: string): string[] {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .split(/[^\p{L}\p{M}\p{N}]+/u)
    .filter(Boolean)
    .map(singular);
}

/** Finds the most specific matching category: more matched words win, then longer ones. */
export function matchCategory(text: string): { category: Category; ignored: string[] } | null {
  const asked = words(text);
  let best: { category: Category; phrase: string[]; score: number } | null = null;

  for (const category of CATEGORIES) {
    for (const phrase of category.phrases.map(words)) {
      if (!phrase.every((word) => asked.includes(word))) continue;
      const score = phrase.length * 100 + phrase.join("").length;
      if (!best || score > best.score) best = { category, phrase, score };
    }
  }
  if (!best) return null;

  const { category, phrase } = best;
  const known = new Set([...phrase, ...category.phrases.flatMap(words)]);
  return { category, ignored: asked.filter((word) => !known.has(word) && !FILLER.has(word)) };
}

export const SUGGESTIONS = ["Pharmacy", "Café", "Restaurant", "ATM", "Phone repair", "Supermarket"];
