// A fake print-on-demand provider for development. Prices come from our catalogue,
// orders are kept in memory, and every order "ships" instantly.
import { CURRENCY, SHIPPING, findProduct } from './catalog.js';

export class MockProvider {
  name = 'mock';
  orders = new Map();

  async quote({ productId, quantity, shippingMethod, address }) {
    const product = findProduct(productId);
    const ship = SHIPPING[shippingMethod] || SHIPPING.standard;
    const items = +(product.basePrice * quantity).toFixed(2);
    const shipping = address?.countryCode && address.countryCode !== 'AU' ? ship.price * 1.8 : ship.price;
    return {
      provider: this.name,
      currency: CURRENCY,
      items,
      shipping: +shipping.toFixed(2),
      total: +(items + shipping).toFixed(2),
    };
  }

  async createOrder(order) {
    const quote = await this.quote(order);
    const id = `PC-${Date.now().toString(36).toUpperCase()}`;
    const record = { id, status: 'InProduction', quote, createdAt: new Date().toISOString(), ...order };
    this.orders.set(id, record);
    return { id, status: record.status, quote };
  }

  async getOrder(id) {
    const o = this.orders.get(id);
    return o && { id: o.id, status: o.status, quote: o.quote };
  }
}
