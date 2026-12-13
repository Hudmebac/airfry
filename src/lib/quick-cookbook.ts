/**
 * Built-in cookbook for common air fryer foods.
 * These answers come back at once, with no model wait.
 * Times are for one layer in a standard 1800 W basket air fryer.
 * A safe temperature of 0 means the food needs no check.
 */

export type FoodState = 'fresh' | 'frozen' | 'chilled' | 'precooked';
export type QuantityType = 'count' | 'weight';

export type CookbookCategory =
  | 'Chicken and poultry'
  | 'Beef'
  | 'Pork and lamb'
  | 'Sausages and burgers'
  | 'Fish and seafood'
  | 'Potatoes'
  | 'Vegetables'
  | 'Fruit'
  | 'Bread and pastry'
  | 'Frozen and ready-made'
  | 'Vegetarian and vegan'
  | 'Breakfast'
  | 'Nuts and snacks'
  | 'Desserts';

export type QuickResult = {
  foodName: string;
  cookingTimeMinutes: number;
  timeLabel: string;
  cookingTemperatureCelsius: string;
  calorieEstimate: number;
  menuSuggestions: string[];
  drinkSuggestion: string;
  guidance: string;
  identificationConfidence: number;
  safeInternalTemperatureCelsius?: number;
  source: 'cookbook';
  matchName: string;
};

type Recipe = {
  name: string;
  category: CookbookCategory;
  aliases: string[];
  timeMin: number;
  timeMax: number;
  tempC: number;
  calories: number;
  safeTempC?: number;
  guidance: string;
  sides: string[];
  drink: string;
};

// name, aliases ("|" between them), min time, max time, °C, calories, safe °C (0 = none), tip
type Row = [string, string, number, number, number, number, number, string];

const groups: {
  label: CookbookCategory;
  sides: string[];
  drink: string;
  rows: Row[];
}[] = [
  {
    label: 'Chicken and poultry',
    sides: ['Coleslaw', 'Garlic bread', 'Green salad'],
    drink: 'Cold lager, it cuts the fat',
    rows: [
      ['Chicken wings', 'wings|wingettes', 18, 22, 200, 480, 75, 'Pat dry. One layer. Flip at halfway. Rest 3 minutes.'],
      ['Chicken breast', 'chicken breasts|chicken fillet', 12, 15, 200, 300, 75, 'Flatten to even thickness. Rest 5 minutes.'],
      ['Chicken thighs', 'thighs|chicken leg quarters', 25, 30, 190, 430, 75, 'Skin side up. Turn at halfway. Rest 5 minutes.'],
      ['Boneless chicken thighs', 'boneless thighs', 16, 20, 200, 380, 75, 'Pat dry. Do not crowd. Turn at halfway.'],
      ['Chicken drumsticks', 'drumsticks|drumstick', 22, 26, 190, 420, 75, 'Pat dry and season. Turn at halfway.'],
      ['Chicken legs', 'whole chicken legs', 26, 30, 190, 460, 75, 'Score the skin. Turn at halfway.'],
      ['Chicken nuggets', 'nuggets|chicken nugget', 10, 12, 200, 280, 75, 'One layer only. Shake at halfway.'],
      ['Chicken goujons', 'tenders|chicken tenders|chicken strips', 10, 12, 200, 260, 75, 'One layer, no overlap. Turn at halfway.'],
      ['Chicken escalope', 'escalopes|thin chicken', 10, 12, 200, 250, 75, 'Very thin, so watch it closely.'],
      ['Chicken kiev', 'kiev|chicken kievs', 15, 18, 190, 420, 75, 'Do not pierce it, or the butter runs out.'],
      ['Chicken schnitzel', 'schnitzel', 10, 12, 200, 300, 75, 'Cook in one layer. Turn at halfway.'],
      ['Chicken burgers', 'chicken burger', 12, 14, 190, 280, 75, 'Turn at halfway. Do not press the patty.'],
      ['Chicken kebabs', 'chicken kebab|chicken skewers', 12, 15, 200, 260, 75, 'Soak wooden sticks first. Turn once.'],
      ['Chicken satay skewers', 'satay|satay skewers', 10, 12, 200, 250, 75, 'Oil the basket. Turn at halfway.'],
      ['Breaded chicken', 'breaded chicken fillets', 15, 18, 190, 320, 75, 'Spray with oil for a crisp coat.'],
      ['Whole chicken', 'small whole chicken', 45, 55, 180, 500, 75, 'Only a small bird, about 1.2 kg. Turn at halfway.'],
      ['Chicken livers', 'livers', 10, 12, 190, 200, 75, 'Dry well. Shake the basket at halfway.'],
      ['Chicken hearts', 'hearts', 12, 15, 190, 180, 75, 'Toss in oil and spice. Shake at halfway.'],
      ['Turkey breast', 'turkey breast fillet', 20, 25, 180, 260, 75, 'Oil well, turkey is lean. Rest 5 minutes.'],
      ['Turkey drumstick', 'turkey leg', 30, 35, 180, 400, 75, 'Score the skin. Turn at halfway.'],
      ['Turkey burgers', 'turkey burger|turkey patties', 12, 14, 190, 260, 71, 'Do not press the patties. Turn at halfway.'],
      ['Duck breast', 'duck', 15, 18, 200, 400, 63, 'Score the skin. Skin side up. Rest 5 minutes.'],
    ],
  },
  {
    label: 'Beef',
    sides: ['Peppercorn sauce', 'Rocket salad', 'Onion rings'],
    drink: 'Red wine, it suits the beef',
    rows: [
      ['Steak', 'beef steak', 8, 12, 200, 500, 63, 'Dry and season. Flip at halfway. Rest 5 minutes.'],
      ['Sirloin steak', 'sirloin', 8, 12, 200, 480, 63, 'Dry the surface for a good crust. Rest 5 minutes.'],
      ['Ribeye steak', 'rib eye', 10, 14, 200, 550, 63, 'Trim the hard fat. Rest 5 minutes.'],
      ['Fillet steak', 'filet steak|tenderloin steak', 10, 14, 200, 450, 63, 'Oil, do not salt, before the cook. Rest 5 minutes.'],
      ['Minute steak', 'thin steak', 5, 7, 200, 300, 63, 'Very quick. Check after 5 minutes.'],
      ['Steak bites', 'steak pieces', 8, 10, 200, 400, 63, 'Cut to the same size. Shake at halfway.'],
      ['Beef strips', 'beef stir fry strips', 8, 10, 200, 320, 63, 'Pat dry. Shake the basket at halfway.'],
      ['Beef kebabs', 'beef skewers', 10, 12, 200, 340, 63, 'Do not crowd the sticks. Turn once.'],
      ['Beef kofta', 'kofta', 10, 12, 190, 320, 71, 'Roll to even size. Turn at halfway.'],
      ['Beef meatballs', 'meatballs|meatball', 10, 12, 190, 300, 71, 'One layer. Shake the basket at halfway.'],
      ['Beef burgers', 'burger|hamburger|burgers', 10, 12, 190, 350, 71, 'Same size patties. Turn at halfway. Rest 2 minutes.'],
      ['Frozen beef burgers', 'frozen burgers', 12, 14, 190, 350, 71, 'No need to defrost. Turn at halfway.'],
      ['Beef ribs', 'short ribs', 20, 25, 180, 500, 71, 'Rub with spice. Turn at halfway.'],
    ],
  },
  {
    label: 'Pork and lamb',
    sides: ['Apple sauce', 'Mashed potato', 'Steamed greens'],
    drink: 'Pale ale, it matches the meat',
    rows: [
      ['Pork chops', 'pork chop|pork', 12, 15, 190, 400, 63, 'Trim the fat and season. Rest 3 minutes.'],
      ['Pork loin steaks', 'pork loin', 12, 15, 190, 350, 63, 'Oil well, pork loin is lean. Rest 3 minutes.'],
      ['Pork belly slices', 'pork belly', 15, 20, 180, 480, 71, 'Score the skin. Turn at halfway.'],
      ['Pork belly bites', 'belly bites', 18, 22, 190, 460, 71, 'Shake twice for even crisp.'],
      ['Pork tenderloin', 'pork fillet', 20, 25, 180, 320, 63, 'Turn at halfway. Rest 5 minutes.'],
      ['Pork ribs', 'ribs|spare ribs', 18, 22, 180, 500, 71, 'Rub with spice. Turn at halfway.'],
      ['Gammon steak', 'gammon', 12, 15, 190, 300, 71, 'Soak first if it is very salty. Turn once.'],
      ['Pork schnitzel', 'pork escalope', 10, 12, 200, 350, 71, 'One layer. Turn at halfway.'],
      ['Lamb chops', 'lamb chop|lamb', 10, 12, 200, 450, 63, 'Season and oil. Rest 3 minutes.'],
      ['Lamb leg steaks', 'lamb steaks', 12, 15, 190, 420, 63, 'Rest 5 minutes before you cut.'],
      ['Lamb kofta', 'lamb kofte', 10, 12, 190, 350, 71, 'Turn at halfway. Serve with yoghurt.'],
      ['Lamb ribs', 'lamb riblets', 20, 25, 180, 480, 71, 'Turn at halfway. Rest 3 minutes.'],
      ['Rack of lamb', 'lamb rack', 20, 25, 180, 500, 63, 'Bone side down. Rest 5 minutes.'],
    ],
  },
  {
    label: 'Sausages and burgers',
    sides: ['Mustard', 'Crusty roll', 'Fried onions'],
    drink: 'Brown ale, it suits the sausage',
    rows: [
      ['Sausages', 'sausage', 10, 14, 190, 330, 71, 'Do not prick them. Turn once at halfway.'],
      ['Thick sausages', 'thick pork sausages', 15, 18, 180, 380, 71, 'Lower heat, longer time. Turn at halfway.'],
      ['Hot dogs', 'hotdog|hot dog', 6, 8, 190, 250, 71, 'Do not split them. Turn once.'],
      ['Frankfurters', 'franks', 6, 8, 190, 240, 71, 'Turn once. They split if too hot.'],
      ['Bratwurst', 'bratwursts', 12, 15, 180, 330, 71, 'Do not prick them. Turn at halfway.'],
      ['Chorizo slices', 'chorizo', 6, 8, 180, 250, 0, 'Cured, so cook until the edges crisp.'],
      ['Kielbasa', 'polish sausage', 10, 12, 180, 320, 71, 'Score the skin. Turn once.'],
      ['Black pudding', 'black puddings', 8, 10, 180, 300, 0, 'Slices only. Turn at halfway.'],
      ['Veggie sausages', 'vegetarian sausages', 10, 12, 190, 220, 0, 'Spray with oil. Turn at halfway.'],
      ['Veggie burgers', 'vegetarian burgers', 10, 12, 190, 200, 0, 'Do not press. Turn at halfway.'],
      ['Burger patties', 'frozen patties', 10, 12, 190, 300, 71, 'No need to defrost. Turn at halfway.'],
      ['Sausage patties', 'breakfast patties', 8, 10, 190, 300, 71, 'One layer. Turn at halfway.'],
    ],
  },
  {
    label: 'Fish and seafood',
    sides: ['Tartar sauce', 'Lemon wedges', 'Peas'],
    drink: 'Dry white wine, it suits the fish',
    rows: [
      ['Salmon fillet', 'salmon|fish', 8, 10, 200, 350, 63, 'Oil the skin. Cook skin side down. No flip.'],
      ['Salmon steak', 'salmon steaks', 10, 12, 200, 360, 63, 'Oil both sides. Turn once.'],
      ['Cod', 'cod fillet|white fish', 10, 12, 190, 200, 63, 'Pat dry. Cook skin side down.'],
      ['Haddock', 'haddock fillet', 10, 12, 190, 200, 63, 'Pat dry. No need to flip.'],
      ['Pollock', 'pollack', 10, 12, 190, 190, 63, 'Oil lightly. It falls apart if moved.'],
      ['Sea bass', 'seabass', 10, 12, 190, 220, 63, 'Skin side down. Do not move it early.'],
      ['Trout', 'trout fillet', 10, 12, 190, 240, 63, 'Pat dry. Skin side down.'],
      ['Mackerel fillets', 'mackerel', 8, 10, 200, 300, 63, 'Oil the skin. Cook skin side up.'],
      ['Tuna steak', 'tuna', 6, 8, 200, 250, 63, 'Sear quickly. It dries if cooked long.'],
      ['Tilapia', 'tilapia fillet', 10, 12, 190, 200, 63, 'Pat dry. Oil both sides.'],
      ['Fish fingers', 'fish sticks|fishfingers', 10, 12, 200, 250, 63, 'One layer. Turn at halfway. Do not defrost.'],
      ['Fish cakes', 'fishcake', 12, 15, 190, 240, 63, 'Turn at halfway. They brown fast.'],
      ['Breaded fish', 'battered fish', 12, 15, 190, 280, 63, 'Spray with oil. Turn at halfway.'],
      ['Prawns', 'shrimp|prawn', 6, 8, 200, 200, 63, 'Pat dry. Do not crowd the basket.'],
      ['King prawns', 'large prawns', 6, 8, 200, 180, 63, 'They are ready when pink and curled.'],
      ['Calamari', 'squid rings', 8, 10, 200, 220, 63, 'Dry well, or they go soft.'],
      ['Scallops', 'scallop', 6, 8, 200, 180, 63, 'Pat very dry. Oil the basket.'],
      ['Crab cakes', 'crabcake', 12, 14, 190, 250, 63, 'Turn gently at halfway.'],
      ['Scampi', 'breaded scampi', 8, 10, 200, 300, 63, 'No need to defrost. Shake at halfway.'],
    ],
  },
  {
    label: 'Potatoes',
    sides: ['Sour cream', 'Ketchup', 'Green salad'],
    drink: 'Sparkling water with lime, it refreshes',
    rows: [
      ['French fries', 'fries|chips|potato fries', 15, 20, 200, 320, 0, 'Dry fresh fries well. Shake at 8 and 14 minutes.'],
      ['Frozen chips', 'frozen fries|oven chips', 18, 22, 190, 300, 0, 'No need to defrost. Shake at 10 minutes.'],
      ['Roast potatoes', 'potatoes|roast potato', 18, 22, 190, 260, 0, 'Parboil and dry first. Shake twice.'],
      ['Potato wedges', 'wedges|potato wedge', 18, 22, 190, 250, 0, 'Cut to the same size. Shake at halfway.'],
      ['Sweet potato', 'sweet potato wedges|kumara', 18, 22, 190, 200, 0, 'Oil well. Shake at halfway.'],
      ['Sweet potato fries', 'sweet potato chips', 15, 18, 190, 210, 0, 'They soften fast. Check at 15 minutes.'],
      ['Baked potato', 'jacket potato|whole potato', 35, 40, 200, 220, 0, 'Prick with a fork. Rub with oil and salt. Turn once.'],
      ['New potatoes', 'baby potatoes', 15, 18, 190, 180, 0, 'Halve them. Shake at halfway.'],
      ['Hash browns', 'hashbrowns', 10, 12, 200, 220, 0, 'One layer. Turn at halfway.'],
      ['Potato croquettes', 'croquettes', 10, 12, 190, 250, 0, 'No need to defrost. Shake at halfway.'],
      ['Potato skins', 'potato skin', 10, 12, 190, 240, 0, 'Fill after the cook, not before.'],
      ['Potato waffles', 'waffles', 8, 10, 200, 200, 0, 'One layer. Turn at halfway.'],
      ['Curly fries', 'spiral fries', 12, 15, 200, 300, 0, 'Shake the basket twice.'],
      ['Gnocchi', 'potato gnocchi', 8, 10, 200, 280, 0, 'Toss in oil. Shake at halfway.'],
      ['Potato smiles', 'smiles', 10, 12, 190, 230, 0, 'One layer. Shake at halfway.'],
    ],
  },
  {
    label: 'Vegetables',
    sides: ['Hummus', 'Lemon tahini', 'Crusty bread'],
    drink: 'Sparkling water, it is clean',
    rows: [
      ['Broccoli', 'brocoli|broccoli florets', 8, 10, 180, 90, 0, 'Cut into florets. Oil and salt. Shake once.'],
      ['Broccolini', 'tenderstem broccoli', 8, 10, 180, 80, 0, 'Oil lightly. They cook fast.'],
      ['Cauliflower', 'cauliflower florets|cauli', 15, 18, 190, 110, 0, 'Small florets. Oil and spice. Shake at halfway.'],
      ['Cauliflower steak', 'cauli steak', 15, 18, 190, 120, 0, 'Thick slice. Turn at halfway.'],
      ['Brussels sprouts', 'sprouts|brussel sprouts', 10, 15, 190, 110, 0, 'Halve and oil. Shake at halfway.'],
      ['Carrots', 'carrot', 12, 15, 190, 100, 0, 'Cut into sticks. Oil and honey.'],
      ['Parsnips', 'parsnip', 12, 15, 190, 130, 0, 'Cut into batons. Shake at halfway.'],
      ['Courgette', 'zucchini|courgettes', 10, 12, 190, 80, 0, 'Thick coins. Pat dry first.'],
      ['Aubergine', 'eggplant', 12, 15, 190, 120, 0, 'Salt the slices. Oil well.'],
      ['Peppers', 'bell peppers|sweet peppers', 10, 12, 190, 70, 0, 'Cut into strips. Shake at halfway.'],
      ['Onion wedges', 'onions|onion', 12, 15, 190, 110, 0, 'Keep the root on so they hold shape.'],
      ['Whole garlic bulb', 'garlic|garlic bulb', 15, 18, 180, 60, 0, 'Cut the top off. Drizzle with oil.'],
      ['Shallots', 'shallot', 15, 18, 190, 90, 0, 'Peel and oil. Shake at halfway.'],
      ['Spring onions', 'scallions', 6, 8, 190, 30, 0, 'Whole, trimmed. They char fast.'],
      ['Asparagus', 'asparagus spears', 7, 9, 190, 60, 0, 'Snap off the woody ends. Do not crowd.'],
      ['Green beans', 'beans|green bean', 8, 10, 190, 70, 0, 'Trim the ends. Shake at halfway.'],
      ['Runner beans', 'runner bean', 8, 10, 190, 70, 0, 'Slice thinly. Oil and salt.'],
      ['Peas', 'frozen peas', 6, 8, 190, 90, 0, 'Frozen peas only. Shake once.'],
      ['Corn on the cob', 'corn|sweetcorn cob', 12, 15, 190, 140, 0, 'Rub with oil. Turn at halfway.'],
      ['Corn ribs', 'corn riblets', 12, 15, 190, 140, 0, 'Cut into ribs. Oil and spice.'],
      ['Mushrooms', 'mushroom|button mushrooms', 8, 10, 190, 50, 0, 'Do not wash. Brush clean and oil.'],
      ['Portobello mushrooms', 'portobello|large mushrooms', 8, 10, 190, 60, 0, 'Gills up. Oil and garlic.'],
      ['Cherry tomatoes', 'tomatoes|tomato', 8, 10, 180, 40, 0, 'Whole. They burst when ready.'],
      ['Butternut squash', 'squash', 18, 22, 190, 130, 0, 'Cubes of the same size. Shake twice.'],
      ['Beetroot', 'beets|beet', 20, 25, 190, 120, 0, 'Wrap in foil to stop drying.'],
      ['Kale', 'kale leaves', 5, 7, 150, 50, 0, 'Dry well, oil lightly. Watch it closely.'],
      ['Leeks', 'leek', 10, 12, 190, 80, 0, 'Slice into rings. Rinse the grit out.'],
      ['Fennel', 'fennel bulb', 12, 15, 190, 90, 0, 'Cut into wedges. Keep the core in.'],
      ['Celery', 'celery sticks', 8, 10, 190, 30, 0, 'Cut into sticks. Oil and salt.'],
      ['Cabbage wedges', 'cabbage', 12, 15, 190, 90, 0, 'Keep the core in. Oil the cut side.'],
      ['Pak choi', 'bok choy', 6, 8, 180, 40, 0, 'Halve lengthways. Oil the cut side.'],
      ['Artichoke hearts', 'artichokes', 8, 10, 190, 80, 0, 'Oil and lemon. They brown fast.'],
      ['Okra', 'okra pods', 8, 10, 190, 70, 0, 'Dry well, or they go sticky.'],
      ['Chickpeas', 'chick peas|garbanzo', 12, 15, 200, 160, 0, 'Dry well. Oil and spice. Shake often.'],
      ['Edamame', 'soy beans', 8, 10, 190, 120, 0, 'Frozen pods. Salt after the cook.'],
      ['Plantain', 'plantains', 10, 12, 190, 200, 0, 'Ripe ones brown fast. Turn once.'],
      ['Jackfruit', 'young jackfruit', 12, 15, 190, 150, 0, 'Drain and dry. Oil and spice.'],
      ['Veggie kebabs', 'vegetable skewers', 12, 15, 190, 140, 0, 'Oil the basket. Turn once.'],
      ['Mixed vegetables', 'veg|veggies|mixed veg', 8, 12, 180, 120, 0, 'Cut to the same size. Toss in oil.'],
      ['Swede', 'rutabaga', 18, 22, 190, 110, 0, 'Cut into cubes. Shake at halfway.'],
      ['Turnip', 'turnips', 18, 22, 190, 90, 0, 'Cut into cubes. Oil and pepper.'],
      ['Radishes', 'radish', 8, 10, 190, 20, 0, 'Halve them. They turn sweet.'],
    ],
  },
  {
    label: 'Fruit',
    sides: ['Greek yoghurt', 'Honey', 'Cinnamon'],
    drink: 'Iced tea, it is light',
    rows: [
      ['Apple slices', 'apples|apple', 8, 10, 180, 60, 0, 'Cinnamon on top. Turn once.'],
      ['Baked apples', 'baked apple', 15, 18, 180, 150, 0, 'Core them. Fill with raisins.'],
      ['Banana', 'bananas', 6, 8, 180, 120, 0, 'Halve lengthways. Serve with honey.'],
      ['Pineapple', 'pineapple chunks', 8, 10, 180, 90, 0, 'Pat dry. Turn once.'],
      ['Mango', 'mango slices', 8, 10, 180, 80, 0, 'Firm mango only. Turn once.'],
      ['Peaches', 'peach|peach halves', 8, 10, 180, 70, 0, 'Halve and remove the stone.'],
      ['Nectarines', 'nectarine', 8, 10, 180, 70, 0, 'Halve and remove the stone.'],
      ['Plums', 'plum', 8, 10, 180, 60, 0, 'Halve them. They soften fast.'],
      ['Pears', 'pear', 10, 12, 180, 90, 0, 'Halve and core. Turn once.'],
      ['Strawberries', 'strawberry', 5, 7, 160, 40, 0, 'Low heat. They dry, not crisp.'],
    ],
  },
  {
    label: 'Bread and pastry',
    sides: ['Butter', 'Soup', 'Cheese'],
    drink: 'Iced tea, it is light',
    rows: [
      ['Garlic bread', 'garlic baguette', 5, 7, 180, 200, 0, 'Wrap in foil at first, open at the end.'],
      ['Baguette', 'french bread', 4, 6, 180, 180, 0, 'Slices only. Watch it closely.'],
      ['Toast', 'bread|slices of bread', 3, 4, 180, 90, 0, 'Two minutes per side is enough.'],
      ['Pitta bread', 'pita|pitta', 3, 4, 180, 120, 0, 'It puffs up. Do not press it.'],
      ['Naan bread', 'naan', 3, 4, 180, 200, 0, 'Brush with butter after the cook.'],
      ['Bagels', 'bagel|bagel halves', 4, 5, 180, 200, 0, 'Cut side up. Watch it closely.'],
      ['Croissants', 'croissant', 4, 6, 170, 250, 0, 'Low heat. They burn fast.'],
      ['Pain au chocolat', 'chocolate croissant', 4, 6, 170, 280, 0, 'Low heat. Check at 4 minutes.'],
      ['Cinnamon rolls', 'cinnamon buns', 8, 10, 170, 300, 0, 'Low heat so the middle cooks.'],
      ['Doughnuts', 'donuts', 4, 6, 170, 280, 0, 'Low heat. Sugar burns fast.'],
      ['Tortilla chips', 'nachos', 4, 6, 180, 200, 0, 'One layer. Shake once.'],
      ['Croutons', 'bread cubes', 5, 7, 170, 100, 0, 'Oil and toss. Shake once.'],
      ['Pie slice', 'pie|apple pie', 8, 10, 180, 300, 0, 'Slices only, not a whole pie.'],
      ['Pasties', 'pasty|cornish pasty', 12, 15, 180, 350, 0, 'No need to defrost. Turn at halfway.'],
      ['Sausage rolls', 'sausage roll', 12, 15, 180, 320, 0, 'Turn at halfway for even pastry.'],
      ['Quiche slice', 'quiche', 8, 10, 170, 280, 0, 'Low heat so the egg sets.'],
    ],
  },
  {
    label: 'Frozen and ready-made',
    sides: ['Sweet chilli sauce', 'Mayo dip', 'Green salad'],
    drink: 'Cola, it is a classic',
    rows: [
      ['Spring rolls', 'spring roll|veg spring rolls', 8, 10, 200, 200, 0, 'From frozen. Turn at halfway.'],
      ['Samosas', 'samosa', 10, 12, 190, 220, 0, 'Turn at halfway. They brown fast.'],
      ['Onion bhajis', 'bhajis|bhaji', 8, 10, 190, 200, 0, 'One layer. Turn at halfway.'],
      ['Mozzarella sticks', 'cheese sticks', 6, 8, 190, 250, 0, 'Watch them, the cheese can leak.'],
      ['Jalapeño poppers', 'jalapeno poppers', 8, 10, 190, 220, 0, 'One layer. Turn at halfway.'],
      ['Dumplings', 'dumpling', 10, 12, 190, 200, 0, 'Brush with oil. Turn at halfway.'],
      ['Gyoza', 'potstickers', 10, 12, 190, 200, 0, 'Brush with oil. Turn at halfway.'],
      ['Tempura prawns', 'tempura shrimp', 8, 10, 200, 240, 0, 'No need to defrost. Shake once.'],
      ['Battered fish', 'frozen battered fish', 12, 15, 200, 300, 0, 'One layer. Turn at halfway.'],
      ['Chicken pops', 'popcorn chicken', 10, 12, 200, 250, 0, 'Shake the basket at halfway.'],
      ['Cauliflower bites', 'cauli bites', 10, 12, 190, 200, 0, 'One layer. Shake at halfway.'],
      ['Halloumi fries', 'halloumi sticks', 8, 10, 190, 260, 0, 'One layer. They soften fast.'],
      ['Baked camembert', 'camembert', 10, 12, 180, 350, 0, 'Keep it in its box, without the lid.'],
      ['Frozen pizza', 'pizza|pizza slice|leftover pizza', 10, 12, 180, 320, 0, 'Small pizzas only. Check at 10 minutes.'],
    ],
  },
  {
    label: 'Vegetarian and vegan',
    sides: ['Pitta', 'Hummus', 'Green salad'],
    drink: 'Jasmine tea, it is light',
    rows: [
      ['Tofu', 'firm tofu|tofu cubes', 12, 15, 200, 190, 0, 'Press 15 minutes. Cornflour gives a crisp coat.'],
      ['Tempeh', 'tempeh strips', 10, 12, 190, 200, 0, 'Marinate first. Turn at halfway.'],
      ['Halloumi', 'grilling cheese', 8, 10, 190, 260, 0, 'Pat dry. Thick slices. Turn at halfway.'],
      ['Paneer', 'paneer cubes', 10, 12, 190, 280, 0, 'Oil and spice. Turn at halfway.'],
      ['Falafel', 'falafels', 10, 12, 190, 250, 0, 'Do not crowd. Shake at halfway.'],
      ['Stuffed peppers', 'filled peppers', 15, 18, 180, 200, 0, 'Cover with foil at first.'],
      ['Mushroom steaks', 'portobello steaks', 10, 12, 190, 120, 0, 'Score the gills. Oil well.'],
      ['Quorn pieces', 'quorn', 10, 12, 190, 150, 0, 'Oil and spice. Shake at halfway.'],
      ['Quorn nuggets', 'meat free nuggets', 10, 12, 200, 200, 0, 'One layer. Shake at halfway.'],
      ['Chickpea burgers', 'chickpea patties', 10, 12, 190, 220, 0, 'Turn gently at halfway.'],
      ['Bean burgers', 'black bean burgers', 10, 12, 190, 210, 0, 'Turn gently at halfway.'],
      ['Nut roast', 'nut loaf slices', 15, 18, 180, 300, 0, 'Slices only. Brush with oil.'],
    ],
  },
  {
    label: 'Breakfast',
    sides: ['Toast', 'Ketchup', 'Orange juice'],
    drink: 'Orange juice, it balances the salt',
    rows: [
      ['Bacon', 'bacon rashers|streaky bacon', 6, 10, 200, 180, 71, 'Lay flat. Do not overlap. Check at 6 minutes.'],
      ['Baked beans', 'beans in tomato sauce', 8, 10, 180, 150, 0, 'Use a dish that fits the basket.'],
      ['Eggs in ramekins', 'eggs|baked eggs', 8, 10, 170, 90, 0, 'Small dishes. Low heat so they set.'],
      ['Grilled tomatoes', 'breakfast tomatoes', 8, 10, 180, 40, 0, 'Halve them. Cut side up.'],
      ['Breakfast potatoes', 'breakfast hash', 18, 22, 190, 230, 0, 'Parboil first. Shake twice.'],
      ['Pancakes', 'pancake|scotch pancakes', 5, 7, 170, 200, 0, 'Low heat. They dry out fast.'],
      ['French toast', 'eggy bread', 6, 8, 170, 250, 0, 'Low heat. Turn at halfway.'],
      ['Breakfast muffins', 'egg muffins', 8, 10, 180, 220, 0, 'Use a silicone mould.'],
    ],
  },
  {
    label: 'Nuts and snacks',
    sides: ['Nothing else needed', 'Cheese', 'Dried fruit'],
    drink: 'Sparkling water, it is light',
    rows: [
      ['Almonds', 'almond', 6, 8, 160, 200, 0, 'Low heat. Shake once. They burn fast.'],
      ['Cashews', 'cashew nuts', 5, 7, 160, 200, 0, 'Low heat. Watch them closely.'],
      ['Peanuts', 'peanut', 6, 8, 160, 220, 0, 'Low heat. Shake once.'],
      ['Chestnuts', 'chestnut', 15, 20, 190, 200, 0, 'Score the skin first, or they pop.'],
      ['Pumpkin seeds', 'pepitas', 4, 6, 160, 150, 0, 'Low heat. They burn in seconds.'],
      ['Mixed nuts', 'nut mix', 6, 8, 160, 210, 0, 'Low heat. Shake once.'],
    ],
  },
  {
    label: 'Desserts',
    sides: ['Ice cream', 'Cream', 'Berries'],
    drink: 'Sweet dessert wine, it is a treat',
    rows: [
      ['Churros', 'churro', 6, 8, 180, 300, 0, 'From frozen. Sugar after the cook.'],
      ['Fruit crumble', 'crumble', 15, 18, 180, 320, 0, 'Small dishes only. Check at 15 minutes.'],
      ['Smores', 's’mores|smore', 4, 6, 170, 200, 0, 'Low heat. Watch the chocolate.'],
      ['Banana boats', 'banana split dessert', 10, 12, 170, 250, 0, 'Fill with chocolate. Low heat.'],
      ['Brownie bites', 'brownies', 8, 10, 170, 250, 0, 'Low heat so the middle stays soft.'],
    ],
  },
];

const recipes: Recipe[] = groups.flatMap(group =>
  group.rows.map(([name, aliases, timeMin, timeMax, tempC, calories, safeTempC, tip]) => ({
    name,
    category: group.label,
    aliases: aliases ? aliases.split('|') : [],
    timeMin,
    timeMax,
    tempC,
    calories,
    safeTempC: safeTempC || undefined,
    guidance: tip,
    sides: group.sides,
    drink: group.drink,
  }))
);

// Quick picks on the page. Every one of these answers at once.
export const quickPickNames = [
  'Chicken wings',
  'French fries',
  'Salmon fillet',
  'Bacon',
  'Chicken breast',
  'Roast potatoes',
  'Pork chops',
  'Frozen chips',
  'Mixed vegetables',
  'Sausages',
  'Steak',
  'Chicken nuggets',
];

export const cookbookSize = recipes.length;

export type CookbookEntry = {
  name: string;
  timeLabel: string;
  tempLabel: string;
};

export type CookbookGroup = {
  label: CookbookCategory;
  entries: CookbookEntry[];
};

function toEntry(recipe: Recipe): CookbookEntry {
  return {
    name: recipe.name,
    timeLabel: `${recipe.timeMin}-${recipe.timeMax} min`,
    tempLabel: `${recipe.tempC} °C`,
  };
}

/** Every food in the cookbook, in groups, for the browse panel. */
export const cookbookGroups: CookbookGroup[] = groups.map(group => ({
  label: group.label,
  entries: recipes.filter(recipe => recipe.category === group.label).map(toEntry),
}));

function normalize(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
}

function findRecipe(foodName: string): Recipe | null {
  const query = normalize(foodName);
  if (!query) return null;

  const exact = recipes.find(recipe => normalize(recipe.name) === query);
  if (exact) return exact;

  const alias = recipes.find(recipe => recipe.aliases.some(name => normalize(name) === query));
  if (alias) return alias;

  // A long query can hold a short food name: "air fryer french fries".
  const inside = recipes
    .filter(recipe => query.includes(normalize(recipe.name)))
    .sort((a, b) => b.name.length - a.name.length)[0];
  if (inside) return inside;

  // A short query can be part of a longer food name: "steak" is plain Steak.
  const partial = recipes
    .filter(recipe => normalize(recipe.name).includes(query))
    .sort((a, b) => a.name.length - b.name.length)[0];
  return partial ?? null;
}

export function hasQuickRecipe(foodName: string) {
  return findRecipe(foodName) !== null;
}

/** Find cookbook foods by name or by another word for the same food. */
export function searchCookbook(query: string): CookbookEntry[] {
  const text = normalize(query);
  if (!text) return [];
  return recipes
    .filter(recipe =>
      normalize(recipe.name).includes(text) ||
      recipe.aliases.some(aliasName => normalize(aliasName).includes(text))
    )
    .map(toEntry);
}

type AdjustOptions = {
  quantityType?: QuantityType;
  quantityValue?: string;
  foodState?: FoodState;
};

/**
 * Get a ready answer for a common food, with the time changed by the
 * amount and the state the user picked.
 */
export function getQuickRecipe(foodName: string, options: AdjustOptions = {}): QuickResult | null {
  const recipe = findRecipe(foodName);
  if (!recipe) return null;

  const state = options.foodState ?? 'fresh';
  let low = recipe.timeMin;
  let high = recipe.timeMax;
  let temp = recipe.tempC;
  const notes: string[] = [];

  if (state === 'frozen') {
    low *= 1.25;
    high *= 1.3;
    if (temp >= 190) temp -= 10;
    notes.push('From frozen, so no need to defrost.');
  } else if (state === 'chilled') {
    low *= 0.9;
    high *= 0.95;
    notes.push('Chilled food, so it cooks a little faster than frozen.');
  } else if (state === 'precooked') {
    low *= 0.7;
    high *= 0.8;
    notes.push('Pre-cooked, so heat it through only.');
  }

  const amount = parseFloat((options.quantityValue ?? '').replace(',', '.'));
  if (!isNaN(amount) && amount > 0) {
    if (options.quantityType === 'weight') {
      const layers = Math.ceil(amount / 500);
      if (layers > 1) {
        const factor = Math.min(1.6, 1 + 0.18 * (layers - 1));
        low *= factor;
        high *= factor;
        notes.push(`${amount} g is more than one layer, so it needs more time. Shake halfway.`);
      } else {
        notes.push(`${amount} g fits in one layer.`);
      }
    } else if (amount > 4) {
      const factor = Math.min(1.5, 1 + 0.12 * (amount - 4));
      low *= factor;
      high *= factor;
      notes.push(`${amount} pieces: use one layer, or cook in two batches.`);
    } else {
      notes.push(`${amount} pieces in one layer.`);
    }
  }

  const from = Math.max(1, Math.round(low));
  const to = Math.max(from, Math.round(high));
  const timeLabel = from === to ? `${from} min` : `${from}-${to} min`;

  return {
    foodName: recipe.name,
    cookingTimeMinutes: to,
    timeLabel,
    cookingTemperatureCelsius: String(temp),
    calorieEstimate: recipe.calories,
    menuSuggestions: recipe.sides,
    drinkSuggestion: recipe.drink,
    guidance: [recipe.guidance, ...notes].join(' '),
    identificationConfidence: 100,
    safeInternalTemperatureCelsius: recipe.safeTempC,
    source: 'cookbook',
    matchName: recipe.name,
  };
}
