/* THE MATERIALS LIBRARY. Data only: no code here. The 3D room reads it now, the house design (Stage 2) will read it later.

   A fact is a short list:  [text, basis, source]
     basis   'm' measured   a test, code table, price list, survey or record in the linked source says so
             'e' estimated  worked out from the linked source (a close relative, a calculation)
             'a' assumed    my own judgement, no source
     source  a key of SOURCES, or a list of keys. "not found" means I looked and found nothing I could trust.

   A material:
     id, name, local [[script, how it sounds, language, source]], place (key of PLACES), age 'old' | 'modern' | 'both',
     parts (keys of PARTS), suits (climates it does well in, keys of CLIMATES)
     where, when, today        facts
     looks, feel, ages         facts
     does   heat cold rain damp termites fire quake: [score 3 good, 2 fair, 1 poor, then the fact]
     values [[what, value with unit, basis, source]]
     cost   ['low' | 'medium' | 'high', fact...]   against the usual choice for the same job in its own country
     get    ['yes' | 'order' | 'substitute', fact...]   can it be had in Rawalpindi today
     joins, avoid              lists of facts: what it goes well with, what it must not be combined with
     check  true when a licensed engineer or architect must check its use
     look   how the 3D room draws it (sizes in mm, colours, surfaces). Not facts about the product, but true to size. */

const PLACES = { rawalpindi: 'Rawalpindi and Potohar', multan: 'South Punjab', usa: 'United States', europe: 'Europe' };
const PARTS = { foundation: 'Foundations', wall: 'Walls', roof: 'Roofs', floor: 'Floors', ceiling: 'Ceilings', opening: 'Doors and windows', plaster: 'Plaster and paint', insulation: 'Insulation and waterproofing', shade: 'Courtyard and shade', stairs: 'Stairs', boundary: 'Boundary walls', paving: 'Paving', decoration: 'Decoration' };
const CLIMATES = { dry: 'Hot and dry (Multan, Bahawalpur)', monsoon: 'Hot with monsoon (Rawalpindi)', cold: 'Cold and snow (Murree hills)', wet: 'Cool and rainy', coast: 'Salty sea air' };

const SOURCES = {
  mrs: ['Punjab Finance Department: Market Rate System, material prices, 1 Jul to 31 Dec 2026', 'https://finance.punjab.gov.pk/system/files/96_20260717114253.pdf'],
  mrsw: ['Punjab Finance Department: Market Rate System, finished work in Rawalpindi, Jul to Dec 2026', 'https://finance.punjab.gov.pk/system/files/432_20260716232029.pdf'],
  brickhouses: ['World Housing Encyclopedia, report 173: brick masonry in Pakistan', 'https://world-housing.net/wp-content/uploads/2024/09/record_173.pdf'],
  mudhouses: ['World Housing Encyclopedia, report 166: adobe houses in Pakistan', 'https://world-housing.net/wp-content/uploads/2024/09/record_166.pdf'],
  ems: ['European Macroseismic Scale 1998: how buildings stand up to earthquakes', 'https://media.gfz.de/gfz/sec26/resources/documents/PDF/EMS-98_Original_englisch.pdf'],
  zones: ['Building Code of Pakistan 2007: earthquake zones by district (copy at IISEE, Japan)', 'https://iisee.kenken.go.jp/net/seismic_design_code/pakistan/pakistan_table7.html'],
  a1: ['EU Decision 96/603/EC: materials that need no fire test (class A1)', 'https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:01996D0603-20030612'],
  ens: ['Eco-Niwas Samhita 2018 (Indian housing energy code): heat table of building materials', 'https://policy.asiapacificenergy.org/sites/default/files/Eco-Niwas%20Samhita%202018%20%28Energy%20Conservation%20Building%20Code%20for%20Residential%20Buildings%29.pdf'],
  sp41: ['Bureau of Indian Standards SP 41: heat handbook for buildings', 'https://law.resource.org/pub/in/bis/S03/is.sp.41.1987.pdf'],
  jersey: ['Government of Jersey, Building Bye-Laws, Document L1: heat table of building materials', 'https://www.gov.je/SiteCollectionDocuments/Planning%20and%20building/AD%20Part%20L1.pdf'],
  handbook: ['Giambruno and Pistidda, handbook for the Walled City of Multan, Politecnico di Milano (preview)', 'https://altralineaedizioni.it/wordpress/wp-content/uploads/2015/09/GIAMBRUNO-pakistan-anteprima.pdf'],
  bricktest: ['Tests on kiln bricks in Punjab, Sustainability 14 (2022) 6711', 'https://www.mdpi.com/2071-1050/14/11/6711'],
  rainpindi: ['World Meteorological Organization normals 1991 to 2020, Islamabad Airport (Chaklala)', 'https://www.ncei.noaa.gov/data/oceans/archive/arc0216/0253808/1.1/data/0-data/Region-2-WMO-Normals-9120/Pakistan/CSV/Islamabad_41571.csv'],
  rainmultan: ['World Meteorological Organization normals 1991 to 2020, Multan', 'https://www.ncei.noaa.gov/data/oceans/archive/arc0216/0253808/1.1/data/0-data/Region-2-WMO-Normals-9120/Pakistan/CSV/Multan_41675.csv'],
  zameen: ['Zameen.com: guide to terrazzo (chips) flooring in Pakistan', 'https://www.zameen.com/blog/terrazzo-flooring.html'],
  agglotech: ['Agglotech: data sheet for cement terrazzo', 'https://worktoplibrary.co.uk/wp-content/uploads/2023/01/Agglotech-terrazzo-marble-cement-Technical-Datasheet.pdf'],
  app: ['Associated Press of Pakistan, 13 Sep 2026: mud houses of South Punjab', 'https://www.app.com.pk/?p=1276434'],
  tribmud: ['The Express Tribune, 14 Sep 2026: mud houses fade into history', 'https://tribune.com.pk/story/2629183/mud-houses-fade-into-history'],
  rukn: ['UNESCO tentative list: tomb of Shah Rukn-e-Alam, Multan', 'https://whc.unesco.org/en/tentativelists/1884/'],
  met: ['Metropolitan Museum of Art: a Multan tile of the 18th century', 'https://www.metmuseum.org/en/perspectives/using-color-to-link-cultures'],
  kashiwiki: ['Wikipedia: Kashi Kari', 'https://en.wikipedia.org/wiki/Kashi_Kari'],
  tribkashi: ['The Express Tribune, 27 Apr 2026: Multan craft quarters', 'https://tribune.com.pk/story/2604979/old-neighbourhoods-reflect-vanishing-multan-craft'],
  cedar: ['Western Red Cedar Lumber Association: properties', 'https://realcedar.com/why-western-red-cedar/characteristics-properties-of-western-red-cedar'],
  cssb: ['Cedar Shake and Shingle Bureau: product catalogue', 'https://www.cedarbureau.org/cms-assets/documents/CSSB-product-catalogue-017.pdf'],
  nps19: ['US National Park Service, Preservation Brief 19: wooden shingle roofs', 'https://www.nps.gov/orgs/1739/upload/preservation-brief-19-wood-shingle-roofs.pdf'],
  nps30: ['US National Park Service, Preservation Brief 30: clay tile roofs', 'https://www.nps.gov/orgs/1739/upload/preservation-brief-30-clay-tile-roofs.pdf'],
  woodbook: ['US Forest Products Laboratory: Wood Handbook 2010', 'https://ww2.arb.ca.gov/sites/default/files/barcu/regact/2014/capandtradeprf14/usfswoodhandbook2010.pdf'],
  cypetile: ['CYPE price generator, Spain: pitched roof with curved clay tile (read 25 Dec 2026)', 'https://generadordeprecios.info/obra_nueva/Cubiertas/Inclinadas/Tejas/QTT210_Cubierta_inclinada_con_cobertura_de.html'],
  urbrick: ['Urdu Wikipedia: اینٹ (brick)', 'https://ur.wikipedia.org/wiki/اینٹ'],
  pnbbrick: ['Punjabi Wikipedia: اِٹ (brick)', 'https://pnb.wikipedia.org/wiki/اِٹ'],
  wiktkacha: ['Wiktionary: کچا (raw, unfired)', 'https://en.wiktionary.org/wiki/کچا'],
  wiktpakka: ['Wiktionary: پکا (cooked, fired)', 'https://en.wiktionary.org/wiki/پکا'],
};

const MATERIALS = [

  /* ---------------- Rawalpindi and Potohar ---------------- */
  {
    id: 'fired-brick', name: 'First-class fired brick', local: [['پکی اینٹ', 'pakki eent', 'Urdu', ['urbrick', 'wiktpakka']], ['اِٹ', 'itt', 'Punjabi', 'pnbbrick']],
    place: 'rawalpindi', age: 'both', parts: ['wall', 'boundary', 'foundation'], suits: ['dry', 'monsoon', 'cold', 'wet'],
    where: ['Walls of most houses in Punjab and the Potohar. Brick makes up 62% of all construction in Pakistan.', 'm', 'brickhouses'],
    when: ['This thick brick came with British building; Mughal and Sikh bricks were only 3 cm thick.', 'm', 'handbook'],
    today: ['Yes, it is the everyday wall material.', 'm', 'brickhouses'],
    looks: ['Red to orange, with a shallow hollow (frog) about 10 × 4 cm pressed into one face.', 'm', 'handbook'],
    feel: ['Dry, gritty, and still warm long after sunset.', 'a'],
    ages: ['Darkens slowly and well. Salty damp (kallar) crumbles it from the ground up; repairing such bricks is a standard job in the Punjab rate book.', 'm', 'mrsw'],
    does: {
      heat: [2, 'Heavy, so it warms up slowly, but a bare 9 inch wall still lets a lot of heat in by evening. Shade it or insulate it.', 'e', 'ens'],
      cold: [2, 'Keeps some room warmth, but it conducts too well to work without insulation in the hills.', 'e', 'ens'],
      rain: [2, 'Fine in normal rain. It drinks: 13% of its weight in one Punjab test, where the limit for severe weather is 17%.', 'm', 'bricktest'],
      damp: [1, 'Pulls water up from the ground. It needs a damp-proof course above the plinth.', 'e', 'handbook'],
      termites: [3, 'Nothing to eat in it, though termites can walk through cracks to reach timber.', 'a'],
      fire: [3, 'Does not burn. Fired clay is class A1 without testing.', 'm', 'a1'],
      quake: [1, 'Plain brick walls did extremely poorly in recent Pakistani earthquakes. On the European scale (A worst, F best) they are B; tied in with reinforced concrete they reach D.', 'm', ['brickhouses', 'ems']],
    },
    values: [['Size', '225 × 113 × 75 mm', 'm', 'brickhouses'], ['Strength of the wall, pressed', '2 to 6 MPa', 'm', 'brickhouses'], ['Lowest brick strength in the Pakistani code', '8 MPa', 'm', 'bricktest'], ['Heat flow (conductivity)', '0.74 to 0.98 W/mK at 1,600 to 1,920 kg/m³', 'm', 'ens']],
    cost: ['medium', 'Rs 15,750 for 1,000 bricks in Rawalpindi, Rs 13,100 in Multan (July to December 2026).', 'm', 'mrs'],
    get: ['yes', 'Yes, everywhere.', 'm', 'mrs'],
    joins: [['Reinforced concrete columns and bands that frame every wall', 'm', 'ems'], ['Lime or cement plaster, terrazzo and marble floors, deodar doors', 'a']],
    avoid: [['Salty or wet ground without a damp-proof course', 'e', 'mrsw'], ['A heavy concrete roof on thin walls that are not tied together', 'm', 'brickhouses']],
    check: true,
    look: { build: 'brickwall', unit: [225, 113, 75], joint: 10, frog: [100, 40, 10], bond: 'english', rake: 4, surf: { unit: { s: 'brick', k: { fold: .18, pit: .45 } }, joint: { s: 'mortar' } } },
  },
  {
    id: 'chips-terrazzo', name: 'Chips floor (terrazzo)', local: [['چپس کا فرش', 'chips ka farsh', 'Urdu', 'zameen']],
    place: 'rawalpindi', age: 'both', parts: ['floor', 'stairs'], suits: ['dry', 'monsoon', 'wet'],
    where: ['Floors, stairs and wall skirting of houses, schools and offices all over Pakistan.', 'm', 'zameen'],
    when: ['Common in the bungalows of the 1950s to 1980s, before ceramic tile took over.', 'a'],
    today: ['Yes. The 2026 Punjab rate book still prices it, cast in place or as tiles.', 'm', 'mrsw'],
    looks: ['Marble chips of several colours in white, grey or tinted cement, ground flat until each chip shows its cut face. Thin glass or marble strips divide it into panels.', 'm', 'mrsw'],
    feel: ['Cool, smooth and seamless under bare feet.', 'a'],
    ages: ['Lasts for decades and can be ground and polished again. Hairline cracks appear where the bed moves or stays damp.', 'm', 'zameen'],
    does: {
      heat: [3, 'Cool to walk on in summer, because dense stone draws heat out of your feet.', 'e', 'agglotech'],
      cold: [1, 'Cold in a Rawalpindi winter. Use rugs.', 'a'],
      rain: [2, 'Fine outdoors under a roof. Polished chips are slippery when wet, so leave verandah floors matt.', 'e', 'agglotech'],
      damp: [2, 'Damp from below cracks and stains it.', 'm', 'zameen'],
      termites: [3, 'Nothing to eat in it.', 'a'],
      fire: [3, 'Does not burn. Terrazzo is class A1 without testing.', 'm', 'a1'],
      quake: [2, 'It carries nothing. It cracks where the floor under it cracks.', 'a'],
    },
    values: [['Thickness', '40 mm: 34 mm concrete and 6 mm chips; the rate book uses 10 or 13 mm of chips', 'm', ['zameen', 'mrsw']], ['Density', '2,400 to 2,600 kg/m³ (factory slab)', 'm', 'agglotech'], ['Strength, pressed', '60 MPa or more (factory slab)', 'm', 'agglotech'], ['Water taken in', 'under 6.2% by volume (factory slab)', 'm', 'agglotech']],
    cost: ['medium', 'Rs 283 per square foot laid as terrazzo tiles; 12 × 12 × 1 inch tiles cost Rs 140 to 160 per square foot (Rawalpindi, July to December 2026).', 'm', ['mrsw', 'mrs']],
    get: ['yes', 'Yes. Marble chips, white cement and grinding are all in the Rawalpindi rate list. Good grinding teams are fewer than they were.', 'm', 'mrs'],
    joins: [['White lime walls, dark wood, brass strips, a marble or coloured chip border', 'a'], ['Dividing strips, which keep cracks short', 'e', 'mrsw']],
    avoid: [['Lemon, vinegar and acid cleaners: they eat marble and cement', 'a'], ['A bed that is still damp', 'm', 'zameen']],
    look: { build: 'castfloor', topping: 13, strip: 4, surf: { top: { s: 'terrazzo' }, band: { s: 'terrazzo', c: ['#6b3a30', '#e9e2d4', '#2f2b28', '#a85a45', '#d9c8a8', '#8c8478'] }, strip: { s: 'plain', c: ['#4d6a62'], k: { rough: .2 } }, bed: { s: 'concrete' }, hardcore: { s: 'concrete', c: ['#8f7a66', '#9c5b42', '#b19a80'], k: { grit: 1, hole: .8 } } } },
  },

  /* ---------------- South Punjab ---------------- */
  {
    id: 'mud-brick', name: 'Mud brick with straw plaster', local: [['کچی اینٹ', 'kachi eent', 'Urdu', ['urbrick', 'wiktkacha']], ['', 'gobri leeping (dung and mud coat)', 'Punjab rate book', 'mrsw']],
    place: 'multan', age: 'old', parts: ['wall', 'plaster', 'boundary'], suits: ['dry'],
    where: ['Village houses around Multan and Bahawalpur, with thick walls, timber beams and a mud roof.', 'm', ['app', 'tribmud']],
    when: ['For thousands of years. In the last three decades fired brick and concrete have replaced it.', 'e', 'tribmud'],
    today: ['Yes, but fewer every year. Adobe is about 15% of construction in Pakistan.', 'm', 'mudhouses'],
    looks: ['The colour of the field it came from, with glints of straw. Corners are round because hands shaped them.', 'e', 'app'],
    feel: ['Soft, dry and warm. It dusts off on your hand.', 'a'],
    ages: ['Rain wears it, so families coat walls and roof again before each monsoon. Left alone it goes back to soil.', 'm', 'app'],
    does: {
      heat: [3, 'Thick mud walls stay cooler in summer and warmer in winter, as families there report.', 'm', 'app'],
      cold: [2, 'Holds the heat of the day into the night, if the wall is thick.', 'e', 'sp41'],
      rain: [1, 'The weak point: rain and flood water wash it away. Multan gets 231 mm a year, Rawalpindi 1,261 mm.', 'm', ['mudhouses', 'rainmultan', 'rainpindi']],
      damp: [1, 'Goes soft when wet. It needs a fired-brick plinth and a wide roof edge.', 'm', 'mudhouses'],
      termites: [1, 'Termites cross it easily to reach straw and roof beams.', 'a'],
      fire: [3, 'Earth does not burn; the roof timber can.', 'a'],
      quake: [1, 'The most dangerous wall in an earthquake: class A, the worst on the European scale.', 'm', 'ems'],
    },
    values: [['Wall height', 'one storey, about 2.5 m', 'm', 'mudhouses'], ['Mix', '1 sand : 10 clay : 1 straw', 'm', 'mudhouses'], ['Density', '1,731 kg/m³', 'm', 'sp41'], ['Heat flow (conductivity)', '0.75 W/mK', 'm', 'sp41']],
    cost: ['low', 'Rs 2,525 for 1,000 sun-dried bricks, about a sixth of fired brick (Rawalpindi, July to December 2026).', 'm', 'mrs'],
    get: ['yes', 'Yes. Sun-dried brick, straw (bhoosa) and mud plaster are in the Rawalpindi rate list, but masons who do it well are rare in the city.', 'm', 'mrs'],
    joins: [['A fired-brick or stone plinth, and lime in the outer plaster', 'm', 'mudhouses'], ['A timber frame inside the wall, which makes it safer in earthquakes', 'm', 'ems'], ['Wide roof edges and shaded courtyards', 'a']],
    avoid: [['Cement plaster: it traps damp and falls off in sheets', 'a'], ['A heavy roof, or a second storey', 'm', 'ems']],
    check: true,
    look: { build: 'brickwall', unit: [230, 110, 75], joint: 18, bond: 'english', rake: 9, tilt: .02, v: .1, hue: .03, worn: { r: .012, wob: .005, chip: .006, wf: 11 }, coats: [{ t: 26, R: 60, wave: 12, wf: 3.6, hi: .97, lo: .10, at: .55, soft: 1.0 }], surf: { unit: { s: 'mud', c: ['#a28a6b', '#897154', '#b59c7c'], k: { straw: .5, crack: .35, hand: .6 } }, joint: { s: 'mud', c: ['#957d60', '#816b50', '#a88f70'], k: { straw: .4, crack: .1 } }, coat0: { s: 'mud', c: ['#b09676', '#96805f', '#c2aa88'], k: { straw: .85, crack: .5 } } } },
  },
  {
    id: 'multani-kashi', name: 'Multani blue tile (kashi)', local: [['کاشی کاری', 'kashi kari', 'Urdu', 'kashiwiki']],
    place: 'multan', age: 'old', parts: ['decoration', 'wall'], suits: ['dry', 'monsoon'],
    where: ['Shrines, mosques and fine houses of Multan, Uch Sharif and Sindh.', 'm', ['rukn', 'kashiwiki']],
    when: ['Since the 13th century: the tomb of Bahauddin Zakariya (about 1262) is often called the first glazed-tile monument here.', 'm', 'kashiwiki'],
    today: ['Yes, by a few families. The tile makers’ quarter outside Daulat Gate has shrunk.', 'm', 'tribkashi'],
    looks: ['White glaze over the whole tile, then cobalt blue and turquoise drawing under a clear shine. Old wall tiles are also moulded in relief.', 'm', ['met', 'rukn']],
    feel: ['Glassy and cool, with brush strokes you can just feel.', 'a'],
    ages: ['The colours hold for centuries. The glaze crazes finely, and chips show the red clay.', 'a'],
    does: {
      heat: [2, 'Too thin to stop heat. The pale glaze throws some sun back.', 'a'],
      cold: [2, 'No effect on warmth. Hard frost can lift the glaze.', 'a'],
      rain: [3, 'Rain runs off glaze and washes it clean, as long as the joints are full.', 'a'],
      damp: [1, 'Salt coming through the wall pushes glaze off from behind.', 'a'],
      termites: [3, 'Nothing to eat in it.', 'a'],
      fire: [3, 'Does not burn. Ceramic is class A1 without testing.', 'm', 'a1'],
      quake: [2, 'Carries nothing, but loose tiles fall. Fix panels well above doors and paths.', 'a'],
    },
    values: [['One 18th-century tile', '368 × 260 × 51 mm', 'm', 'met'], ['Strength', 'not found', 'a'], ['Heat flow (conductivity)', '1.3 W/mK at 2,300 kg/m³ (ceramic tile in general)', 'm', 'jersey']],
    cost: ['high', 'Rs 860 per square foot for ⅜ inch Multani tile, Rs 1,263 laid (Rawalpindi, July to December 2026).', 'm', ['mrs', 'mrsw']],
    get: ['yes', 'Yes. It is in the Rawalpindi rate list, and Multan workshops send tiles by road.', 'm', 'mrs'],
    joins: [['Plain fired brick, white lime plaster, dark carved wood', 'm', 'rukn'], ['Small areas: a doorway, a fountain, a prayer corner', 'a']],
    avoid: [['Damp or salty walls', 'a'], ['Busy marble or patterned tile next to it', 'a']],
    look: { build: 'tilepanel', unit: [200, 200, 10], joint: 2, surf: { glaze: { s: 'glaze', pat: 'kashi' }, border: { s: 'glaze', pat: 'kashiBorder' }, body: { s: 'clay', k: { moss: 0, soot: 0 } } } },
  },

  /* ---------------- United States ---------------- */
  {
    id: 'cedar-shingle', name: 'Cedar shingles', local: [],
    place: 'usa', age: 'both', parts: ['wall', 'roof'], suits: ['cold', 'wet', 'coast'],
    where: ['Walls and roofs of the New England coast and the Pacific Northwest.', 'e', 'nps19'],
    when: ['Split by hand in colonial times, sawn by steam mills from the early 1800s.', 'm', 'nps19'],
    today: ['Yes, a standard product with its own grading body.', 'm', 'cssb'],
    looks: ['Small tapered boards, honey to rose brown when new. No two are the same width.', 'm', 'cssb'],
    feel: ['Very light, dry and faintly rough, with a sweet smell.', 'a'],
    ages: ['Turns silver grey in sun and salt air. Roofs have lasted over 60 years, but 15 to 30 is realistic for most new ones.', 'm', 'nps19'],
    does: {
      heat: [2, 'Light wood insulates a little and stores no heat. The layer under it does the real work.', 'm', 'cedar'],
      cold: [2, 'Used all over cold New England, over an insulated wall.', 'e', 'nps19'],
      rain: [3, 'Sheds rain in two or three layers. Roofs need a slope of 3:12 or more.', 'm', 'cssb'],
      damp: [2, 'The heartwood resists decay, but shade, moss and trapped damp shorten its life.', 'm', ['woodbook', 'nps19']],
      termites: [2, 'Better than pine, not proof. In Punjab keep it well clear of the ground.', 'a'],
      fire: [1, 'It burns: flame spread 45. Roofs in fire areas need factory-treated shingles.', 'm', ['cedar', 'cssb']],
      quake: [3, 'Very light. A well-built timber house is class D to E, among the safer types.', 'm', 'ems'],
    },
    values: [['Length', '406 mm (16 inch), five butts measure 51 mm', 'm', 'cssb'], ['Most that may show on a wall', '178 mm, single layer', 'm', 'cssb'], ['Weight', 'about 340 kg/m³ dry (21 lb/ft³)', 'm', 'cedar'], ['Heat flow (conductivity)', '0.107 W/mK (0.74 BTU·in/ft²·h·°F)', 'm', 'cedar']],
    cost: ['high', 'Price: not found.', 'a'],
    get: ['substitute', 'No. Nearest local wood is deodar, a true cedar from our northern hills: Rs 10,200 per cubic foot for first quality.', 'm', 'mrs'],
    joins: [['A light timber frame with an air gap behind the shingles', 'e', 'nps19'], ['White painted trim, stone base', 'a']],
    avoid: [['Direct contact with soil or wet masonry', 'e', 'nps19'], ['Plain steel nails: cedar turns them black and eats them', 'a'], ['Dry hillsides with wildfire', 'e', 'cedar']],
    look: { build: 'shingles', length: 406, exposure: 127, butt: 10.2, tip: 2.5, surf: { old: { s: 'wood', c: ['#9c7455', '#6f4a34', '#b48d69', '#a19c93'], k: { ring: 3, wave: .22, knot: 0, grey: .92, saw: .6 } }, unit: { s: 'wood', c: ['#b08163', '#885840', '#c9a183', '#908c85'], k: { ring: 3, wave: .22, knot: 0, saw: .7 }, px: 2 }, stud: { s: 'wood', c: ['#d6b684', '#b08a56', '#e4cba0'], k: { knot: .6 } } } },
  },

  /* ---------------- Europe ---------------- */
  {
    id: 'canal-tile', name: 'Half-round clay roof tile', local: [['کھپریل', 'khaprail (roof tile)', 'Punjab rate book', 'mrs'], ['', 'teja curva', 'Spanish', 'cypetile']],
    place: 'europe', age: 'both', parts: ['roof'], suits: ['dry', 'monsoon', 'coast'],
    where: ['Low roofs around the Mediterranean: Spain, southern France, Italy, Greece.', 'e', 'cypetile'],
    when: ['Clay roof tiles were used by the Egyptians, Greeks and Romans.', 'm', 'nps30'],
    today: ['Yes, made to a European standard (EN 1304).', 'm', 'cypetile'],
    looks: ['Rows of half pipes in red, pink and straw. Channels lie below, covers on top.', 'm', 'nps30'],
    feel: ['Rough, warm and dry, and it rings when tapped.', 'a'],
    ages: ['Gathers lichen and soot and looks better for it. Clay tile roofs last about 100 years.', 'm', 'nps30'],
    does: {
      heat: [3, 'Shades the roof, and air moves in the hollows under it.', 'a'],
      cold: [2, 'Snow and frost suit slate better. Use only frost-tested tile in Murree.', 'a'],
      rain: [3, 'Sheds rain on slopes of about 30%. Lay a waterproof sheet below for monsoon storms.', 'e', 'cypetile'],
      damp: [2, 'Dries fast if air can move under it.', 'a'],
      termites: [3, 'Clay is safe. The rafters are not.', 'a'],
      fire: [3, 'Valued for centuries because it does not burn. Fired clay is class A1.', 'm', ['nps30', 'a1']],
      quake: [2, 'Heavy, and it needs a strong frame. Tie the edge tiles down, or they fall.', 'm', 'nps30'],
    },
    values: [['Size', '400 × 190 × 160 mm', 'm', 'cypetile'], ['Tiles per square metre', 'about 31', 'm', 'cypetile'], ['Heat flow (conductivity)', '1.0 W/mK at 2,000 kg/m³', 'm', 'jersey']],
    cost: ['medium', '92.33 euros per square metre for a finished tiled roof in Spain (read December 2026). In Rawalpindi one 9 × 15 inch khaprail tile costs Rs 70.', 'm', ['cypetile', 'mrs']],
    get: ['yes', 'Yes, as local khaprail in similar shapes.', 'm', 'mrs'],
    joins: [['Timber rafters with boards, white lime walls, deep eaves', 'a'], ['An insulated concrete roof below, with the tile as sunshade', 'a']],
    avoid: [['Flat roofs: water runs back under the tiles', 'e', 'cypetile'], ['Thin walls that cannot carry its weight', 'm', 'nps30']],
    check: true,
    look: { build: 'canal', unit: [400, 190, 150], thick: 13, pitch: 17, gauge: 270, centres: 215, surf: { unit: { s: 'clay', c: ['#bd7350', '#d8a57d', '#94503a'], k: { moss: .5, soot: .4 } } } },
  },
];

if (typeof module !== 'undefined') module.exports = { PLACES, PARTS, CLIMATES, SOURCES, MATERIALS };
