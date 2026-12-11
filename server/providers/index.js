// Picks a print-on-demand provider from environment variables.
// Every provider implements: quote(order), createOrder(order), getOrder(id).
import { MockProvider } from './mock.js';
import { ProdigiProvider } from './prodigi.js';

export function createProvider(env = process.env) {
  switch (env.PRINT_PROVIDER || 'mock') {
    case 'prodigi':
      return new ProdigiProvider({
        apiKey: env.PRODIGI_API_KEY,
        env: env.PRODIGI_ENV || 'sandbox',
        skus: {
          'popcard-5x7': env.PRODIGI_SKU_5X7,
          'popcard-a5': env.PRODIGI_SKU_A5,
          sheet: env.PRODIGI_SKU_SHEET,
        },
        assetUrl: (file) => `${env.PUBLIC_BASE_URL}/files/${file}`,
      });
    case 'mock':
      return new MockProvider();
    default:
      throw new Error(`Unknown PRINT_PROVIDER ${env.PRINT_PROVIDER}`);
  }
}
