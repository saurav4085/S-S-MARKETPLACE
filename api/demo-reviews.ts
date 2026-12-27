import { paymentMode } from './payments';

const samples: Record<string, [string, number, string][]> = {
  Seating: [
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
  Bedroom: [
    ['Arjun', 5, 'The frame feels solid and stays quiet when either of us moves at night.'],
    ['Zoya', 5, 'The low profile makes our small bedroom feel much more open.'],
    ['Leela', 5, 'Our mattress fits neatly. I especially like the pale wood and simple headboard.']
  ]
};

export function demoReviews(category: string) {
  if (process.env.ALLOW_DEMO_SEED !== '1' || paymentMode() !== 'demo') return [];
  return (samples[category] ?? []).map(([author, score, comment], index) => ({
    id: 'demo-' + index, author, score, comment, mine: false, demo: true
  }));
}
