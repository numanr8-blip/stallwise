export type FeeInput = {
  price: number;
  shippingCharged: number;
  itemCost: number;
  shippingCost: number;
  listingFee: number;
  transactionPct: number;
  processingPct: number;
  processingFixed: number;
  adsPct: number;
};

// US seller rates as understood when this was written. Editable in the calculator.
export const DEFAULT_FEES = { listingFee: 0.2, transactionPct: 6.5, processingPct: 3, processingFixed: 0.25, adsPct: 0 };

export function profit(i: FeeInput) {
  const revenue = i.price + i.shippingCharged;
  const transaction = (revenue * i.transactionPct) / 100;
  const processing = (revenue * i.processingPct) / 100 + i.processingFixed;
  const ads = (revenue * i.adsPct) / 100;
  const fees = i.listingFee + transaction + processing + ads;
  const net = revenue - fees - i.itemCost - i.shippingCost;
  const variable = 1 - (i.transactionPct + i.processingPct + i.adsPct) / 100;
  const fixed = i.listingFee + i.processingFixed + i.itemCost + i.shippingCost;
  return {
    revenue, transaction, processing, ads, fees, net,
    margin: revenue > 0 ? (net / revenue) * 100 : null,
    breakEven: variable > 0 ? Math.max(0, fixed / variable - i.shippingCharged) : null,
  };
}
