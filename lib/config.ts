// Rename the product here. Nothing else hard-codes the name.
export const APP_NAME = "Stallwise";

// Etsy's API terms require this statement to be displayed prominently.
export const ETSY_NOTICE =
  "The term 'Etsy' is a trademark of Etsy, Inc. This Application uses Etsy's API, but is not endorsed or certified by Etsy.";

// Change this date whenever the terms or privacy policy change in substance.
// Everyone is then asked to accept again before they carry on.
export const TERMS_VERSION = "2026-12-22, second edition";

export type Tool = "keywords" | "listing" | "shop" | "optimize" | "ideas";
export type PlanId = "free" | "basic" | "standard" | "pro";

// Daily allowance per tool. Paid plans exist here but there is no checkout yet.
export const PLANS: Record<PlanId, { name: string; limits: Record<Tool, number>; saved: number; shops: number }> = {
  free: { name: "Free", limits: { keywords: 5, listing: 20, shop: 5, optimize: 2, ideas: 2 }, saved: 10, shops: 2 },
  basic: { name: "Basic", limits: { keywords: 100, listing: 100, shop: 100, optimize: 4, ideas: 8 }, saved: 50, shops: 10 },
  standard: { name: "Standard", limits: { keywords: 200, listing: 200, shop: 200, optimize: 8, ideas: 15 }, saved: 150, shops: 20 },
  pro: { name: "Pro", limits: { keywords: 400, listing: 400, shop: 400, optimize: 15, ideas: 30 }, saved: 500, shops: 100 },
};

export const TOOL_LABEL: Record<Tool, string> = {
  keywords: "Keyword searches",
  listing: "Listing grades",
  shop: "Shop lookups",
  optimize: "AI rewrites",
  ideas: "AI tool runs",
};
