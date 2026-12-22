export type Listing = {
  id: number;
  title: string;
  description: string;
  tags: string[];
  price: number | null;
  currency: string;
  views: number | null; // null when Etsy did not return it
  favorites: number;
  createdAt: number; // epoch seconds
  updatedAt: number;
  images: number | null;
  hasVideo: boolean | null;
  url: string | null;
};

export type Shop = {
  id: number;
  name: string;
  sold: number;
  favorites: number;
  activeListings: number;
  reviewCount: number;
  reviewAverage: number | null;
  createdAt: number;
  currency: string;
  url: string | null;
};

export type SearchResult = { total: number; listings: Listing[] };

export interface MarketSource {
  readonly live: boolean;
  search(keyword: string): Promise<SearchResult>;
  listing(id: number): Promise<Listing>;
  shop(name: string): Promise<{ shop: Shop; listings: Listing[] }>;
}

/** An error whose message is safe and useful to show to the person using the app. */
export class UserError extends Error {}

/** Etsy no longer accepts a seller's sign-in, so they have to connect the shop again. */
export class ReconnectError extends UserError {
  constructor() { super("Etsy no longer accepts this shop's connection. Connect it again to continue."); }
}
