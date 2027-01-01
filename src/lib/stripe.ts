import Stripe from "stripe";

let stripeClient: Stripe | null = null;

export function getStripeClient(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    throw new Error(
      "STRIPE_SECRET_KEY não configurada. Adicione a chave nas variáveis de ambiente."
    );
  }
  if (!stripeClient) {
    stripeClient = new Stripe(key);
  }
  return stripeClient;
}

export const PRODUCT_PRICE_CENTS = Number(
  process.env.NEXT_PUBLIC_PRICE_V2_CENTS || 1490
);
export const PRODUCT_ORIGINAL_PRICE_LABEL = "R$ 29,90";

export function formatPriceBRL(cents: number): string {
  const reais = cents / 100;
  return Number.isInteger(reais)
    ? `R$ ${reais}`
    : `R$ ${reais.toFixed(2).replace(".", ",")}`;
}
