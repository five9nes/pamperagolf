/** Cookie names shared by the cart actions (server) and the proxy (?src links). */
export const CART_COOKIE = "pampera_cart";
/** A code picked up from a link (e.g. /set, a creator's ?src link) before there's a cart to put it on. */
export const DISCOUNT_COOKIE = "pampera_discount";
/** Who sent this visitor, from ?src=. Copied onto the cart so it reaches the order. */
export const SRC_COOKIE = "pampera_src";

export const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 60 * 60 * 24 * 30,
};
