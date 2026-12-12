// The design download is free. The "buy me a coffee" tip is a one-off A$5 Stripe payment.
export const DONATION_CENTS = 500;
export const CURRENCY = 'aud';
export const DONATION_NAME = 'Buy me a coffee (PopCard tip)';
export const donationLabel = () => `A$${(DONATION_CENTS / 100).toFixed(0)}`;
