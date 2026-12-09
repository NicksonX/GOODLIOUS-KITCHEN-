/**
 * Menu, catering and services catalogue.
 *
 * Prices are DEMO prices in kobo (₦1 = 100 kobo), set from public Port Harcourt
 * price ranges researched in December 2026: restaurant plates ₦4,500 to ₦8,000,
 * bole and fish ₦2,500 to ₦4,500, party catering ₦2,500 to ₦10,000 per guest,
 * small chops ₦800 to ₦2,000 per guest on top.
 * The owner can change price and availability from /admin/menu.
 */

export type Tag = "popular" | "spicy" | "new" | "chef" | "veg" | "value";

export type OptionChoice = { id: string; label: string; priceKobo: number };
export type OptionGroup = {
  id: string;
  title: string;
  hint?: string;
  type: "single" | "multi";
  required?: boolean;
  /** For multi groups: the most of any one choice. */
  maxEach?: number;
  choices: OptionChoice[];
};

export type MenuCategory = { id: string; name: string; icon: string; blurb: string };

export type MenuItem = {
  id: string;
  name: string;
  description: string;
  priceKobo: number;
  photo: string;
  categoryId: string;
  tags: Tag[];
  prepMins: number;
  serves?: string;
  groups: string[];
};

const N = (naira: number) => naira * 100;

export const optionGroups: Record<string, OptionGroup> = {
  riceProtein: {
    id: "riceProtein",
    title: "Choose your protein",
    hint: "Pick 1",
    type: "single",
    required: true,
    choices: [
      { id: "chicken", label: "Fried chicken (quarter)", priceKobo: 0 },
      { id: "beef", label: "Beef (2 pieces)", priceKobo: 0 },
      { id: "turkey", label: "Turkey wing", priceKobo: N(2000) },
      { id: "goat", label: "Goat meat (3 pieces)", priceKobo: N(1200) },
      { id: "fish", label: "Fried fish", priceKobo: N(1500) },
    ],
  },
  extras: {
    id: "extras",
    title: "Add extras",
    hint: "Optional",
    type: "multi",
    maxEach: 5,
    choices: [
      { id: "dodo", label: "Dodo (fried plantain)", priceKobo: N(800) },
      { id: "moimoi", label: "Moi moi", priceKobo: N(1000) },
      { id: "coleslaw", label: "Coleslaw", priceKobo: N(500) },
      { id: "egg", label: "Boiled egg", priceKobo: N(400) },
      { id: "xchicken", label: "Extra chicken", priceKobo: N(2500) },
      { id: "xbeef", label: "Extra beef", priceKobo: N(1200) },
    ],
  },
  swallow: {
    id: "swallow",
    title: "Choose your swallow",
    hint: "Pick 1",
    type: "single",
    required: true,
    choices: [
      { id: "poundo", label: "Pounded yam", priceKobo: 0 },
      { id: "eba", label: "Eba", priceKobo: 0 },
      { id: "amala", label: "Amala", priceKobo: 0 },
      { id: "semo", label: "Semo", priceKobo: 0 },
      { id: "wheat", label: "Wheat", priceKobo: N(300) },
    ],
  },
  soupProtein: {
    id: "soupProtein",
    title: "Soup protein",
    hint: "Pick 1",
    type: "single",
    required: true,
    choices: [
      { id: "assorted", label: "Assorted meat", priceKobo: 0 },
      { id: "goat", label: "Goat meat", priceKobo: N(1000) },
      { id: "fish", label: "Dry fish & stockfish", priceKobo: N(1500) },
      { id: "chicken", label: "Chicken", priceKobo: 0 },
    ],
  },
  spice: {
    id: "spice",
    title: "How hot?",
    hint: "Pick 1",
    type: "single",
    required: true,
    choices: [
      { id: "mild", label: "Mild", priceKobo: 0 },
      { id: "medium", label: "Medium", priceKobo: 0 },
      { id: "hot", label: "Very hot", priceKobo: 0 },
    ],
  },
  sides: {
    id: "sides",
    title: "Add a side",
    hint: "Optional",
    type: "multi",
    maxEach: 3,
    choices: [
      { id: "dodo", label: "Dodo", priceKobo: N(800) },
      { id: "chips", label: "Chips", priceKobo: N(1200) },
      { id: "jollof", label: "Small jollof", priceKobo: N(1800) },
      { id: "coleslaw", label: "Coleslaw", priceKobo: N(500) },
    ],
  },
  drinkSize: {
    id: "drinkSize",
    title: "Size",
    hint: "Pick 1",
    type: "single",
    required: true,
    choices: [
      { id: "50cl", label: "50cl bottle", priceKobo: 0 },
      { id: "1l", label: "1 litre", priceKobo: N(1200) },
    ],
  },
};

export const categories: MenuCategory[] = [
  { id: "rice", name: "Rice", icon: "rice", blurb: "Jollof, fried rice, coconut rice" },
  { id: "swallow", name: "Swallow & soups", icon: "soup", blurb: "Egusi, fisherman soup, pepper soup" },
  { id: "grills", name: "Grills & proteins", icon: "drumstick", blurb: "Bole & fish, suya, peppered chicken" },
  { id: "pasta", name: "Pasta", icon: "pasta", blurb: "Jollof and stir-fry spaghetti" },
  { id: "snacks", name: "Small chops", icon: "snack", blurb: "Puff-puff, meat pie, shawarma" },
  { id: "breakfast", name: "Breakfast", icon: "sun", blurb: "Akara, pap, boli" },
  { id: "drinks", name: "Drinks", icon: "cup", blurb: "Zobo, Chapman, fresh juice" },
];

export const menuItems: MenuItem[] = [
  // Rice
  { id: "jollof-chicken", name: "Smoky jollof & chicken", description: "Party-style jollof with that bottom-pot smoke, a quarter fried chicken and dodo on the side.", priceKobo: N(5500), photo: "jollof-chicken-leg", categoryId: "rice", tags: ["popular"], prepMins: 20, groups: ["riceProtein", "extras"] },
  { id: "fried-rice-chicken", name: "Fried rice & chicken", description: "Nigerian fried rice with carrots, green beans, sweetcorn and liver, served with fried chicken.", priceKobo: N(5800), photo: "fried-rice-chicken", categoryId: "rice", tags: ["popular"], prepMins: 20, groups: ["riceProtein", "extras"] },
  { id: "special-fried-rice", name: "Goodlicious special fried rice", description: "Loaded fried rice with prawns and a whole grilled chicken leg, glazed in our pepper sauce.", priceKobo: N(7500), photo: "fried-rice-grilled-chicken", categoryId: "rice", tags: ["chef", "new"], prepMins: 25, groups: ["extras"] },
  { id: "jollof-grilled", name: "Jollof & grilled chicken", description: "Jollof rice, flame-grilled chicken and sautéed vegetables.", priceKobo: N(6500), photo: "jollof-grilled-chicken", categoryId: "rice", tags: ["popular"], prepMins: 25, groups: ["extras"] },
  { id: "coconut-rice", name: "Coconut rice & fried chicken", description: "Fragrant rice cooked in fresh coconut milk, with crisp fried chicken.", priceKobo: N(6200), photo: "coconut-rice-chicken", categoryId: "rice", tags: [], prepMins: 25, groups: ["riceProtein", "extras"] },
  { id: "jollof-beef-egg", name: "Jollof, beef & egg", description: "Jollof rice with peppered beef, a boiled egg and fresh salad.", priceKobo: N(5200), photo: "jollof-beef-egg", categoryId: "rice", tags: ["value"], prepMins: 20, groups: ["extras"] },
  { id: "rice-beans", name: "Rice & beans combo", description: "White rice and honey beans with ata dindin stew, beef and dodo.", priceKobo: N(4800), photo: "rice-beans-combo", categoryId: "rice", tags: ["value"], prepMins: 20, groups: ["riceProtein", "extras"] },
  { id: "jollof-fish-kebab", name: "Jollof & fish kebab", description: "Jollof rice topped with peppered fish and vegetable skewers.", priceKobo: N(7800), photo: "rice-fish-skewers", categoryId: "rice", tags: ["chef"], prepMins: 30, groups: ["extras"] },
  { id: "lunch-pack", name: "Office lunch pack", description: "Fried rice, chicken and coleslaw in a sealed pack. Built for desk lunch.", priceKobo: N(3500), photo: "takeaway-pack", categoryId: "rice", tags: ["value", "popular"], prepMins: 15, groups: ["riceProtein"] },

  // Swallow and soups
  { id: "egusi-poundo", name: "Egusi & pounded yam", description: "Thick egusi soup with ugu and assorted meat, with your choice of swallow.", priceKobo: N(6000), photo: "egusi-red-bowl", categoryId: "swallow", tags: ["popular"], prepMins: 20, groups: ["swallow", "soupProtein"] },
  { id: "assorted-egusi", name: "Assorted egusi bowl", description: "A big bowl of egusi loaded with shaki, ponmo, beef and stockfish.", priceKobo: N(6800), photo: "egusi-bowl", categoryId: "swallow", tags: ["chef"], prepMins: 20, groups: ["swallow"] },
  { id: "efo-fish", name: "Efo riro & fish", description: "Spinach stewed in rich pepper sauce with locust beans and fish.", priceKobo: N(6500), photo: "fish-stew-efo", categoryId: "swallow", tags: [], prepMins: 20, groups: ["swallow"] },
  { id: "poundo-efo", name: "Pounded yam & efo", description: "Smooth pounded yam with efo riro and assorted meat.", priceKobo: N(5800), photo: "efo-fufu", categoryId: "swallow", tags: [], prepMins: 20, groups: ["soupProtein"] },
  { id: "fisherman-soup", name: "Fisherman soup", description: "Rivers-style seafood soup with fresh fish, prawns and periwinkle. Ask for yam or swallow on the side.", priceKobo: N(9500), photo: "catfish-pepper-soup", categoryId: "swallow", tags: ["chef", "new"], prepMins: 30, groups: ["spice"] },
  { id: "goat-pepper-soup", name: "Goat meat pepper soup", description: "Hot, peppery broth with tender goat meat and scent leaf.", priceKobo: N(5500), photo: "goat-pepper-soup", categoryId: "swallow", tags: ["spicy"], prepMins: 25, groups: ["spice"] },
  { id: "catfish-pepper-soup", name: "Catfish pepper soup", description: "Fresh catfish in a fiery uziza broth. Ask for yam on the side.", priceKobo: N(7000), photo: "catfish-pepper-soup", categoryId: "swallow", tags: ["spicy", "chef"], prepMins: 30, groups: ["spice"] },
  { id: "rice-beans-efo", name: "Rice, beans & efo", description: "A lighter plate: rice, beans and greens in one bowl.", priceKobo: N(5000), photo: "rice-greens", categoryId: "swallow", tags: ["veg"], prepMins: 20, groups: [] },

  // Grills
  { id: "bole-fish", name: "Bole & fish", description: "Roasted plantain and roasted catfish with our hot pepper sauce and ugba. The Port Harcourt classic.", priceKobo: N(4500), photo: "boli-groundnut", categoryId: "grills", tags: ["popular", "spicy"], prepMins: 15, groups: [] },
  { id: "peppered-chicken", name: "Peppered chicken", description: "Two pieces of chicken tossed in red pepper, onions and our house spice.", priceKobo: N(4500), photo: "peppered-chicken", categoryId: "grills", tags: ["spicy", "popular"], prepMins: 15, groups: ["spice", "sides"] },
  { id: "chicken-wings", name: "Crispy wings (6)", description: "Six crunchy fried wings with pepper dip.", priceKobo: N(5000), photo: "chicken-wings", categoryId: "grills", tags: [], prepMins: 15, groups: ["sides"] },
  { id: "spicy-wings", name: "Hot honey wings (8)", description: "Eight wings glazed in honey and scotch bonnet.", priceKobo: N(6500), photo: "spicy-wings", categoryId: "grills", tags: ["spicy", "new"], prepMins: 20, groups: ["sides"] },
  { id: "beef-suya", name: "Beef suya", description: "Thin beef strips rubbed in yaji, grilled over coal, with onions and tomatoes.", priceKobo: N(3500), photo: "suya-grill", categoryId: "grills", tags: ["spicy", "popular"], prepMins: 15, groups: ["spice"] },
  { id: "asun", name: "Asun (peppered goat)", description: "Smoked goat meat chopped small and tossed in hot pepper.", priceKobo: N(5500), photo: "asun", categoryId: "grills", tags: ["spicy"], prepMins: 20, groups: ["spice"] },
  { id: "peppered-beef", name: "Peppered beef", description: "Chunks of beef in a sticky onion and pepper sauce.", priceKobo: N(4800), photo: "peppered-beef", categoryId: "grills", tags: ["spicy"], prepMins: 15, groups: ["spice", "sides"] },
  { id: "grilled-fish", name: "Grilled fish & dodo", description: "Whole grilled croaker with dodo, onions and pepper sauce. Serves 1 to 2.", priceKobo: N(9500), photo: "grilled-fish-dodo", categoryId: "grills", tags: ["chef"], prepMins: 35, serves: "Serves 1–2", groups: ["spice"] },
  { id: "chicken-chips-box", name: "Chicken & chips box", description: "Fried chicken, chips and dodo in one box.", priceKobo: N(6000), photo: "chicken-chips-box", categoryId: "grills", tags: ["popular"], prepMins: 15, groups: [] },

  // Pasta
  { id: "jollof-spaghetti", name: "Jollof spaghetti", description: "Spaghetti cooked down in jollof sauce with peppers and beef.", priceKobo: N(4500), photo: "jollof-spaghetti", categoryId: "pasta", tags: ["value"], prepMins: 20, groups: ["riceProtein", "extras"] },
  { id: "stir-fry-spaghetti", name: "Stir-fry spaghetti", description: "Wok-tossed spaghetti with vegetables, sausage and a side salad.", priceKobo: N(5000), photo: "stir-fry-spaghetti", categoryId: "pasta", tags: [], prepMins: 20, groups: ["extras"] },

  // Snacks
  { id: "small-chops-pack", name: "Small chops pack", description: "Samosa, spring rolls, puff-puff and peppered chicken. The party in a pack.", priceKobo: N(4000), photo: "small-chops-tray", categoryId: "snacks", tags: ["popular"], prepMins: 15, groups: [] },
  { id: "puff-puff", name: "Puff-puff (10)", description: "Ten soft, golden puff-puff, dusted with sugar if you like.", priceKobo: N(1500), photo: "puff-puff-bowl", categoryId: "snacks", tags: ["value"], prepMins: 10, groups: [] },
  { id: "meat-pie", name: "Meat pie", description: "Buttery pastry filled with minced beef, potato and carrot.", priceKobo: N(1200), photo: "meat-pie", categoryId: "snacks", tags: [], prepMins: 5, groups: [] },
  { id: "shawarma", name: "Chicken shawarma", description: "Grilled chicken, cabbage, sausage and creamy sauce in a toasted wrap.", priceKobo: N(4500), photo: "shawarma", categoryId: "snacks", tags: ["popular"], prepMins: 10, groups: ["spice"] },
  { id: "chin-chin", name: "Chin chin jar", description: "Crunchy, lightly sweet chin chin in a resealable jar.", priceKobo: N(2500), photo: "chin-chin", categoryId: "snacks", tags: [], prepMins: 5, groups: [] },

  // Breakfast
  { id: "akara-pap", name: "Akara & pap", description: "Hot akara balls with a bowl of smooth pap (ogi).", priceKobo: N(2800), photo: "akara-pap-bowl", categoryId: "breakfast", tags: ["value"], prepMins: 15, groups: [] },
  { id: "akara-box", name: "Akara breakfast box", description: "Akara, soft bread and pap. Breakfast sorted.", priceKobo: N(3500), photo: "akara-box", categoryId: "breakfast", tags: ["popular"], prepMins: 15, groups: [] },
  { id: "boli", name: "Boli & groundnut", description: "Roasted plantain with roasted groundnuts. Port Harcourt style.", priceKobo: N(2000), photo: "boli-groundnut", categoryId: "breakfast", tags: ["veg"], prepMins: 15, groups: [] },
  { id: "dodo", name: "Dodo portion", description: "A full portion of sweet, ripe fried plantain.", priceKobo: N(1500), photo: "dodo", categoryId: "breakfast", tags: ["veg"], prepMins: 10, groups: [] },

  // Drinks
  { id: "zobo", name: "Zobo", description: "Chilled hibiscus drink with ginger and pineapple.", priceKobo: N(1200), photo: "zobo-bottle", categoryId: "drinks", tags: ["popular"], prepMins: 2, groups: ["drinkSize"] },
  { id: "chapman", name: "Chapman", description: "The classic Nigerian party mocktail, with cucumber and lemon.", priceKobo: N(2500), photo: "chapman-glass", categoryId: "drinks", tags: [], prepMins: 5, groups: [] },
  { id: "orange-juice", name: "Fresh orange juice", description: "Pressed oranges. Nothing added.", priceKobo: N(1800), photo: "orange-juice", categoryId: "drinks", tags: ["veg"], prepMins: 2, groups: ["drinkSize"] },
  { id: "fruit-punch", name: "Tropical punch", description: "Pineapple, mango and passion fruit punch.", priceKobo: N(2800), photo: "fruit-punch", categoryId: "drinks", tags: ["new"], prepMins: 5, groups: [] },
];

export const menuById: Record<string, MenuItem> = Object.fromEntries(menuItems.map((i) => [i.id, i]));

/* ------------------------------------------------------------------ */
/* Catering                                                            */
/* ------------------------------------------------------------------ */

export type Occasion = { id: string; label: string; photo: string; line: string };

export const occasions: Occasion[] = [
  { id: "wedding", label: "Weddings", photo: "buffet-service", line: "Owambe-sized pots, buffet lines and serving staff." },
  { id: "assembly", label: "Assemblies & conventions", photo: "takeaway-pack", line: "Packed lunches for JW circuit assemblies and regional conventions, ready before the midday break." },
  { id: "corporate", label: "Office & corporate", photo: "chef-buffet", line: "Lunch packs and buffets that run to schedule." },
  { id: "naming", label: "Naming & dedications", photo: "plantain-chafing", line: "Morning-friendly menus for family and guests." },
  { id: "burial", label: "Burials & remembrance", photo: "clay-pot-buffet", line: "Large-crowd cooking with care and calm service." },
  { id: "house-party", label: "House parties", photo: "finger-foods", line: "Trays you can drop on the table and walk away." },
];

export type CateringBasis = "per_guest" | "per_tray";
export type CateringItem = {
  id: string;
  name: string;
  description: string;
  photo: string;
  group: "Rice" | "Proteins" | "Swallow & soups" | "Small chops" | "Sides" | "Drinks" | "Stations";
  basis: CateringBasis;
  /** Per guest, or per tray. */
  priceKobo: number;
  /** For trays: how many guests one tray feeds. */
  serves?: number;
};

export const cateringItems: CateringItem[] = [
  { id: "c-jollof", name: "Party jollof", description: "Smoky, bottom-pot jollof.", photo: "jollof-pot", group: "Rice", basis: "per_guest", priceKobo: N(2500) },
  { id: "c-fried-rice", name: "Fried rice", description: "With liver, prawns and veg.", photo: "fried-rice-plate", group: "Rice", basis: "per_guest", priceKobo: N(2700) },
  { id: "c-coconut-rice", name: "Coconut rice", description: "Fresh coconut milk rice.", photo: "coconut-rice-chicken", group: "Rice", basis: "per_guest", priceKobo: N(2700) },
  { id: "c-party-tray", name: "Jollof party tray", description: "A full tray of jollof. Feeds about 25.", photo: "party-rice-tray", group: "Rice", basis: "per_tray", priceKobo: N(55000), serves: 25 },
  { id: "c-chicken", name: "Peppered chicken", description: "One piece per guest.", photo: "peppered-chicken", group: "Proteins", basis: "per_guest", priceKobo: N(1800) },
  { id: "c-beef", name: "Peppered beef", description: "Two pieces per guest.", photo: "peppered-beef", group: "Proteins", basis: "per_guest", priceKobo: N(1500) },
  { id: "c-fish", name: "Grilled fish", description: "Croaker portions.", photo: "grilled-fish-dodo", group: "Proteins", basis: "per_guest", priceKobo: N(2500) },
  { id: "c-asun", name: "Asun tray", description: "Peppered goat. Feeds about 30.", photo: "asun", group: "Proteins", basis: "per_tray", priceKobo: N(45000), serves: 30 },
  { id: "c-egusi", name: "Egusi & swallow", description: "With assorted meat.", photo: "egusi-red-bowl", group: "Swallow & soups", basis: "per_guest", priceKobo: N(2800) },
  { id: "c-efo", name: "Efo riro & swallow", description: "With fish and assorted.", photo: "efo-fufu", group: "Swallow & soups", basis: "per_guest", priceKobo: N(2800) },
  { id: "c-pepper-soup", name: "Goat pepper soup", description: "Served hot in bowls.", photo: "goat-pepper-soup", group: "Swallow & soups", basis: "per_guest", priceKobo: N(1500) },
  { id: "c-small-chops", name: "Small chops", description: "Samosa, spring roll, puff-puff, chicken.", photo: "small-chops-tray", group: "Small chops", basis: "per_guest", priceKobo: N(1800) },
  { id: "c-puff-puff", name: "Puff-puff tray", description: "About 150 pieces.", photo: "puff-puff-bowl", group: "Small chops", basis: "per_tray", priceKobo: N(18000), serves: 50 },
  { id: "c-meat-pie", name: "Meat pies", description: "One per guest.", photo: "meat-pie", group: "Small chops", basis: "per_guest", priceKobo: N(900) },
  { id: "c-dodo", name: "Dodo", description: "Ripe fried plantain.", photo: "plantain-chafing", group: "Sides", basis: "per_guest", priceKobo: N(600) },
  { id: "c-moimoi", name: "Moi moi", description: "Steamed bean pudding with egg.", photo: "rice-beans-combo", group: "Sides", basis: "per_guest", priceKobo: N(800) },
  { id: "c-chin-chin", name: "Chin chin souvenirs", description: "Small sealed jars.", photo: "chin-chin", group: "Sides", basis: "per_guest", priceKobo: N(700) },
  { id: "c-zobo", name: "Zobo", description: "Chilled, in bottles.", photo: "zobo-bottle", group: "Drinks", basis: "per_guest", priceKobo: N(700) },
  { id: "c-chapman", name: "Chapman", description: "Served from a drinks station.", photo: "chapman-glass", group: "Drinks", basis: "per_guest", priceKobo: N(1200) },
  { id: "c-punch", name: "Tropical punch", description: "Fruit punch bowl.", photo: "fruit-punch", group: "Drinks", basis: "per_guest", priceKobo: N(1000) },
  { id: "c-suya-station", name: "Live suya station", description: "Grill master on site.", photo: "suya-vendor", group: "Stations", basis: "per_guest", priceKobo: N(1500) },
  { id: "c-bole-station", name: "Live bole & fish station", description: "Plantain and fish roasted on site.", photo: "boli-groundnut", group: "Stations", basis: "per_guest", priceKobo: N(2200) },
  { id: "c-grill-station", name: "Barbecue station", description: "Chicken and fish grilled to order.", photo: "grill-master", group: "Stations", basis: "per_guest", priceKobo: N(2500) },
];

export const cateringById: Record<string, CateringItem> = Object.fromEntries(cateringItems.map((i) => [i.id, i]));

export type CateringPackage = {
  id: string;
  name: string;
  perGuestKobo: number;
  photo: string;
  includes: string[];
  itemIds: string[];
  highlight?: boolean;
};

export const cateringPackages: CateringPackage[] = [
  {
    id: "classic",
    name: "Classic",
    perGuestKobo: N(4500),
    photo: "jollof-grilled-chicken",
    includes: ["Jollof or fried rice", "Peppered chicken", "Dodo and moi moi", "Zobo"],
    itemIds: ["c-jollof", "c-chicken", "c-dodo", "c-moimoi", "c-zobo"],
  },
  {
    id: "owambe",
    name: "Big party",
    perGuestKobo: N(7000),
    photo: "buffet-service",
    includes: ["Jollof and fried rice", "Chicken and peppered beef", "Small chops", "Dodo, moi moi", "Chapman"],
    itemIds: ["c-jollof", "c-fried-rice", "c-chicken", "c-beef", "c-small-chops", "c-dodo", "c-moimoi", "c-chapman"],
    highlight: true,
  },
  {
    id: "assembly-pack",
    name: "Assembly lunch pack",
    perGuestKobo: N(3500),
    photo: "takeaway-pack",
    includes: ["Jollof or fried rice", "Chicken", "Dodo and moi moi", "Zobo", "Sealed pack, labelled by congregation"],
    itemIds: ["c-jollof", "c-chicken", "c-dodo", "c-moimoi", "c-zobo"],
  },
  {
    id: "premium",
    name: "Premium",
    perGuestKobo: N(10500),
    photo: "chef-buffet",
    includes: ["Three rice options", "Chicken, beef and grilled fish", "Egusi and swallow", "Small chops", "Live bole & fish station", "Chapman and punch"],
    itemIds: ["c-jollof", "c-fried-rice", "c-coconut-rice", "c-chicken", "c-beef", "c-fish", "c-egusi", "c-small-chops", "c-bole-station", "c-chapman", "c-punch"],
  },
];

export type Service = {
  id: string;
  label: string;
  description: string;
  icon: string;
  priceKobo: number;
  basis: "flat" | "per_guest" | "per_staff";
  /** Suggested staff count: one per this many guests. */
  perGuests?: number;
};

export const services: Service[] = [
  { id: "staff", label: "Serving staff", description: "Uniformed servers. We suggest one per 25 guests.", icon: "users", priceKobo: N(15000), basis: "per_staff", perGuests: 25 },
  { id: "buffet", label: "Buffet setup", description: "Chafing dishes, table dressing and a kept-full line.", icon: "utensils", priceKobo: N(40000), basis: "flat" },
  { id: "packs", label: "Takeaway packs", description: "Sealed packs so guests can take food home.", icon: "package", priceKobo: N(300), basis: "per_guest" },
  { id: "drinks-service", label: "Drinks & ice service", description: "Coolers, ice and a drinks attendant.", icon: "glass", priceKobo: N(25000), basis: "flat" },
  { id: "cleanup", label: "Clean-up crew", description: "We clear our station and bag the waste.", icon: "sparkles", priceKobo: N(20000), basis: "flat" },
];

export const serviceById: Record<string, Service> = Object.fromEntries(services.map((s) => [s.id, s]));
