import { paymentMode } from './payments';

const samples: Record<string, [string, number, string][]> = {
  Chairs: [
    ['Mira', 5, 'The curved back is comfortable even after a long evening of reading.'],
    ['Kabir', 4, 'The grain looks lovely in daylight. I added felt pads for our tiled floor.'],
    ['Nisha', 5, 'The seat is generous and the edges feel smooth. It fits perfectly beside my bookshelf.']
  ],
  Tables: [
    ['Asha', 4, 'Just enough room for a lamp, a book and my morning tea.'],
    ['Rahul', 5, 'The rounded edges and natural finish work really well with our sofa.']
  ],
  Storage: [
    ['Neha', 4, 'The doors line up nicely and there is room for all our serving dishes.'],
    ['Ravi', 3, 'Sturdy and well finished. I would have liked a little more space for taller items.']
  ],
  Beds: [
    ['Arjun', 5, 'The frame feels solid and stays quiet when either of us moves at night.'],
    ['Zoya', 5, 'The low profile makes our small bedroom feel much more open.'],
    ['Leela', 5, 'Our mattress fits neatly. I especially like the pale wood and simple headboard.']
  ],
  'Sofas & Benches': [
    ['Ishaan', 5, 'We put it by the big window and it has become our favourite seat.'],
    ['Sana', 4, 'A firm seat with lovely detailing on the timber frame.']
  ],
  Mirrors: [
    ['Ritu', 4, 'The frame is beautifully finished, particularly around the inside edge.'],
    ['Vikram', 5, 'The reflection is clear and it catches the morning light nicely.']
  ],
  Artifacts: [
    ['Kavya', 5, 'I like how the carving catches the afternoon light.'],
    ['Aman', 4, 'A little darker than the photo, with beautiful detail in the wood.']
  ],
  Lighting: [
    ['Sam', 4, 'The glow is quite soft. We use it mostly in the evenings.'],
    ['Dia', 5, 'The grain looks especially good with the light switched on.']
  ],
  Kitchenware: [
    ['Naina', 5, 'The edges are smooth and the timber feels good in the hand.'],
    ['Siddhi', 4, 'We use it most weekends. The size in the listing was accurate.']
  ],
  Planters: [
    ['Jai', 5, 'The wood looks lovely against the greenery.'],
    ['Amrita', 4, 'It arrived well packed and fits the space by our window.']
  ],
  'Sindhu Console Table': [
    ['Ajit', 5, 'The uneven front edge shows the grain beautifully.'],
    ['Simi', 4, 'Just narrow enough for the space behind our sofa.']
  ],
  'Sanchi Blanket Trunk': [
    ['Abir', 5, 'The lid sits flush and the brass straps look great.'],
    ['Nidhi', 4, 'It holds our winter bedding with room left for a throw.']
  ],
  'Nila Curved Sofa': [
    ['Diya', 5, 'All three of us fit comfortably for movie nights. The velvet feels lovely.'],
    ['Samir', 4, 'The colour is deeper in our room than it looked in daylight.']
  ],
  'Tara Pedestal Table': [
    ['Isha', 5, 'We can slide our chairs around the table without catching a leg.'],
    ['Joel', 5, 'Exactly the right size for four place settings and a serving bowl.']
  ],
  'Veda Bookcase': [
    ['Pia', 4, 'My paperbacks fit well. The biggest art books have to lie flat.'],
    ['Veer', 5, 'The open shelves look great against our blue wall.']
  ],
  'Ambar Wardrobe': [
    ['Dev', 4, 'The rail takes all my shirts. I would have liked a second shelf.'],
    ['Noor', 5, 'The brass handles feel substantial and the two doors close neatly.']
  ],
  'Reva Dining Chair': [
    ['Tara', 5, 'The back curves just where I need the support.'],
    ['Ronit', 4, 'The cord is firm but comfortable. Our chairs tuck under the table nicely.']
  ],
  'Kavi Coffee Table': [
    ['Mira', 5, 'The cane shelf finally gave our magazines a home.'],
    ['Neil', 4, 'A little lower than our old table, but the height works with our sofa.']
  ],
  'Jali Cane Cabinet': [
    ['Rhea', 5, 'Our table linen stays airy behind the woven doors.'],
    ['Ali', 5, 'The cane looks particularly good in the afternoon light.']
  ],
  'Ira Bedside Table': [
    ['Vani', 4, 'Both drawers run smoothly. I keep a book and charger in the top one.'],
    ['Om', 5, 'The rounded edges are a nice touch in the narrow space beside our bed.']
  ],
  'Arun Rocking Chair': [
    ['Ira', 5, 'The leather has softened beautifully over the last month.'],
    ['Ravi', 4, 'It rocks gently. Leave some extra space behind it for the runners.']
  ],
  'Lipi Writing Desk': [
    ['Anu', 5, 'I can work by the window and still open the balcony door.'],
    ['Max', 4, 'Ideal for my laptop. The drawer is shallow but useful for pens.']
  ],
  'Raga Media Console': [
    ['Arjun', 5, 'The cable openings keep the wall behind our television tidy.'],
    ['Anya', 4, 'I like the sliding fronts because our coffee table sits close by.']
  ],
  'Meher King Bed': [
    ['Rehan', 5, 'The headboard is comfortable enough to read against every night.'],
    ['Asha', 5, 'The olive fabric looks beautiful with cream bedding.']
  ],
  'Mogra Woven Bench': [
    ['Jaya', 4, 'Two adults can sit down together to put on shoes.'],
    ['Sai', 5, 'The carving along the front is even more detailed in person.']
  ],
  'Indu Marble Table': [
    ['Mahi', 5, 'The warm veins in the marble work well with our oak flooring.'],
    ['Anil', 4, 'Very steady, though we needed two people to move it into place.']
  ],
  'Van Display Cabinet': [
    ['Rose', 5, 'My favourite bowls are on display and need far less dusting.'],
    ['Kiran', 4, 'The green is quite subtle. The glass doors line up well.']
  ],
  'Darpan Dressing Table': [
    ['Nisha', 5, 'The mirror sits at a comfortable height for my dressing stool.'],
    ['Sana', 4, 'The little side drawers are handy for jewellery.']
  ],
  'Anvi Swivel Chair': [
    ['Ria', 5, 'I can turn towards the balcony without moving the chair.'],
    ['Yash', 4, 'The fabric is soft and the seat is deeper than I expected.']
  ],
  'Saanjh Oval Table': [
    ['Lakshmi', 5, 'Six of us sat down to lunch with room for all the serving dishes.'],
    ['Tom', 5, 'The double base feels steady and the curved ends help in our narrow dining room.']
  ],
  'Lehar Open Shelves': [
    ['Aditi', 4, 'We use the wider spaces for plants and the narrow ones for books.'],
    ['Parth', 5, 'The staggered shelves make our small collection look interesting.']
  ],
  'Nava Drawer Chest': [
    ['Leela', 5, 'We each have three drawers and the runners are quiet.'],
    ['Bala', 4, 'The wooden handles are easy to grip even with a full drawer.']
  ],
  'Siya Daybed': [
    ['Gita', 5, 'Long enough for me to stretch out for an afternoon nap.'],
    ['Amal', 4, 'The cushion is on the firm side. I like being able to move the bolster.']
  ],
  'Kesari Ottoman': [
    ['Anita', 5, 'Just the right height to rest my feet while reading.'],
    ['Manoj', 4, 'A warm splash of colour next to our grey sofa.']
  ],
  'Yara Nesting Tables': [
    ['Nikhil', 5, 'I pull the smaller table out for tea and tuck it away afterwards.'],
    ['Fatima', 5, 'The rounded edges feel smooth and both tables sit level.']
  ],
  'Neem Shoe Cabinet': [
    ['Ajay', 4, 'The narrow depth leaves our hallway clear. Tall boots need another spot.'],
    ['Zoya', 5, 'The compartments tilt out easily and the oak handles feel good.']
  ],
  'Aaina Floor Mirror': [
    ['Maya', 5, 'The frame picks up the colour of our wooden floor beautifully.'],
    ['Ashwin', 4, 'It stands well in the corner. Allow space behind it for the support.']
  ]
};

export function demoReviews({ name, category }: { name: string; category: string }) {
  if (process.env.ALLOW_DEMO_SEED !== '1' || paymentMode() !== 'demo') return [];
  const reviews = Object.hasOwn(samples, name) ? samples[name] : samples[category];
  return (reviews ?? []).map(([author, score, comment], index) => ({
    id: 'demo-' + index, author, score, comment, mine: false, demo: true
  }));
}
