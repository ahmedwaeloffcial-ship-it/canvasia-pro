export interface User {
  username: string;
  email?: string;
  phone?: string;
  role?: string;
}

export interface Customer {
  id: number;
  name: string;
  phone: string;
  address: string;
  notes: string;
}

export interface Product {
  code: string;
  name: string;
  size?: string;
  price: number;
  cost: number;
  notes: string;
  image?: string;
}

export interface OrderProduct {
  code: string;
  name: string;
  price: number;
  quantity: number;
  design?: string;
  size?: string;
}

export interface Order {
  id: number;
  customer_id: number;
  customer_name?: string;
  customer_phone?: string;
  customer_address?: string;
  products: string; // JSON string from DB, we will parse it in the frontend
  parsedProducts?: OrderProduct[]; // We will add this after parsing
  total: number;
  status: string;
  payment_method: string;
  payment_details?: string;
  date: string;
  notes: string;
  shipping_cost?: number;
  shipping_on_company?: boolean;
}

export interface Finance {
  id: number;
  type: string;
  amount: number;
  description: string;
  reference_details?: string;
  name?: string;
  date: string;
  linked_order_id?: number;
}

export interface Stats {
  revenue: number;
  expenses: number;
  ordersCount: number;
}

export interface DashboardStats {
  today: Stats;
  month: Stats;
}
