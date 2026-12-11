export interface Product {
  id: string;
  name: string;
  sku: string;
  category: string;
  price: number; // predajná cena s DPH
  cost: number; // nákupná cena
  quantity: number;
  minQuantity: number;
  supplierId: string | null;
}

export interface Supplier {
  id: string;
  name: string;
  contactPerson: string;
  email: string;
  phone: string;
  address: string;
  ico: string;
  note: string;
}

export type OrderStatus = "nova" | "spracovava" | "odoslana" | "dorucena" | "zrusena";

export interface OrderItem {
  productId: string;
  name: string;
  sku: string;
  price: number;
  quantity: number;
}

export interface Customer {
  name: string;
  email: string;
  phone: string;
  address: string;
}

export interface Order {
  id: string;
  number: string;
  createdAt: string;
  customer: Customer;
  items: OrderItem[];
  status: OrderStatus;
  /** true, keď bol tovar z objednávky odpísaný zo skladu */
  stockDeducted: boolean;
  history: { status: OrderStatus; date: string }[];
  note: string;
}

export type MovementType = "prijem" | "vydaj" | "uprava" | "objednavka" | "storno";

export interface Movement {
  id: string;
  date: string;
  productId: string;
  productName: string;
  sku: string;
  type: MovementType;
  before: number;
  after: number;
  reason: string;
}

export interface Db {
  version: 1;
  products: Product[];
  suppliers: Supplier[];
  orders: Order[];
  movements: Movement[];
}
