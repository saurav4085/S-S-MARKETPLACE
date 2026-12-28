export const categories = [
  'Tables', 'Chairs', 'Beds', 'Sofas & Benches', 'Storage',
  'Mirrors', 'Artifacts', 'Lighting', 'Kitchenware', 'Planters'
] as const;
export const stages = ['BOOKED', 'BUILDING', 'BUILT', 'READY', 'DISPATCHED', 'OUT_FOR_DELIVERY', 'DELIVERED'] as const;
export const stageLabels = {
  BOOKED: 'Order placed', BUILDING: 'Building', BUILT: 'Build complete',
  READY: 'Ready for dispatch', DISPATCHED: 'Dispatched', OUT_FOR_DELIVERY: 'Out for delivery', DELIVERED: 'Delivered'
};
export const markup = (base: number) => Math.round(base * 0.2);
export const sellingPrice = (base: number) => base + markup(base);
