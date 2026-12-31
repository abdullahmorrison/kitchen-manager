import type { Place } from "@/db/schema";
import { keyOf } from "./names";

export type Aisle = "produce" | "bakery" | "meat" | "seafood" | "dairy" | "baking" | "spices" | "canned" | "dry" | "frozen" | "snacks" | "drinks" | "household";

export type Food = {
  emoji: string;
  place: Place;
  aisle: Aisle;
  /** Whether it's usually counted, like eggs, rather than just had. */
  counted: boolean;
};

// Common groceries, to fill in where something lives and where it's sold. The longest match wins, so "coconut milk" isn't milk.
const KINDS: [emoji: string, place: Place, aisle: Aisle, counted: boolean, names: string][] = [
  ["🥚", "fridge", "dairy", true, "egg"],
  ["🥛", "fridge", "dairy", false, "milk, buttermilk, cream, half and half, creamer, oat milk, almond milk"],
  ["🧈", "fridge", "dairy", false, "butter, margarine, ghee"],
  ["🧀", "fridge", "dairy", false, "cheese, cheddar, parmesan, mozzarella, feta, gouda, ricotta, cream cheese"],
  ["🥣", "fridge", "dairy", false, "yogurt, sour cream, kefir, cottage cheese"],
  ["🍗", "fridge", "meat", true, "chicken, chicken thigh, chicken breast, drumstick, wing, turkey breast"],
  ["🍖", "fridge", "meat", false, "ground beef, ground turkey, ground chicken, ground pork, ground lamb, pork, lamb, turkey, beef, meatball"],
  ["🥩", "fridge", "meat", true, "steak, pork chop, lamb chop"],
  ["🥓", "fridge", "meat", false, "bacon, ham, prosciutto, pancetta, salami, deli meat"],
  ["🌭", "fridge", "meat", true, "sausage, hot dog, chorizo"],
  ["🐟", "fridge", "seafood", true, "fish, salmon, cod, tilapia, trout, halibut, tuna steak"],
  ["🍤", "freezer", "seafood", false, "shrimp, prawn, scallop, crab, lobster, mussel, clam"],
  ["🧊", "freezer", "frozen", false, "ice, frozen, frozen vegetable, frozen fruit, frozen pea, frozen berry, pea"],
  ["🍨", "freezer", "frozen", false, "ice cream, sorbet, popsicle"],
  ["🍕", "freezer", "frozen", true, "frozen pizza, pizza"],
  ["🍌", "counter", "produce", true, "banana, plantain"],
  ["🍋", "counter", "produce", true, "lemon, lime"],
  ["🥑", "counter", "produce", true, "avocado"],
  ["🧅", "counter", "produce", true, "onion, red onion, shallot"],
  ["🧄", "counter", "produce", false, "garlic"],
  ["🫚", "counter", "produce", false, "ginger, turmeric root"],
  ["🍅", "counter", "produce", true, "tomato, roma tomato"],
  ["🍅", "counter", "produce", false, "cherry tomato, grape tomato"],
  ["🥔", "counter", "produce", true, "potato"],
  ["🍠", "counter", "produce", true, "sweet potato, yam"],
  ["🍎", "counter", "produce", true, "apple"],
  ["🍐", "counter", "produce", true, "pear"],
  ["🍊", "counter", "produce", true, "orange, mandarin, clementine, grapefruit"],
  ["🍑", "counter", "produce", true, "peach, plum, nectarine, apricot"],
  ["🥭", "counter", "produce", true, "mango, papaya"],
  ["🍍", "counter", "produce", true, "pineapple"],
  ["🥝", "counter", "produce", true, "kiwi"],
  ["🍉", "counter", "produce", true, "watermelon, melon, cantaloupe"],
  ["🎃", "counter", "produce", true, "squash, pumpkin, butternut squash"],
  ["🍇", "fridge", "produce", false, "grape"],
  ["🍓", "fridge", "produce", false, "strawberry, raspberry, berry, cherry"],
  ["🫐", "fridge", "produce", false, "blueberry, blackberry"],
  ["🥬", "fridge", "produce", false, "spinach, lettuce, kale, cabbage, bok choy, arugula, salad, greens, chard, leek, celery"],
  ["🌿", "fridge", "produce", false, "parsley, cilantro, basil, mint, dill, fresh thyme, fresh rosemary, chive, scallion, green onion, herb"],
  ["🥕", "fridge", "produce", true, "carrot, parsnip"],
  ["🥦", "fridge", "produce", false, "broccoli, cauliflower, asparagus, green bean, brussels sprout"],
  ["🫑", "fridge", "produce", true, "bell pepper, red pepper, green pepper"],
  ["🌶️", "fridge", "produce", true, "jalapeno, serrano, chili"],
  ["🥒", "fridge", "produce", true, "cucumber, zucchini"],
  ["🍆", "fridge", "produce", true, "eggplant"],
  ["🌽", "fridge", "produce", true, "corn, corn on the cob"],
  ["🍄", "fridge", "produce", false, "mushroom"],
  ["🧊", "fridge", "produce", false, "tofu, tempeh"],
  ["🍞", "counter", "bakery", false, "bread, sourdough, loaf, toast"],
  ["🥯", "counter", "bakery", true, "bagel, bun, roll, english muffin, muffin"],
  ["🥐", "counter", "bakery", true, "croissant, pastry"],
  ["🫓", "counter", "bakery", false, "tortilla, pita, naan, wrap, flatbread"],
  ["🍚", "shelf", "dry", false, "rice, jasmine rice, quinoa, couscous, barley, farro, grain"],
  ["🍝", "shelf", "dry", false, "pasta, spaghetti, penne, macaroni, fettuccine, linguine, lasagna"],
  ["🍜", "shelf", "dry", false, "noodle, ramen, udon, soba"],
  ["🌾", "shelf", "dry", false, "oat, oatmeal, granola"],
  ["🥣", "shelf", "dry", false, "cereal"],
  ["🫘", "shelf", "dry", false, "lentil, chickpea, dried bean, split pea"],
  ["🥫", "shelf", "canned", true, "crushed tomato, diced tomato, tomato paste, tomato sauce, canned, can, kidney bean, black bean, pinto bean, bean, coconut milk, tuna, soup"],
  ["🍲", "shelf", "canned", false, "broth, stock, bouillon, chicken broth, chicken stock, beef broth, beef stock, vegetable broth, vegetable stock"],
  ["🫒", "shelf", "dry", false, "olive oil, olive, oil, vegetable oil, sesame oil, canola oil, avocado oil"],
  ["🫙", "shelf", "dry", false, "soy sauce, fish sauce, oyster sauce, hoisin, sauce, vinegar, rice vinegar, apple cider vinegar, salsa, pasta sauce, marinara, jam, pickle, miso, curry paste"],
  ["🍯", "shelf", "dry", false, "honey, maple syrup, syrup, molasses, agave"],
  ["🥜", "shelf", "dry", false, "peanut butter, peanut, almond butter, tahini"],
  ["🍅", "fridge", "dry", false, "ketchup, mustard, dijon mustard, mayo, mayonnaise, hot sauce, sriracha, bbq sauce"],
  ["🌾", "shelf", "baking", false, "flour, cornmeal, cornstarch, breadcrumb, panko"],
  ["🍚", "shelf", "baking", false, "sugar, brown sugar, powdered sugar"],
  ["🍫", "shelf", "baking", false, "cocoa, cocoa powder, chocolate chip, baking chocolate"],
  ["🌰", "shelf", "baking", false, "walnut, pecan, almond, cashew, pine nut, nut, pistachio, sesame seed, chia seed"],
  ["🧂", "spices", "baking", false, "baking soda, baking powder, yeast"],
  ["🌼", "spices", "baking", false, "vanilla, vanilla extract"],
  ["🧂", "spices", "spices", false, "salt, pepper, black pepper, salt and pepper, seasoning"],
  ["🌶️", "spices", "spices", false, "chili powder, chili flake, red pepper flake, paprika, smoked paprika, cayenne, garam masala, curry powder"],
  ["🌿", "spices", "spices", false, "cumin, cinnamon, oregano, thyme, rosemary, turmeric, coriander, nutmeg, clove, bay leaf, bay leave, cardamom, garlic powder, onion powder, ground ginger, spice, italian seasoning"],
  ["🍪", "shelf", "snacks", false, "cookie, cracker, biscuit"],
  ["🍿", "shelf", "snacks", false, "chip, popcorn, pretzel, snack, tortilla chip, trail mix"],
  ["🍫", "shelf", "snacks", false, "chocolate, candy, granola bar, protein bar"],
  ["🍇", "shelf", "snacks", false, "raisin, dried fruit, date, dried cranberry"],
  ["☕", "shelf", "drinks", false, "coffee, espresso"],
  ["🍵", "shelf", "drinks", false, "tea, green tea, matcha"],
  ["🧃", "fridge", "drinks", false, "juice, orange juice, apple juice, lemonade"],
  ["🥤", "fridge", "drinks", false, "soda, sparkling water, seltzer, water, kombucha, beer, wine"],
  ["🧻", "shelf", "household", false, "paper towel, toilet paper, tissue, napkin"],
  ["🧽", "shelf", "household", false, "dish soap, sponge, detergent, laundry detergent, soap, bleach, cleaner, dishwasher pod, trash bag, foil, aluminum foil, parchment paper, plastic wrap, ziploc bag, battery, light bulb, shampoo, toothpaste"],
];

const FOODS = new Map(KINDS.flatMap(([emoji, place, aisle, counted, names]) => names.split(", ").map((n) => [keyOf(n), { emoji, place, aisle, counted }] as [string, Food])));

/** What's known about something by its name, if anything. */
export const knownFood = (name: string): Food | undefined => FOODS.get(knownKey(name) ?? "");

/** The part of a name that's known, as `keyOf` writes it: "organic whole milk" is a "milk". */
export function knownKey(name: string) {
  const words = keyOf(name).split(" ");
  // The end of a name says what it is: "avocado oil" is an oil. So of the longest matches, take the last.
  for (let length = words.length; length > 0; length--) {
    for (let start = words.length - length; start >= 0; start--) {
      const key = words.slice(start, start + length).join(" ");
      if (FOODS.has(key)) return key;
    }
  }
}

/** What to call a number of them: "eggs", "thighs", "cans". */
export function unitFor(name: string) {
  if (knownFood(name)?.aisle === "canned") return "cans";
  const last = name.trim().toLowerCase().split(/\s+/).at(-1)!;
  return /[^s]s$/.test(last) ? last : "";
}
