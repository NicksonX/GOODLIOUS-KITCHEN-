# Image sources

Every photo on the site is listed here and in `src/config/image-sources.json` (the file the site and the download script read).

All current photos are **licensed stock images used for illustration**. They are not photos of Goodlicious food or events, and the site labels each one "Illustrative photo". Replace them with your own photos as soon as you have them.

## Getting the files

The photos are not hotlinked. They are downloaded once and served from `public/images/stock`:

```bash
npm run images          # download missing photos (also runs automatically before `npm run dev`)
npm run images -- --force
```

Commit the downloaded files so production builds don't depend on Unsplash or Pexels being reachable. If a photo is missing, the site shows a branded placeholder instead of a broken image.

## Register

Download date: the day you run `npm run images`. License pages were checked on 2026-12-09.

| File | Shows | Source | Photographer | License | Checked |
|---|---|---|---|---|---|
| `buffet-service-enugu.jpg` | Caterers in white jackets serving food from a buffet line at an event in Enugu | [Pexels](https://www.pexels.com/photo/banquet-buffet-in-enugu-nigeria-28736731/) | [Prosper Buka](https://www.pexels.com/@prosper-buka-1289782307/) | [Pexels License](https://www.pexels.com/license/) | 2026-12-09 |
| `buffet-plantain-skewers-abuja.jpg` | Chafing dishes of fried plantain and grilled skewers on a buffet in Abuja | [Pexels](https://www.pexels.com/photo/delicious-african-plantain-and-skewers-buffet-36458103/) | [Ndagi Idris](https://www.pexels.com/@ndagi-idris-2159907004/) | [Pexels License](https://www.pexels.com/license/) | 2026-12-09 |
| `jollof-pot-jos.jpg` | A large cast pot full of jollof rice cooked outdoors in Jos | [Pexels](https://www.pexels.com/photo/traditional-jollof-rice-cooking-in-nigerian-setting-36707708/) | [Jagaba Denis](https://www.pexels.com/@jagaba/) | [Pexels License](https://www.pexels.com/license/) | 2026-12-09 |
| `fried-snacks-platter.jpg` | Fried snacks served in small red cups with lemon wedges | [Pexels](https://www.pexels.com/photo/gourmet-fried-snacks-platter-with-lemons-37648029/) | [Tochukwu Ekeh](https://www.pexels.com/@tochukwu-ekeh-2149052634/) | [Pexels License](https://www.pexels.com/license/) | 2026-12-09 |
| `akara-pap-breakfast.jpg` | Akara with a bowl of pap and slices of bread | [Pexels](https://www.pexels.com/photo/delicious-nigerian-breakfast-with-akara-and-pap-37624176/) | [Tochukwu Ekeh](https://www.pexels.com/@tochukwu-ekeh-2149052634/) | [Pexels License](https://www.pexels.com/license/) | 2026-12-09 |
| `dessert-buffet.jpg` | A long buffet table set with pastries, platters and serving stands | [Pexels](https://www.pexels.com/photo/elegant-dessert-buffet-with-assorted-pastries-39660402/) | [Musinga Pictures](https://www.pexels.com/@musingapictures/) | [Pexels License](https://www.pexels.com/license/) | 2026-12-09 |
| `jollof-grilled-fish.jpg` | Jollof rice in a white dish with grilled fish, skewers and fresh tomatoes | [Unsplash](https://unsplash.com/photos/jollof-rice-with-grilled-fish-dinner-PqG32DYCTM8) | [Keesha's Kitchen](https://unsplash.com/@keeshasskitchen) | [Unsplash License](https://unsplash.com/license) | 2026-12-09 |
| `egusi-soup-bowl.jpg` | Hands holding a bowl of egusi soup with assorted meat | [Unsplash](https://unsplash.com/photos/hands-holding-a-bowl-of-egusi-soup-with-assorted-meats-0A03YQqU4CU) | [Tosan Dudun](https://unsplash.com/@babadudu19) | [Unsplash License](https://unsplash.com/license) | 2026-12-09 |
| `west-african-table-spread.jpg` | A table covered with bowls of West African dishes, rice and vegetables | [Unsplash](https://unsplash.com/photos/a-table-full-of-food-eaSIzdS8pv0) | [Keesha's Kitchen](https://unsplash.com/@keeshasskitchen) | [Unsplash License](https://unsplash.com/license) | 2026-12-09 |
| `puff-puff.jpg` | Golden puff-puff on a plate with mint leaves | [Unsplash](https://unsplash.com/photos/a-plate-of-food-Yn065HfaXnE) | [Keesha's Kitchen](https://unsplash.com/@keeshasskitchen) | [Unsplash License](https://unsplash.com/license) | 2026-12-09 |
| `jollof-chicken-skewers.jpg` | Jollof rice topped with chicken skewers in a white serving dish | [Unsplash](https://unsplash.com/photos/a-bowl-of-food-woC24wGXsQ8) | [Keesha's Kitchen](https://unsplash.com/@keeshasskitchen) | [Unsplash License](https://unsplash.com/license) | 2026-12-09 |
| `rice-bowl-yellow.jpg` | A hand holding out a black bowl of rice against a yellow background | [Unsplash](https://unsplash.com/photos/person-holding-black-ceramic-bowl-with-rice-Qtd5z7g4thc) | [Pixzolo Photography](https://unsplash.com/@pixzolo) | [Unsplash License](https://unsplash.com/license) | 2026-12-09 |
| `fried-rice-chicken.jpg` | Fried rice with fried chicken and mixed vegetables on a white plate | [Pexels](https://www.pexels.com/photo/delicious-fried-rice-with-chicken-and-vegetables-40262815/) | [Mohammad Fahim](https://www.pexels.com/@discountedchef/) | [Pexels License](https://www.pexels.com/license/) | 2026-12-09 |
| `fried-rice-grilled-chicken.jpg` | Fried rice with a grilled chicken leg and vegetables | [Pexels](https://www.pexels.com/photo/delicious-grilled-chicken-with-fried-rice-40262783/) | [Mohammad Fahim](https://www.pexels.com/@discountedchef/) | [Pexels License](https://www.pexels.com/license/) | 2026-12-09 |
| `jollof-grilled-chicken.jpg` | Jollof rice with grilled chicken and sautéed vegetables on a white plate | [Pexels](https://www.pexels.com/photo/grilled-chicken-with-jollof-rice-and-vegetables-40262791/) | [Mohammad Fahim](https://www.pexels.com/@discountedchef/) | [Pexels License](https://www.pexels.com/license/) | 2026-12-09 |
| `jollof-abuja.jpg` | Jollof rice and chicken served at a café table in Abuja | [Pexels](https://www.pexels.com/photo/jollof-rice-and-chicken-meal-in-abuja-cafe-setting-37538487/) | [Harrun Muhammad](https://www.pexels.com/@harrun-muhammad-116282236/) | [Pexels License](https://www.pexels.com/license/) | 2026-12-09 |
| `rice-fish-skewers.jpg` | Rice topped with fish and vegetable skewers on a serving dish | [Pexels](https://www.pexels.com/photo/rice-with-fish-and-vegetables-on-a-serving-dish-13915043/) | [Keesha's Kitchen](https://www.pexels.com/@keesha-s-kitchen-22731136/) | [Pexels License](https://www.pexels.com/license/) | 2026-12-09 |
| `egusi-red-bowl.jpg` | Egusi soup in a red bowl | [Pexels](https://www.pexels.com/photo/spicy-nigerian-egusi-soup-in-red-bowl-35490114/) | [Tim Yisa](https://www.pexels.com/@tim-yisa-1040794498/) | [Pexels License](https://www.pexels.com/license/) | 2026-12-09 |
| `fish-stew-efo.jpg` | Red pepper stew with fish served over cooked spinach | [Pexels](https://www.pexels.com/photo/authentic-african-stew-with-spinach-and-meat-37648017/) | [Tochukwu Ekeh](https://www.pexels.com/@tochukwu-ekeh-2149052634/) | [Pexels License](https://www.pexels.com/license/) | 2026-12-09 |
| `rice-greens.jpg` | Rice and beans with cooked greens in a bowl | [Pexels](https://www.pexels.com/photo/delicious-african-meal-with-rice-and-greens-36825575/) | [Elizabeth Ntalalai](https://www.pexels.com/@elizabeth-ntalalai-875281533/) | [Pexels License](https://www.pexels.com/license/) | 2026-12-09 |
| `suya-vendor.jpg` | A suya seller with skewers of spiced grilled meat in Kaduna | [Pexels](https://www.pexels.com/photo/street-vendor-selling-suya-in-kaduna-nigeria-36323856/) | [Edris Ibraheem](https://www.pexels.com/@edris-ibraheem-1697115432/) | [Pexels License](https://www.pexels.com/license/) | 2026-12-09 |
| `suya-grill.jpg` | Skewers of meat grilling over hot coals in Jos | [Pexels](https://www.pexels.com/photo/street-vendor-grilling-skewered-meat-outdoors-35610087/) | [HisArt Studios](https://www.pexels.com/@hanielyaks/) | [Pexels License](https://www.pexels.com/license/) | 2026-12-09 |
| `chicken-chips-box.jpg` | Fried chicken with plantain and chips in a takeaway box | [Pexels](https://www.pexels.com/photo/delicious-fried-chicken-with-plantains-and-fries-in-a-box-37324427/) | [Tochukwu Ekeh](https://www.pexels.com/@tochukwu-ekeh-2149052634/) | [Pexels License](https://www.pexels.com/license/) | 2026-12-09 |
| `dodo.jpg` | Golden fried plantain slices on a plate | [Pexels](https://www.pexels.com/photo/cooked-banana-on-the-plate-12362305/) | [SC Studio](https://www.pexels.com/@santaclarastudio/) | [Pexels License](https://www.pexels.com/license/) | 2026-12-09 |
| `boli-groundnut.jpg` | Roasted plantain with groundnuts in a bowl | [Pexels](https://www.pexels.com/photo/fried-plantains-with-peanuts-in-a-bowl-35136066/) | [Ophelia Acquah](https://www.pexels.com/@ghanawithophelia/) | [Pexels License](https://www.pexels.com/license/) | 2026-12-09 |
| `akara-pap-bowl.jpg` | Akara with a bowl of pap and bread | [Pexels](https://www.pexels.com/photo/delicious-nigerian-breakfast-with-akara-and-pap-37624176/) | [Tochukwu Ekeh](https://www.pexels.com/@tochukwu-ekeh-2149052634/) | [Pexels License](https://www.pexels.com/license/) | 2026-12-09 |
| `akara-box.jpg` | A breakfast box of akara, bread and pap | [Pexels](https://www.pexels.com/photo/delicious-traditional-breakfast-box-with-akara-37324432/) | [Tochukwu Ekeh](https://www.pexels.com/@tochukwu-ekeh-2149052634/) | [Pexels License](https://www.pexels.com/license/) | 2026-12-09 |
| `puff-puff-bowl.jpg` | Puff-puff piled in a white bowl | [Pexels](https://www.pexels.com/photo/close-up-shot-of-delicious-puff-puff-on-white-ceramic-bowl-13915068/) | [Keesha's Kitchen](https://www.pexels.com/@keesha-s-kitchen-22731136/) | [Pexels License](https://www.pexels.com/license/) | 2026-12-09 |
| `chin-chin.jpg` | Crunchy Nigerian chin chin in a dish | [Pexels](https://www.pexels.com/photo/nigerian-chin-chin-13988870/) | [Keesha's Kitchen](https://www.pexels.com/@keesha-s-kitchen-22731136/) | [Pexels License](https://www.pexels.com/license/) | 2026-12-09 |
| `zobo-bottle.jpg` | A chilled bottle of zobo on a wooden table | [Pexels](https://www.pexels.com/photo/refreshing-zobo-drink-in-bottle-on-wooden-table-38644453/) | [Tochukwu Ekeh](https://www.pexels.com/@tochukwu-ekeh-2149052634/) | [Pexels License](https://www.pexels.com/license/) | 2026-12-09 |
| `chapman-glass.jpg` | A tall red drink with ice and a lime wedge | [Pexels](https://www.pexels.com/photo/refreshing-hibiscus-drink-with-lime-garnish-36630822/) | [Mohamed Olwy](https://www.pexels.com/@mohamed9380/) | [Pexels License](https://www.pexels.com/license/) | 2026-12-09 |
| `peppered-chicken.jpg` | Fried chicken drumsticks with red peppers | [Pexels](https://www.pexels.com/photo/appetizing-fried-chicken-with-bell-peppers-36009494/) | [Milton Das](https://www.pexels.com/@miltonphotography/) | [Pexels License](https://www.pexels.com/license/) | 2026-12-09 |
| `chicken-wings.jpg` | Crispy fried chicken wings on a plate | [Pexels](https://www.pexels.com/photo/delicious-crispy-fried-chicken-wings-on-plate-32067295/) | [Miro Vrlik](https://www.pexels.com/@miro-vrlik-2651115/) | [Pexels License](https://www.pexels.com/license/) | 2026-12-09 |
| `spicy-wings.jpg` | Spicy glazed chicken wings on a wooden platter | [Pexels](https://www.pexels.com/photo/delicious-spicy-chicken-wings-on-wooden-platter-38366578/) | [César O'neill](https://www.pexels.com/@cesar-o-neill-26650613/) | [Pexels License](https://www.pexels.com/license/) | 2026-12-09 |
| `jollof-spaghetti.jpg` | Spaghetti cooked in tomato sauce in a bowl | [Pexels](https://www.pexels.com/photo/delicious-spaghetti-in-tomato-sauce-on-wooden-tray-32632536/) | [Nour Alhoda](https://www.pexels.com/@nour-alhoda-2151678059/) | [Pexels License](https://www.pexels.com/license/) | 2026-12-09 |
| `stir-fry-spaghetti.jpg` | Spaghetti with tomato and a side salad | [Pexels](https://www.pexels.com/photo/delicious-spaghetti-with-tomato-and-cheese-meal-28866447/) | [Videas](https://www.pexels.com/@videas-1380992400/) | [Pexels License](https://www.pexels.com/license/) | 2026-12-09 |
| `meat-pie.jpg` | A golden baked meat pie | [Pexels](https://www.pexels.com/photo/baked-meat-pie-7368052/) | [Christina Voinova](https://www.pexels.com/@christina-voinova-42707474/) | [Pexels License](https://www.pexels.com/license/) | 2026-12-09 |
| `shawarma.jpg` | A chicken shawarma wrap cut open | [Pexels](https://www.pexels.com/photo/close-up-of-delicious-chicken-shawarma-wrap-29306505/) | [Nano Erdozain](https://www.pexels.com/@nano-erdozain-120534369/) | [Pexels License](https://www.pexels.com/license/) | 2026-12-09 |
| `chef-buffet.jpg` | A chef serving Nigerian dishes at an event buffet | [Pexels](https://www.pexels.com/photo/chef-serving-delicious-nigerian-cuisine-at-event-buffet-28736727/) | [Prosper Buka](https://www.pexels.com/@prosper-buka-1289782307/) | [Pexels License](https://www.pexels.com/license/) | 2026-12-09 |
| `grill-master.jpg` | A man grilling meat outdoors in Abuja | [Pexels](https://www.pexels.com/photo/man-grilling-meat-outdoors-in-nigeria-39681450/) | [Sanusi Jabir](https://www.pexels.com/@sanusi-jabir-1478107489/) | [Pexels License](https://www.pexels.com/license/) | 2026-12-09 |
| `finger-foods.jpg` | A spread of finger foods at an outdoor gathering | [Pexels](https://www.pexels.com/photo/delicious-variety-of-finger-foods-at-outdoor-gathering-39303846/) | [Thato Moiketsi](https://www.pexels.com/@thato-moiketsi-909645793/) | [Pexels License](https://www.pexels.com/license/) | 2026-12-09 |
| `coconut-rice-chicken.jpg` | Fried chicken on golden yellow rice | [Unsplash](https://unsplash.com/photos/fried-chicken-on-yellow-rice-77ItGP98s6g) | [Dr Muhammad Amer](https://unsplash.com/@drxyz) | [Unsplash License](https://unsplash.com/license) | 2026-12-09 |
| `fried-rice-plate.jpg` | A mound of fried rice with peas and carrots | [Unsplash](https://unsplash.com/photos/fried-rice-with-peas-and-carrots-rQX9eVpSFz8) | [Christopher Alvarenga](https://unsplash.com/@krizphoto) | [Unsplash License](https://unsplash.com/license) | 2026-12-09 |
| `jollof-beef-egg.jpg` | Red rice with fried beef and a boiled egg | [Unsplash](https://unsplash.com/photos/rice-and-fried-meat-with-egg-in-plate-szQFiGZH8wU) | [Kevin kevin](https://unsplash.com/@0x00kevin) | [Unsplash License](https://unsplash.com/license) | 2026-12-09 |
| `rice-beans-combo.jpg` | A plate of rice, beans, meat and plantain | [Unsplash](https://unsplash.com/photos/a-plate-of-food-that-includes-meat-rice-and-beans-K7HWtKAHDfc) | [Gourmet Lenz](https://unsplash.com/@gourmetlenz) | [Unsplash License](https://unsplash.com/license) | 2026-12-09 |
| `clay-pot-buffet.jpg` | Stews served in clay pots along a buffet | [Unsplash](https://unsplash.com/photos/various-dishes-served-in-clay-pots-at-a-buffet-XtpTOFopCks) | [Hakan Çınar](https://unsplash.com/@altimod) | [Unsplash License](https://unsplash.com/license) | 2026-12-09 |
| `plantain-chafing.jpg` | Fried plantain in two steel chafing dishes | [Unsplash](https://unsplash.com/photos/fried-plantain-slices-in-catering-dishes-qoxK2LBKmIs) | [Valdhy Mbemba](https://unsplash.com/@valdhy_mbemba) | [Unsplash License](https://unsplash.com/license) | 2026-12-09 |
| `grilled-fish-dodo.jpg` | Grilled fish with fried plantain, red onions and lime | [Unsplash](https://unsplash.com/photos/grilled-fish-with-fried-plantains-red-onions-and-lime-a5MP_o7xy54) | [Emmanuel M](https://unsplash.com/@e4xtream) | [Unsplash License](https://unsplash.com/license) | 2026-12-09 |
| `small-chops-tray.jpg` | A tray of fried samosas and breaded chicken | [Unsplash](https://unsplash.com/photos/fried-samosas-and-chicken-on-tray-h170DvOvc7g) | [Noor Alhuda Massalha](https://unsplash.com/@noorhmassa) | [Unsplash License](https://unsplash.com/license) | 2026-12-09 |
| `goat-pepper-soup.jpg` | A hearty stew with chunks of meat and red chilli | [Unsplash](https://unsplash.com/photos/hearty-stew-with-chunks-of-meat-and-red-chili-peppers-a-p0M2ZTlj0) | [Kalindu Waranga](https://unsplash.com/@kalindu0waranga) | [Unsplash License](https://unsplash.com/license) | 2026-12-09 |
| `catfish-pepper-soup.jpg` | A bowl of spicy broth with meat and vegetables | [Unsplash](https://unsplash.com/photos/a-bowl-of-soup-with-meat-and-vegetables-BjwyQBPehvg) | [satria setiawan](https://unsplash.com/@satriaesetiawan) | [Unsplash License](https://unsplash.com/license) | 2026-12-09 |
| `efo-fufu.jpg` | Efo riro with a mound of swallow | [Unsplash](https://unsplash.com/photos/white-ceramic-bowl-with-green-vegetable-dish-kn_ANxnwCQ0) | [Femoree](https://unsplash.com/@femoree) | [Unsplash License](https://unsplash.com/license) | 2026-12-09 |
| `takeaway-pack.jpg` | Fried rice in a takeaway pack | [Unsplash](https://unsplash.com/photos/a-plastic-container-with-food-in-it-K5HSd7U8tRo) | [Abraham Owunna](https://unsplash.com/@famedia) | [Unsplash License](https://unsplash.com/license) | 2026-12-09 |
| `party-rice-tray.jpg` | A large tray of red party rice | [Unsplash](https://unsplash.com/photos/a-tray-of-food-u8oFTbtcTQM) | [Umair Ali Asad](https://unsplash.com/@umairaliasad) | [Unsplash License](https://unsplash.com/license) | 2026-12-09 |
| `jollof-chicken-leg.jpg` | Red rice with a grilled chicken leg and stir-fried vegetables | [Unsplash](https://unsplash.com/photos/grilled-chicken-leg-with-rice-and-stir-fried-vegetables-pvqcYluq7UI) | [Mohammad Fahim](https://unsplash.com/@dischef) | [Unsplash License](https://unsplash.com/license) | 2026-12-09 |
| `asun.jpg` | Peppery chopped meat on a steel tray | [Unsplash](https://unsplash.com/photos/brown-and-green-food-on-gray-tray-hEMOwugpjJk) | [Dr Muhammad Amer](https://unsplash.com/@drxyz) | [Unsplash License](https://unsplash.com/license) | 2026-12-09 |
| `peppered-beef.jpg` | Spicy beef with onions and peppers on a steel tray | [Unsplash](https://unsplash.com/photos/cooked-food-on-stainless-steel-tray-7a--Ad6mkNE) | [Dolores Preciado](https://unsplash.com/@dolorespreciado) | [Unsplash License](https://unsplash.com/license) | 2026-12-09 |
| `orange-juice.jpg` | Two bottles of orange juice on a green background | [Unsplash](https://unsplash.com/photos/two-plastic-bottles-of-orange-juice-against-a-green-background-AOBkFsiw8JI) | [ghassen dami](https://unsplash.com/@gus66) | [Unsplash License](https://unsplash.com/license) | 2026-12-09 |
| `fruit-punch.jpg` | Two tropical fruit drinks with garnishes | [Unsplash](https://unsplash.com/photos/two-colorful-tropical-drinks-with-fruit-garnishes-on-a-table-hFT--qRwtOI) | [Nellie Adamyan](https://unsplash.com/@nellie_adamyan) | [Unsplash License](https://unsplash.com/license) | 2026-12-09 |

59 photos. Where each one appears is in the `use` field of `src/config/image-sources.json`; the live list is at `/credits`.

## License notes (checked 2026-12-09)

- **Unsplash License** (https://unsplash.com/license): free for commercial and non-commercial use, no permission needed, attribution appreciated. Not allowed: selling unaltered copies, or compiling photos to build a competing image service.
- **Pexels License** (https://www.pexels.com/license/): free to use, attribution not required. Not allowed: implying that people or brands in a photo endorse you, using trademarks in photos, or redistributing photos as a stock collection.
- Credits are shown on `/credits` and linked from the footer.
- Some photos show people. Use them only as general mood, never as "our team" or "our customers".
- One photo (`west-african-table-spread.jpg`) is described by its photographer as Senegalese yassa chicken. It is used only as a general West African table, not as a Goodlicious dish.

## Replacing a photo with your own

1. Put the file in `public/images/` (JPG or WebP, about 1800 px wide).
2. Update its entry in `src/config/image-sources.json`: change `file`, set `"stock": false`, and update `alt`.
3. Remove `download` or leave it; the script skips files that already exist.

Owner-uploaded menu photos go through **/admin/menu** and are stored in Supabase Storage instead.
