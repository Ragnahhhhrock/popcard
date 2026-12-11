// Our own product catalogue. Each provider maps these to its own SKUs.
export const PRODUCTS = [
  { id: 'popcard-5x7', name: 'Pop-out card kit, 5×7 in (127×178 mm), assembly required', size: [127, 178], basePrice: 9.95 },
  { id: 'popcard-a5', name: 'Pop-out card kit, A5 (148×210 mm), assembly required', size: [148, 210], basePrice: 12.95 },
];

export const SHIPPING = {
  standard: { label: 'Standard (5–9 business days)', price: 6.5 },
  express: { label: 'Express (2–4 business days)', price: 14.95 },
};

export const CURRENCY = 'AUD';

export function findProduct(id) {
  const p = PRODUCTS.find((x) => x.id === id);
  if (!p) throw Object.assign(new Error(`Unknown product ${id}`), { status: 400 });
  return p;
}
