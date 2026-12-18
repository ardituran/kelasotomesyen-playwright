export const CATEGORIES = [
  'Electronics',
  'Clothing',
  'Food',
  'Books',
  'Home',
  'Sports',
  'Toys',
  'Other',
] as const;

export type Category = (typeof CATEGORIES)[number];

export interface ProductInput {
  name: string;
  description: string;
  price: number;
  stock: number;
  category: Category;
  /** ISO date, YYYY-MM-DD */
  available_date: string;
}

export interface Product extends ProductInput {
  id: string;
  created_at: string;
  updated_at: string;
}

let counter = 0;

export function uniqueName(prefix = 'AUTO'): string {
  counter += 1;
  return `${prefix}-${Date.now().toString(36)}-${counter}`;
}

/** Returns the calendar date in Asia/Jakarta as a UTC-based Date, so day/month math stays stable across time zones. */
export function todayInJakarta(): Date {
  const isoDate = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
  const [year, month, day] = isoDate.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

export function addDays(date: Date, days: number): Date {
  const copy = new Date(date.getTime());
  copy.setUTCDate(copy.getUTCDate() + days);
  return copy;
}

export function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function productPayload(overrides: Partial<ProductInput> = {}): ProductInput {
  return {
    name: uniqueName(),
    description: 'Playwright automation test product',
    price: 15_000,
    stock: 3,
    category: 'Books',
    available_date: toIsoDate(addDays(todayInJakarta(), 30)),
    ...overrides,
  };
}
