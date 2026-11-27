/**
 * Paystack server-side integration belongs in Route Handlers / server actions.
 * Never expose PAYSTACK_SECRET_KEY to browser code.
 * Before granting course access, verify the transaction with Paystack on the server
 * and validate the amount, currency, reference and intended user/order.
 */
export function getPaystackSecretKey() {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key) throw new Error("PAYSTACK_SECRET_KEY is not configured.");
  return key;
}
