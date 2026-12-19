// Espelho exato dos records DTOs do Backend Java 21 (Spring Boot)

export interface Category {
  id: number;
  name: string;
  description: string | null;
  displayOrder: number;
}

export interface CategoryPayload {
  name: string;
  description?: string | null;
  displayOrder: number;
}

export interface Product {
  id: number;
  name: string;
  description: string | null;
  price: number;
  imageUrl: string | null;
  available: boolean;
  categoryId: number;
  categoryName: string;
  createdAt: string;
}

export interface ProductPayload {
  name: string;
  description?: string | null;
  price: number;
  imageUrl?: string | null;
  categoryId: number;
  available?: boolean;
}

export type OrderStatus = 'RECEIVED' | 'PREPARING' | 'READY' | 'COMPLETED' | 'CANCELED';

export type PaymentMethod = 'PIX' | 'CREDIT_CARD' | 'DEBIT_CARD' | 'CASH';

export interface OrderItem {
  id: number;
  productId: number;
  productName: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
  notes: string | null;
}

export interface Order {
  id: number;
  code: string;
  customerName: string;
  tableOrCounter: string | null;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  totalAmount: number;
  items: OrderItem[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateOrderPayload {
  customerName: string;
  tableOrCounter?: string;
  paymentMethod: PaymentMethod;
  items: {
    productId: number;
    quantity: number;
    notes?: string;
  }[];
}

export interface TopProductMetric {
  productName: string;
  unitsSold: number;
  revenue: number;
}

export interface DashboardSummary {
  totalOrders: number;
  activeOrders: number;
  completedOrders: number;
  totalRevenue: number;
  averageTicket: number;
  ordersByStatus: Record<OrderStatus, number>;
  topProducts: TopProductMetric[];
}

export type UserRole = 'ADMIN' | 'KITCHEN';

export interface UserProfile {
  id: number;
  name: string;
  email: string;
  role: UserRole;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  tokenType: string;
  expiresInSeconds: number;
  user: UserProfile;
}

export interface ApiErrorResponse {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  path: string;
  fieldErrors?: Record<string, string> | null;
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  RECEIVED: 'Recebido',
  PREPARING: 'Em Preparo',
  READY: 'Pronto p/ Retirada',
  COMPLETED: 'Concluído',
  CANCELED: 'Cancelado',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  PIX: 'Pix Instantâneo',
  CREDIT_CARD: 'Cartão de Crédito',
  DEBIT_CARD: 'Cartão de Débito',
  CASH: 'Dinheiro no Caixa',
};
