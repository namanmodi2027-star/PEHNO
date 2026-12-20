// Brand suggestions for the wardrobe "Brand" field.
// Popular in India + global high-street. Add more any time; spelling here is
// also used to tidy what people type (e.g. "h&m" -> "H&M").

export const POPULAR_BRANDS = [
  // Global high-street
  "H&M", "Zara", "Uniqlo", "Mango", "Gap", "Marks & Spencer", "Forever 21", "Bershka", "Pull&Bear",
  "Massimo Dutti", "Levi's", "Tommy Hilfiger", "Calvin Klein", "U.S. Polo Assn.", "Pepe Jeans",
  "Wrangler", "Lee", "Jack & Jones", "Only", "Vero Moda", "Superdry", "GAS", "Diesel",
  // Sportswear
  "Nike", "Adidas", "Puma", "Reebok", "Skechers", "ASICS", "New Balance", "HRX",
  // Indian menswear & casual
  "Allen Solly", "Van Heusen", "Peter England", "Louis Philippe", "Raymond", "Arrow", "Blackberrys",
  "Park Avenue", "Rare Rabbit", "Snitch", "Bewakoof", "The Souled Store", "Roadster", "Highlander",
  "Mufti", "Spykar", "Flying Machine", "Wrogn",
  // Indian womenswear & ethnic
  "Fabindia", "Biba", "W", "Aurelia", "Global Desi", "AND", "Libas", "Anouk", "Jaypore", "Okhai",
  "Manyavar", "Mohey", "Soch", "Kalki Fashion", "Taneira", "Nalli", "FabAlley", "Urbanic",
  // Indian designers
  "Sabyasachi", "Anita Dongre", "Manish Malhotra", "Masaba", "Ritu Kumar", "Tarun Tahiliani",
  // Indian retailers / private labels
  "Westside", "Max Fashion", "Pantaloons", "Lifestyle", "Shoppers Stop", "Reliance Trends",
  "Nykaa Fashion", "Myntra", "Ajio",
];

const CANONICAL = new Map(POPULAR_BRANDS.map((b) => [b.toLowerCase(), b]));

/** "h&m" -> "H&M"; unknown brands are kept as typed. */
export function tidyBrand(input: string) {
  const t = input.trim().replace(/\s+/g, " ");
  return CANONICAL.get(t.toLowerCase()) ?? t;
}
