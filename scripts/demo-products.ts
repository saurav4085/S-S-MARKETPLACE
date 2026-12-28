import type { categories } from '../shared/catalog';

type DemoProduct = {
  number: number;
  studio: 0 | 1;
  gallery: string;
  originalPhoto?: string;
  name: string;
  category: typeof categories[number];
  wood: string;
  materials: string;
  dimensions: string;
  basePrice: number;
  buildDays: number;
  description: string;
};

// Numbers are permanent. Orders and reviews refer to the UUID derived from each number.
export const demoProducts: DemoProduct[] = [
  {
    number: 1, studio: 0, gallery: 'aster', originalPhoto: 'chair.jpg',
    name: 'Aster Lounge Chair', category: 'Chairs', wood: 'Solid oak',
    materials: 'Woven cane sides, linen cushions and hand-rubbed oil',
    dimensions: '68 × 72 × 79 cm', basePrice: 1250000, buildDays: 14,
    description: 'A softly curved oak frame with a generous seat. A quiet spot for slow mornings and the last chapter of a good book.'
  },
  {
    number: 2, studio: 0, gallery: 'mila', originalPhoto: 'table.jpg',
    name: 'Mila Side Table', category: 'Tables', wood: 'Natural oak',
    materials: 'Clear hardwax oil and felt feet',
    dimensions: '48 × 48 × 50 cm', basePrice: 650000, buildDays: 10,
    description: 'A compact solid-wood side table with a soft, rounded edge and a natural finish that brings out the grain.'
  },
  {
    number: 3, studio: 1, gallery: 'forma', originalPhoto: 'storage.jpg',
    name: 'Forma Sideboard', category: 'Storage', wood: 'Oak veneer',
    materials: 'Birch plywood, oak edging and concealed hinges',
    dimensions: '140 × 42 × 76 cm', basePrice: 2300000, buildDays: 21,
    description: 'Clean lines and enclosed storage for everyday things. Its generous top makes room for a lamp, ceramics and a favourite print.'
  },
  {
    number: 4, studio: 1, gallery: 'sol', originalPhoto: 'bed.jpg',
    name: 'Sol Platform Bed', category: 'Beds', wood: 'Solid ash',
    materials: 'Beech slats and a satin finish. Mattress sold separately',
    dimensions: '168 × 213 × 91 cm', basePrice: 3200000, buildDays: 24,
    description: 'A low, grounded platform with a gently framed headboard. Built in solid wood for a calmer bedroom.'
  },
  {
    number: 5, studio: 0, gallery: 'nila',
    name: 'Nila Curved Sofa', category: 'Sofas & Benches', wood: 'Kiln-dried teak',
    materials: 'Cinnamon cotton velvet, resilient foam and cotton webbing',
    dimensions: '218 × 94 × 78 cm', basePrice: 5850000, buildDays: 28,
    description: 'A rounded three-seater with deep cushions and arms that wrap around the corners. The low back keeps the view open across a living room.'
  },
  {
    number: 6, studio: 1, gallery: 'tara',
    name: 'Tara Pedestal Table', category: 'Tables', wood: 'Walnut',
    materials: 'Fluted hardwood base and satin lacquer',
    dimensions: '125 cm diameter × 76 cm high', basePrice: 3650000, buildDays: 22,
    description: 'Four people can sit around the circular top without a table leg in the way. Deep flutes catch the light around the central pedestal.'
  },
  {
    number: 7, studio: 1, gallery: 'veda',
    name: 'Veda Bookcase', category: 'Storage', wood: 'Walnut veneer',
    materials: 'Plywood core, walnut edges and wall brackets',
    dimensions: '90 × 32 × 188 cm', basePrice: 1890000, buildDays: 16,
    description: 'Five open tiers hold paperbacks, records and ceramics. The open back lets the wall colour show between the shelves.'
  },
  {
    number: 8, studio: 0, gallery: 'ambar',
    name: 'Ambar Wardrobe', category: 'Storage', wood: 'Walnut veneer',
    materials: 'Hardwood frame, brass pulls and steel hanging rail',
    dimensions: '105 × 60 × 202 cm', basePrice: 4650000, buildDays: 30,
    description: 'Two tall doors with matching grain open onto a full-width hanging rail and an overhead shelf for folded blankets.'
  },
  {
    number: 9, studio: 0, gallery: 'reva',
    name: 'Reva Dining Chair', category: 'Chairs', wood: 'White oak',
    materials: 'Handwoven black paper cord and clear oil',
    dimensions: '53 × 52 × 77 cm', basePrice: 925000, buildDays: 12,
    description: 'A curved back rail extends into two short armrests. The woven seat gives a little as you settle in for dinner.'
  },
  {
    number: 10, studio: 0, gallery: 'kavi',
    name: 'Kavi Coffee Table', category: 'Tables', wood: 'Solid teak',
    materials: 'Natural cane shelf and matte oil finish',
    dimensions: '112 × 58 × 40 cm', basePrice: 1450000, buildDays: 14,
    description: 'A low woven shelf leaves room for books and remotes under a clear teak top. Soft corners make it easy to walk around in a compact living room.'
  },
  {
    number: 11, studio: 0, gallery: 'jali',
    name: 'Jali Cane Cabinet', category: 'Storage', wood: 'Teak',
    materials: 'Natural rattan panels, wooden pulls and brass hinges',
    dimensions: '108 × 42 × 102 cm', basePrice: 2475000, buildDays: 21,
    description: 'Handwoven cane panels let air circulate around table linens and crockery. Tall tapered feet leave the floor clear underneath.'
  },
  {
    number: 12, studio: 1, gallery: 'ira',
    name: 'Ira Bedside Table', category: 'Tables', wood: 'Walnut',
    materials: 'Brushed brass handles and soft-close runners',
    dimensions: '46 × 40 × 53 cm', basePrice: 1075000, buildDays: 12,
    description: 'A pair of drawers keeps reading glasses and charging cables within easy reach. The rounded top has space for a lamp and a glass of water.'
  },
  {
    number: 13, studio: 1, gallery: 'arun',
    name: 'Arun Rocking Chair', category: 'Chairs', wood: 'Solid walnut',
    materials: 'Saddle leather, waxed thread and oil finish',
    dimensions: '66 × 96 × 92 cm', basePrice: 2650000, buildDays: 19,
    description: 'A suspended leather seat follows the curve of the back. Long wooden runners give this reading chair a gentle rocking motion.'
  },
  {
    number: 14, studio: 1, gallery: 'lipi',
    name: 'Lipi Writing Desk', category: 'Tables', wood: 'Natural oak',
    materials: 'Brass knob, wood drawer slides and clear wax',
    dimensions: '118 × 54 × 75 cm', basePrice: 1725000, buildDays: 17,
    description: 'A slim desk for a laptop and notebook, with a shallow centre drawer for stationery. The narrow frame fits neatly beneath a window.'
  },
  {
    number: 15, studio: 1, gallery: 'raga',
    name: 'Raga Media Console', category: 'Storage', wood: 'Walnut',
    materials: 'Fluted timber panels, sliding tracks and cable grommets',
    dimensions: '174 × 42 × 52 cm', basePrice: 2975000, buildDays: 23,
    description: 'Slide the ribbed doors aside to reach your media player or record collection. Rear openings guide cables out of sight.'
  },
  {
    number: 16, studio: 0, gallery: 'meher',
    name: 'Meher King Bed', category: 'Beds', wood: 'Teak frame',
    materials: 'Olive velvet, foam padding and timber slats. Mattress sold separately',
    dimensions: '196 × 218 × 126 cm', basePrice: 5450000, buildDays: 30,
    description: 'A tall scalloped headboard makes a soft backrest for reading in bed. Olive velvet continues along the sides and around the low footboard.'
  },
  {
    number: 17, studio: 0, gallery: 'mogra',
    name: 'Mogra Woven Bench', category: 'Sofas & Benches', wood: 'Mango wood',
    materials: 'Handwoven rush seat and beeswax finish',
    dimensions: '120 × 38 × 45 cm', basePrice: 1180000, buildDays: 15,
    description: 'Floral carving runs beneath a tightly woven seat. This backless bench seats two at the dining table or beside the front door.'
  },
  {
    number: 18, studio: 1, gallery: 'indu',
    name: 'Indu Marble Table', category: 'Tables', wood: 'Walnut',
    materials: 'Honed cream marble, stone sealant and felt pads',
    dimensions: '88 cm diameter × 36 cm high', basePrice: 2750000, buildDays: 20,
    description: 'A pale marble disc rests on a set of substantial walnut supports. The stone has fine honey-coloured veins that vary from one tabletop to the next.'
  },
  {
    number: 19, studio: 0, gallery: 'van',
    name: 'Van Display Cabinet', category: 'Storage', wood: 'Solid pine',
    materials: 'Clear glass, brass knobs and olive paint',
    dimensions: '86 × 38 × 182 cm', basePrice: 3150000, buildDays: 25,
    description: 'Two glass doors keep dust off favourite dishes and keepsakes. An olive frame surrounds the warm wood of the shelves inside.'
  },
  {
    number: 20, studio: 1, gallery: 'darpan',
    name: 'Darpan Dressing Table', category: 'Tables', wood: 'White oak',
    materials: 'Round glass mirror and concealed drawer runners',
    dimensions: '115 × 48 × 146 cm', basePrice: 2490000, buildDays: 21,
    description: 'A large round mirror sits above three flush drawers for brushes and jewellery. The open space below accommodates a dressing stool.'
  },
  {
    number: 21, studio: 0, gallery: 'anvi',
    name: 'Anvi Swivel Chair', category: 'Chairs', wood: 'Beech frame',
    materials: 'Moss green bouclé, moulded foam and steel swivel base',
    dimensions: '84 × 82 × 73 cm', basePrice: 2450000, buildDays: 20,
    description: 'Turn from a window view to a conversation on the sofa. A curved shell and textured upholstery wrap around a low, generous seat.'
  },
  {
    number: 22, studio: 0, gallery: 'saanjh',
    name: 'Saanjh Oval Table', category: 'Tables', wood: 'Solid oak',
    materials: 'Carved pedestal bases and clear hardwax oil',
    dimensions: '210 × 98 × 76 cm', basePrice: 4950000, buildDays: 27,
    description: 'Twin sculpted pedestals support a long oval top. Six people can dine comfortably with room down the middle for serving bowls.'
  },
  {
    number: 23, studio: 1, gallery: 'lehar',
    name: 'Lehar Open Shelves', category: 'Storage', wood: 'Oak veneer',
    materials: 'Birch plywood core, solid edging and wall anchors',
    dimensions: '138 × 33 × 166 cm', basePrice: 2225000, buildDays: 18,
    description: 'Staggered dividers create a mix of tall and wide openings for books, plants and framed prints. An open back keeps the display light.'
  },
  {
    number: 24, studio: 0, gallery: 'nava',
    name: 'Nava Drawer Chest', category: 'Storage', wood: 'Solid teak',
    materials: 'Carved timber pulls and soft-close drawer runners',
    dimensions: '138 × 47 × 83 cm', basePrice: 3450000, buildDays: 24,
    description: 'Six wide drawers divide everyday clothes and spare linens into two neat columns. Each curved pull follows the grain across the drawer front.'
  },
  {
    number: 25, studio: 0, gallery: 'siya',
    name: 'Siya Daybed', category: 'Beds', wood: 'Solid teak',
    materials: 'Striped cotton, foam mattress and rust velvet bolster',
    dimensions: '190 × 78 × 46 cm', basePrice: 3180000, buildDays: 21,
    description: 'The loose bolster moves to either end of this low daybed. Its striped cushion gives you room to stretch out by the window.'
  },
  {
    number: 26, studio: 1, gallery: 'kesari',
    name: 'Kesari Ottoman', category: 'Sofas & Benches', wood: 'Walnut plinth',
    materials: 'Burnt orange velvet and high-density foam',
    dimensions: '52 cm diameter × 40 cm high', basePrice: 790000, buildDays: 10,
    description: 'A low circular footrest with a soft velvet seat above a recessed wooden base. Pull it closer to an armchair or use it as an extra seat.'
  },
  {
    number: 27, studio: 1, gallery: 'yara',
    name: 'Yara Nesting Tables', category: 'Tables', wood: 'Solid walnut',
    materials: 'Satin oil finish and felt feet',
    dimensions: '58 × 45 × 49 cm and 44 × 36 × 40 cm', basePrice: 1475000, buildDays: 14,
    description: 'Two rounded triangular tables tuck together beside a sofa. Separate the smaller table when a guest needs a place to set down a cup.'
  },
  {
    number: 28, studio: 0, gallery: 'neem',
    name: 'Neem Shoe Cabinet', category: 'Storage', wood: 'Oak and birch plywood',
    materials: 'Sage lacquer, oak pulls and tilt-out hinges',
    dimensions: '78 × 25 × 112 cm', basePrice: 1575000, buildDays: 16,
    description: 'Three tilt-out compartments keep shoes together in a narrow hallway. Half-moon oak handles stand out against the muted green fronts.'
  },
  {
    number: 29, studio: 1, gallery: 'aaina',
    name: 'Aaina Floor Mirror', category: 'Mirrors', wood: 'Honey oak',
    materials: 'Mirror glass, backing board and hinged rear stand',
    dimensions: '57 × 44 × 172 cm', basePrice: 1290000, buildDays: 13,
    description: 'An arched timber frame surrounds a full-length mirror. The folding rear support lets it stand on its own in a dressing corner.'
  },
  {
    number: 30, studio: 0, gallery: 'bela',
    name: 'Bela Windsor Chair', category: 'Chairs', wood: 'Solid ash',
    materials: 'Clear oil and felt glides',
    dimensions: '47 × 51 × 91 cm', basePrice: 860000, buildDays: 12,
    description: 'A fan of slender spindles rises from a gently scooped seat. The arched back makes an airy silhouette around a dining table.'
  },
  {
    number: 31, studio: 1, gallery: 'imran',
    name: 'Imran Lounge Chair', category: 'Chairs', wood: 'Black walnut',
    materials: 'Teal linen, foam and cotton webbing',
    dimensions: '72 × 81 × 78 cm', basePrice: 2180000, buildDays: 19,
    description: 'Sloping walnut rails support two deep teal cushions. Wide, flat arms give your elbows a place to rest while reading.'
  },
  {
    number: 32, studio: 0, gallery: 'tara-cane',
    name: 'Tara Bistro Chair', category: 'Chairs', wood: 'Honey teak',
    materials: 'Natural cane and clear lacquer',
    dimensions: '46 × 52 × 85 cm', basePrice: 890000, buildDays: 11,
    description: 'A round cane panel echoes the weave across the seat. Its armless frame fits close to a small breakfast table.'
  },
  {
    number: 33, studio: 1, gallery: 'kesar',
    name: 'Kesar Folding Chair', category: 'Chairs', wood: 'Oiled oak',
    materials: 'Khaki canvas and brass pivots',
    dimensions: '57 × 55 × 84 cm', basePrice: 980000, buildDays: 12,
    description: 'A folding cross frame opens into a roomy canvas seat. When visitors leave, tuck the chair behind a door.'
  },
  {
    number: 34, studio: 0, gallery: 'sona',
    name: 'Sona Strap Chair', category: 'Chairs', wood: 'Indian rosewood',
    materials: 'Woven saddle leather',
    dimensions: '65 × 75 × 71 cm', basePrice: 1760000, buildDays: 18,
    description: 'Broad leather straps cross over the sloped seat and back. The low rosewood frame sits well beside a coffee table.'
  },
  {
    number: 35, studio: 1, gallery: 'malti',
    name: 'Malti Desk Chair', category: 'Chairs', wood: 'Beech',
    materials: 'Bent plywood, ivory upholstery and foam',
    dimensions: '50 × 54 × 80 cm', basePrice: 1190000, buildDays: 13,
    description: 'A curved timber shell cups the back above a small padded seat. Four angled legs leave plenty of space beneath a desk.'
  },
  {
    number: 36, studio: 0, gallery: 'soma',
    name: 'Soma Four Poster Bed', category: 'Beds', wood: 'Walnut',
    materials: 'Hardwood slats and concealed bolts. Mattress sold separately',
    dimensions: '192 × 214 × 211 cm', basePrice: 5980000, buildDays: 34,
    description: 'Four slender posts enclose a simple overhead frame. The open canopy lets daylight pass across the headboard.'
  },
  {
    number: 37, studio: 1, gallery: 'asha',
    name: 'Asha Cane Bed', category: 'Beds', wood: 'Teak',
    materials: 'Woven rattan and hardwood slats. Mattress sold separately',
    dimensions: '161 × 211 × 115 cm', basePrice: 3980000, buildDays: 26,
    description: 'An arched headboard frames a panel of handwoven cane. Turned feet lift the frame just high enough to clean beneath it.'
  },
  {
    number: 38, studio: 0, gallery: 'dhruv',
    name: 'Dhruv Storage Bed', category: 'Beds', wood: 'Pine',
    materials: 'Plywood drawers and recessed pulls. Mattress sold separately',
    dimensions: '102 × 201 × 85 cm', basePrice: 2390000, buildDays: 19,
    description: 'Three drawers use the space below a single mattress for blankets and spare sheets. Leave the drawer side open for easy access.'
  },
  {
    number: 39, studio: 1, gallery: 'rahi',
    name: 'Rahi Bunk Bed', category: 'Beds', wood: 'Pine',
    materials: 'Timber ladder, guard rail and slats. Mattresses sold separately',
    dimensions: '105 × 204 × 167 cm', basePrice: 3790000, buildDays: 26,
    description: 'Two stacked single sleeping spaces share the footprint of one bed. A ladder runs along the front of the pale timber frame.'
  },
  {
    number: 40, studio: 0, gallery: 'dune',
    name: 'Dune Carved Bed', category: 'Beds', wood: 'Sheesham',
    materials: 'Wax finish and solid slats. Mattress sold separately',
    dimensions: '169 × 215 × 128 cm', basePrice: 4820000, buildDays: 32,
    description: 'Carved blossoms spread across a dark timber headboard. A plain lower rail keeps the intricate pattern in view.'
  },
  {
    number: 41, studio: 1, gallery: 'suri',
    name: 'Suri Linen Bed', category: 'Beds', wood: 'Natural oak',
    materials: 'Sand linen and foam padding. Mattress sold separately',
    dimensions: '172 × 218 × 119 cm', basePrice: 4280000, buildDays: 28,
    description: 'Vertical channels divide the upholstered headboard into soft panels. Pale oak legs echo the warm sand tone of the fabric.'
  },
  {
    number: 42, studio: 0, gallery: 'tulsi',
    name: 'Tulsi Loveseat', category: 'Sofas & Benches', wood: 'Walnut',
    materials: 'Moss green linen, foam and webbing',
    dimensions: '158 × 87 × 79 cm', basePrice: 3690000, buildDays: 25,
    description: 'A two-seat sofa on a slim exposed walnut base. The short tapered legs leave a little air below the deep green upholstery.'
  },
  {
    number: 43, studio: 1, gallery: 'ganga',
    name: 'Ganga Hall Bench', category: 'Sofas & Benches', wood: 'White oak',
    materials: 'Tan saddle leather and firm foam',
    dimensions: '114 × 39 × 48 cm', basePrice: 1670000, buildDays: 15,
    description: 'Sit on the long leather cushion to tie your shoes. An open shelf below keeps everyday pairs together by the door.'
  },
  {
    number: 44, studio: 0, gallery: 'nidhi',
    name: 'Nidhi Diwan', category: 'Sofas & Benches', wood: 'Mango wood',
    materials: 'Cotton seat, foam and indigo bolsters',
    dimensions: '194 × 77 × 72 cm', basePrice: 3280000, buildDays: 24,
    description: 'Raised timber rails frame a long cotton seat. The loose cylindrical bolsters double as armrests at either end.'
  },
  {
    number: 45, studio: 1, gallery: 'malhar',
    name: 'Malhar Garden Bench', category: 'Sofas & Benches', wood: 'Oiled teak',
    materials: 'Exterior wood oil and stainless fittings',
    dimensions: '146 × 63 × 86 cm', basePrice: 2540000, buildDays: 22,
    description: 'A row of narrow slats forms the seat and back of this garden bench. Both ends have curved arms for a quiet afternoon on the verandah.'
  },
  {
    number: 46, studio: 0, gallery: 'roohi',
    name: 'Roohi Three Seat Sofa', category: 'Sofas & Benches', wood: 'White oak',
    materials: 'Ivory bouclé, foam and woven supports',
    dimensions: '228 × 99 × 80 cm', basePrice: 5680000, buildDays: 29,
    description: 'Soft rounded ends meet sturdy oak block feet. A generous upholstered seat gives three people room to settle in.'
  },
  {
    number: 47, studio: 1, gallery: 'zoya',
    name: 'Zoya Velvet Bench', category: 'Sofas & Benches', wood: 'Walnut',
    materials: 'Rose velvet, covered buttons and upholstery foam',
    dimensions: '128 × 44 × 46 cm', basePrice: 1860000, buildDays: 16,
    description: 'A tufted cushion in dusty rose rests on slim tapered legs. The narrow profile works at the foot of a bed.'
  },
  {
    number: 48, studio: 0, gallery: 'amla',
    name: 'Amla Storage Bench', category: 'Sofas & Benches', wood: 'Solid teak',
    materials: 'Hinges and a lid stay',
    dimensions: '127 × 51 × 94 cm', basePrice: 2790000, buildDays: 23,
    description: 'A spindle back and narrow arms surround a lift-up seat. The compartment below hides spare throws or bags.'
  },
  {
    number: 49, studio: 1, gallery: 'nisha',
    name: 'Nisha Low Bed', category: 'Beds', wood: 'Walnut',
    materials: 'Recessed supports and timber slats. Mattress sold separately',
    dimensions: '194 × 230 × 26 cm', basePrice: 3550000, buildDays: 24,
    description: 'A broad ledge runs around the mattress on this low platform. The headboard-free design sits comfortably under a window.'
  },
  {
    number: 50, studio: 0, gallery: 'sindhu',
    name: 'Sindhu Console Table', category: 'Tables', wood: 'Solid acacia',
    materials: 'Natural edge and hardwax oil',
    dimensions: '146 × 36 × 81 cm', basePrice: 1990000, buildDays: 18,
    description: 'The edge of a single timber slab follows the natural outline of the tree. Two slab legs support the narrow top in a hallway or behind a sofa.'
  },
  {
    number: 51, studio: 1, gallery: 'sanchi',
    name: 'Sanchi Blanket Trunk', category: 'Storage', wood: 'Mango wood',
    materials: 'Antiqued brass bands, hinges and latch',
    dimensions: '91 × 49 × 50 cm', basePrice: 1790000, buildDays: 21,
    description: 'Brass straps wrap around this timber chest. Lift the lid to store winter quilts and folded blankets in one deep compartment.'
  },
  {
    number: 52, studio: 0, gallery: 'suraj',
    name: 'Suraj Sunburst Mirror', category: 'Mirrors', wood: 'Teak',
    materials: 'Mirror glass and rear wall fittings',
    dimensions: '84 × 4 × 84 cm', basePrice: 1020000, buildDays: 14,
    description: 'Tapered teak rays surround a round mirror. The radiating grain draws the eye to the centre of a plain wall.'
  },
  {
    number: 53, studio: 1, gallery: 'lata',
    name: 'Lata Wave Mirror', category: 'Mirrors', wood: 'Mango wood',
    materials: 'Bottle green lacquer and glass',
    dimensions: '66 × 4 × 109 cm', basePrice: 1170000, buildDays: 15,
    description: 'A scalloped green surround gives the tall rectangular mirror a playful outline. Hang it over a console or dressing table.'
  },
  {
    number: 54, studio: 0, gallery: 'tara-arch',
    name: 'Tara Jharokha Mirror', category: 'Mirrors', wood: 'Carved walnut',
    materials: 'Mirror glass and brass brackets',
    dimensions: '61 × 7 × 94 cm', basePrice: 1560000, buildDays: 22,
    description: 'A carved arch frames the glass like a miniature window. Side lighting brings out the small recesses in the walnut.'
  },
  {
    number: 55, studio: 1, gallery: 'naina',
    name: 'Naina Vanity Mirror', category: 'Mirrors', wood: 'Ash',
    materials: 'Mirror glass and felt pads',
    dimensions: '31 × 15 × 40 cm', basePrice: 370000, buildDays: 7,
    description: 'A short turned stand lifts the circular mirror off a dressing table. The small round foot leaves room for brushes and bottles.'
  },
  {
    number: 56, studio: 0, gallery: 'isha',
    name: 'Isha Pebble Mirror', category: 'Mirrors', wood: 'Honey oak',
    materials: 'Glass and concealed hanging hardware',
    dimensions: '64 × 5 × 98 cm', basePrice: 1310000, buildDays: 16,
    description: 'An asymmetric oak rim follows the outline of a river stone. The smooth, rounded edge shows the grain on every side.'
  },
  {
    number: 57, studio: 1, gallery: 'shyam',
    name: 'Shyam Shelf Mirror', category: 'Mirrors', wood: 'Blackened ash',
    materials: 'Mirror glass and hidden brackets',
    dimensions: '112 × 13 × 61 cm', basePrice: 1430000, buildDays: 17,
    description: 'A shallow shelf runs below a wide mirror with rounded corners. It holds a comb or a small tray of keys.'
  },
  {
    number: 58, studio: 0, gallery: 'pari',
    name: 'Pari Rattan Mirror', category: 'Mirrors', wood: 'Teak',
    materials: 'Looped rattan and glass',
    dimensions: '60 × 5 × 82 cm', basePrice: 915000, buildDays: 13,
    description: 'Two rings of woven loops trace the oval wooden frame. The open weave lets a little wall colour show through.'
  },
  {
    number: 59, studio: 1, gallery: 'disha',
    name: 'Disha Inlay Mirror', category: 'Mirrors', wood: 'Maple and walnut',
    materials: 'Mirror glass and veneer inlay',
    dimensions: '68 × 4 × 92 cm', basePrice: 1480000, buildDays: 20,
    description: 'Pale maple and dark walnut form a geometric border around a clear rectangular mirror. Each block shows a different slice of grain.'
  },
  {
    number: 60, studio: 0, gallery: 'aadi',
    name: 'Aadi Hexagon Mirror', category: 'Mirrors', wood: 'Sheesham',
    materials: 'Mirror glass and wall mounts',
    dimensions: '72 × 4 × 63 cm', basePrice: 830000, buildDays: 10,
    description: 'A narrow bevel catches light along six straight sides. The dark wood outlines a generous area of glass over a console.'
  },
  {
    number: 61, studio: 1, gallery: 'hathi',
    name: 'Hathi Elephant', category: 'Artifacts', wood: 'Indian rosewood',
    materials: 'Hand-rubbed wax',
    dimensions: '23 × 11 × 21 cm', basePrice: 310000, buildDays: 8,
    description: 'An elephant lifts its trunk above a finely carved saddle cloth. Small incisions in the wood define the ears and folds of skin.'
  },
  {
    number: 62, studio: 0, gallery: 'mayur',
    name: 'Mayur Peacock', category: 'Artifacts', wood: 'Mango wood',
    materials: 'Clear oil and a solid wooden plinth',
    dimensions: '32 × 11 × 33 cm', basePrice: 420000, buildDays: 12,
    description: 'A carved peacock spreads its tail into a fan. Repeated feather patterns stand out in the natural honey-coloured timber.'
  },
  {
    number: 63, studio: 1, gallery: 'nritya',
    name: 'Nritya Linked Rings', category: 'Artifacts', wood: 'Walnut',
    materials: 'Oil finish and wooden base',
    dimensions: '34 × 13 × 29 cm', basePrice: 510000, buildDays: 11,
    description: 'Two smooth wooden loops interlock on a small base. The openings change shape as you walk past the sculpture.'
  },
  {
    number: 64, studio: 0, gallery: 'padma',
    name: 'Padma Lotus Medallion', category: 'Artifacts', wood: 'Sandalwood',
    materials: 'Wax and a rear wall hook',
    dimensions: '36 × 5 × 36 cm', basePrice: 770000, buildDays: 16,
    description: 'Layers of carved petals radiate from the centre of a lotus. A flush fitting on the back lets the medallion sit close to the wall.'
  },
  {
    number: 65, studio: 1, gallery: 'ashva',
    name: 'Ashva Painted Horse', category: 'Artifacts', wood: 'Mango wood',
    materials: 'Vermilion paint and gold floral detailing',
    dimensions: '28 × 9 × 26 cm', basePrice: 270000, buildDays: 9,
    description: 'A traditional decorative horse stands on a flat base. Hand-painted floral motifs dress its red body in fine lines of gold.'
  },
  {
    number: 66, studio: 0, gallery: 'tarang',
    name: 'Tarang Whale', category: 'Artifacts', wood: 'Acacia',
    materials: 'Brass stem and timber plinth',
    dimensions: '32 × 11 × 19 cm', basePrice: 330000, buildDays: 8,
    description: 'A single curve carries the grain from the nose of the whale to its tail. A slim brass stem holds it above the wooden base.'
  },
  {
    number: 67, studio: 1, gallery: 'vanya',
    name: 'Vanya Tree of Life', category: 'Artifacts', wood: 'Teak',
    materials: 'Carved timber base and clear wax',
    dimensions: '38 × 8 × 41 cm', basePrice: 535000, buildDays: 14,
    description: 'A circle of teak surrounds a branching tree. Open spaces between the leaves cast intricate shadows across a shelf or wall.'
  },
  {
    number: 68, studio: 0, gallery: 'gajra',
    name: 'Gajra Floral Bracket', category: 'Artifacts', wood: 'Sheesham',
    materials: 'Carved base and satin oil',
    dimensions: '17 × 13 × 38 cm', basePrice: 465000, buildDays: 13,
    description: 'A freestanding miniature inspired by carved balcony supports. Flowers and curling vines run down the face of the dark timber.'
  },
  {
    number: 69, studio: 1, gallery: 'shankh',
    name: 'Shankh Spiral Shell', category: 'Artifacts', wood: 'Ash',
    materials: 'Hand-polished oil finish',
    dimensions: '22 × 12 × 21 cm', basePrice: 355000, buildDays: 9,
    description: 'The pale grain follows a nautilus curl towards a tight centre. Place it on a low shelf to see the spiral from above.'
  },
  {
    number: 70, studio: 0, gallery: 'bargad',
    name: 'Bargad Portrait', category: 'Artifacts', wood: 'Walnut',
    materials: 'Wooden plinth and matte wax',
    dimensions: '16 × 14 × 39 cm', basePrice: 610000, buildDays: 15,
    description: 'An elongated face emerges from a single block of walnut. Smooth planes pick out the brow, cheek and chin in side light.'
  },
  {
    number: 71, studio: 1, gallery: 'alka',
    name: 'Alka Bedside Lamp', category: 'Lighting', wood: 'Teak',
    materials: 'Linen drum shade and brass fittings',
    dimensions: '30 × 30 × 44 cm', basePrice: 450000, buildDays: 8,
    description: 'The rounded teak base sits beneath a straight linen shade. Its compact footprint leaves space for a book on a bedside table.'
  },
  {
    number: 72, studio: 0, gallery: 'sitara',
    name: 'Sitara Pendant', category: 'Lighting', wood: 'Birch',
    materials: 'Bentwood ribs and suspension cord',
    dimensions: '42 × 42 × 41 cm', basePrice: 785000, buildDays: 11,
    description: 'Curved birch ribs form a suspended globe. Gaps between them cast strips of warm light across a dining nook.'
  },
  {
    number: 73, studio: 1, gallery: 'dev',
    name: 'Dev Tripod Lamp', category: 'Lighting', wood: 'White oak',
    materials: 'Cream linen shade and metal hub',
    dimensions: '57 × 57 × 152 cm', basePrice: 1180000, buildDays: 15,
    description: 'Three slim oak legs meet below an oversized fabric shade. Stand it next to a sofa for soft light above shoulder height.'
  },
  {
    number: 74, studio: 0, gallery: 'kiran',
    name: 'Kiran Table Lantern', category: 'Lighting', wood: 'Walnut',
    materials: 'Frosted diffuser and LED module',
    dimensions: '18 × 18 × 30 cm', basePrice: 515000, buildDays: 9,
    description: 'Narrow wooden slats surround a frosted centre. A warm glow comes through the gaps on all four sides.'
  },
  {
    number: 75, studio: 1, gallery: 'jyoti',
    name: 'Jyoti Task Lamp', category: 'Lighting', wood: 'Beech',
    materials: 'Steel shade, pivot joints and weighted foot',
    dimensions: '19 × 43 × 53 cm', basePrice: 570000, buildDays: 10,
    description: 'Two hinged wooden arms let you angle the dark metal shade over a notebook. A round foot supports the lamp at the edge of a desk.'
  },
  {
    number: 76, studio: 0, gallery: 'nayan',
    name: 'Nayan Wall Light', category: 'Lighting', wood: 'Teak',
    materials: 'Natural cane and metal mounting plate',
    dimensions: '22 × 13 × 34 cm', basePrice: 395000, buildDays: 8,
    description: 'A curved screen of woven cane filters the light. The shallow frame suits a passage or the wall beside a bed.'
  },
  {
    number: 77, studio: 1, gallery: 'fiza',
    name: 'Fiza Mushroom Lamp', category: 'Lighting', wood: 'Walnut',
    materials: 'Opal glass shade and brass socket',
    dimensions: '25 × 25 × 32 cm', basePrice: 640000, buildDays: 10,
    description: 'A polished walnut stem carries a rounded glass cap. The milky shade spreads an even glow across a bedside surface.'
  },
  {
    number: 78, studio: 0, gallery: 'usha',
    name: 'Usha Linear Pendant', category: 'Lighting', wood: 'Oak',
    materials: 'LED strip, diffuser and twin suspension cables',
    dimensions: '121 × 6 × 8 cm', basePrice: 1290000, buildDays: 14,
    description: 'A long oak bar hangs from two fine cables. A recessed strip below directs light along a kitchen island or dining table.'
  },
  {
    number: 79, studio: 1, gallery: 'deep',
    name: 'Deep Block Print Lamp', category: 'Lighting', wood: 'Sheesham',
    materials: 'Printed cotton shade and brass fittings',
    dimensions: '35 × 35 × 59 cm', basePrice: 615000, buildDays: 12,
    description: 'Indigo patterns wrap around a tapered cotton shade. The turned dark stem sets off the fine lines of the print.'
  },
  {
    number: 80, studio: 0, gallery: 'tara-light',
    name: 'Tara Globe Floor Lamp', category: 'Lighting', wood: 'Mango wood',
    materials: 'Paper globe shade and metal fittings',
    dimensions: '39 × 39 × 148 cm', basePrice: 1370000, buildDays: 19,
    description: 'A sculpted timber column bends in a gentle wave beneath a round paper globe. Light from above catches the edges of the curves.'
  },
  {
    number: 81, studio: 1, gallery: 'neer',
    name: 'Neer Salad Bowl', category: 'Kitchenware', wood: 'Acacia',
    materials: 'Mineral oil finish',
    dimensions: '30 × 30 × 12 cm', basePrice: 230000, buildDays: 5,
    description: 'A wide opening gives salad leaves room to turn. The deep rounded sides show bands of light and dark acacia.'
  },
  {
    number: 82, studio: 0, gallery: 'chitra',
    name: 'Chitra Serving Tray', category: 'Kitchenware', wood: 'Teak',
    materials: 'Brass loop handles and a sealed surface',
    dimensions: '44 × 30 × 7 cm', basePrice: 285000, buildDays: 7,
    description: 'Raised wooden edges keep small bowls together. A loop handle at either end leaves the centre open for cups and a teapot.'
  },
  {
    number: 83, studio: 1, gallery: 'bhumi',
    name: 'Bhumi Chopping Board', category: 'Kitchenware', wood: 'Maple and walnut',
    materials: 'End-grain blocks and mineral oil',
    dimensions: '40 × 28 × 4 cm', basePrice: 375000, buildDays: 8,
    description: 'Contrasting end-grain blocks make a checkerboard across the working surface. The thick rectangular board has room for everyday prep.'
  },
  {
    number: 84, studio: 0, gallery: 'roti',
    name: 'Roti Bread Box', category: 'Kitchenware', wood: 'Sheesham',
    materials: 'Turned lid and mineral oil',
    dimensions: '25 × 25 × 14 cm', basePrice: 265000, buildDays: 6,
    description: 'A round wooden container sized for a stack of flatbreads. A small knob lifts the matching lid clear of the deep bowl.'
  },
  {
    number: 85, studio: 1, gallery: 'tadka',
    name: 'Tadka Spice Box', category: 'Kitchenware', wood: 'Mango wood',
    materials: 'Brass-finished spice cups and wooden lid',
    dimensions: '25 × 25 × 8 cm', basePrice: 310000, buildDays: 8,
    description: 'Removable metal cups group your everyday spices in one round box. Lift out individual cups to refill them.'
  },
  {
    number: 86, studio: 0, gallery: 'tara-serve',
    name: 'Pankh Salad Servers', category: 'Kitchenware', wood: 'Walnut',
    materials: 'Mineral oil finish',
    dimensions: '29 × 7 × 2 cm each', basePrice: 145000, buildDays: 4,
    description: 'One solid spoon and one forked server lift greens together. Their long handles reach the bottom of a deep serving bowl.'
  },
  {
    number: 87, studio: 1, gallery: 'rasa',
    name: 'Rasa Cake Stand', category: 'Kitchenware', wood: 'Acacia',
    materials: 'Turned pedestal and wax finish',
    dimensions: '31 × 31 × 13 cm', basePrice: 250000, buildDays: 6,
    description: 'A raised round surface puts a cake or a selection of pastries in easy reach. The short stem leaves room for plates below the rim.'
  },
  {
    number: 88, studio: 0, gallery: 'mitti',
    name: 'Mitti Canister Set', category: 'Kitchenware', wood: 'White oak',
    materials: 'Matching wooden lids',
    dimensions: '12 cm diameter, heights of 12, 17 and 22 cm', basePrice: 345000, buildDays: 8,
    description: 'Three cylindrical canisters share a common diameter and step up in height. Flat lids keep the lines of the set simple.'
  },
  {
    number: 89, studio: 1, gallery: 'pankh',
    name: 'Pankh Serving Platter', category: 'Kitchenware', wood: 'Teak',
    materials: 'Carved rim and mineral oil',
    dimensions: '46 × 19 × 5 cm', basePrice: 220000, buildDays: 6,
    description: 'A shallow oval dish with gently lifted ends. The narrow shape leaves room for plates on either side of a dining table.'
  },
  {
    number: 90, studio: 0, gallery: 'chakla',
    name: 'Chakla Rolling Set', category: 'Kitchenware', wood: 'Sheesham',
    materials: 'Rounded timber feet and mineral oil',
    dimensions: '30 × 30 × 5 cm', basePrice: 195000, buildDays: 6,
    description: 'A round raised board pairs with a slender rolling pin. The low wooden feet leave space for your fingers under the edge.'
  },
  {
    number: 91, studio: 1, gallery: 'pallav',
    name: 'Pallav Slatted Planter', category: 'Planters', wood: 'Teak',
    materials: 'Removable black inner pot',
    dimensions: '31 × 31 × 38 cm', basePrice: 410000, buildDays: 8,
    description: 'Upright teak strips wrap around a cylindrical pot. Lift the inner container out to water your plant.'
  },
  {
    number: 92, studio: 0, gallery: 'taru',
    name: 'Taru Window Box', category: 'Planters', wood: 'Cedar',
    materials: 'Dark metal bands and planting liner',
    dimensions: '68 × 20 × 20 cm', basePrice: 340000, buildDays: 8,
    description: 'A long rectangular box fits a row of herbs along a windowsill. Two dark bands set off the warm cedar grain.'
  },
  {
    number: 93, studio: 1, gallery: 'bela-pot',
    name: 'Bela Cross Planter', category: 'Planters', wood: 'Pine',
    materials: 'Sage stain and removable liner',
    dimensions: '36 × 36 × 38 cm', basePrice: 325000, buildDays: 7,
    description: 'Two crossed timber strips decorate each square panel. The pale sage finish complements the green fronds of a fern.'
  },
  {
    number: 94, studio: 0, gallery: 'valli',
    name: 'Valli Hanging Planter', category: 'Planters', wood: 'Mango wood',
    materials: 'Braided cotton cords and inner liner',
    dimensions: '27 × 27 × 69 cm', basePrice: 230000, buildDays: 5,
    description: 'Three cords cradle a smooth turned bowl. Trailing stems can spill over the rim and down the sides.'
  },
  {
    number: 95, studio: 1, gallery: 'tina',
    name: 'Tina Desk Planter', category: 'Planters', wood: 'Walnut',
    materials: 'Removable nursery cup',
    dimensions: '12 × 12 × 10 cm', basePrice: 125000, buildDays: 4,
    description: 'Faceted sides surround a round opening for a small succulent. The flat base sits neatly at the corner of a desk.'
  },
  {
    number: 96, studio: 0, gallery: 'gul',
    name: 'Gul Plant Ladder', category: 'Planters', wood: 'White oak',
    materials: 'Three timber tiers and metal fixings',
    dimensions: '63 × 46 × 96 cm', basePrice: 735000, buildDays: 12,
    description: 'Stepped shelves raise the back row of plants above the front. Each tier holds a group of small pots.'
  },
  {
    number: 97, studio: 1, gallery: 'neel',
    name: 'Neel Raised Planter', category: 'Planters', wood: 'Walnut',
    materials: 'Glazed green ceramic pot',
    dimensions: '32 × 32 × 55 cm', basePrice: 475000, buildDays: 8,
    description: 'Four tapered legs raise a deep green ceramic cylinder above the floor. The pot lifts clear of its wooden stand.'
  },
  {
    number: 98, studio: 0, gallery: 'kanan',
    name: 'Kanan Trough Planter', category: 'Planters', wood: 'Acacia',
    materials: 'Natural bark edge and inner liner',
    dimensions: '43 × 18 × 14 cm', basePrice: 245000, buildDays: 7,
    description: 'A hollowed length of timber holds a small group of succulents. The curved bark edge varies with the original log.'
  },
  {
    number: 99, studio: 1, gallery: 'saral',
    name: 'Saral Wall Planter', category: 'Planters', wood: 'White ash',
    materials: 'Wall brackets and a narrow liner',
    dimensions: '47 × 14 × 18 cm', basePrice: 285000, buildDays: 6,
    description: 'A slim wall box gives trailing plants room to grow without occupying a shelf. Pale ash shows through the clear finish.'
  },
  {
    number: 100, studio: 0, gallery: 'champa',
    name: 'Champa Floor Planter', category: 'Planters', wood: 'Teak',
    materials: 'Brass band and removable inner pot',
    dimensions: '36 × 36 × 60 cm', basePrice: 625000, buildDays: 11,
    description: 'Vertical ribs taper towards a slim brass band at the foot. The tall timber surround frames a palm or another upright plant.'
  }
];
