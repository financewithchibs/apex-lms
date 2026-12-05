const ALLOWED_CHECKOUT_HOSTS = ["selar.com", "selar.co"];

/** Checkout links must be HTTPS Selar URLs (guards against a tampered product record). */
export function isAllowedCheckoutUrl(raw: string) {
  try {
    const url = new URL(raw);
    return url.protocol === "https:" && ALLOWED_CHECKOUT_HOSTS.some((h) => url.hostname === h || url.hostname.endsWith(`.${h}`));
  } catch {
    return false;
  }
}
