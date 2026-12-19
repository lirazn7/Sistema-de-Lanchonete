import {
  Category,
  CategoryPayload,
  CreateOrderPayload,
  DashboardSummary,
  LoginPayload,
  LoginResponse,
  Order,
  OrderStatus,
  Product,
  ProductPayload,
} from '../core/models/api.models';
import { apiClient } from '../core/http/api-client';

// Chaves centralizadas de cache do TanStack Query
export const QUERY_KEYS = {
  categories: ['categories'] as const,
  products: (onlyAvailable: boolean) => ['products', { onlyAvailable }] as const,
  orders: (activeOnly: boolean) => ['orders', { activeOnly }] as const,
  orderById: (id: number) => ['order', id] as const,
  dashboard: ['dashboard'] as const,
};

// Funções puras de comunicação HTTP com o Backend Spring Boot via Axios
export const lanchoneteApi = {
  login: async (payload: LoginPayload): Promise<LoginResponse> => {
    const { data } = await apiClient.post<LoginResponse>('/auth/login', payload);
    return data;
  },

  getCategories: async (): Promise<Category[]> => {
    const { data } = await apiClient.get<Category[]>('/categories');
    return data;
  },

  createCategory: async (payload: CategoryPayload): Promise<Category> => {
    const { data } = await apiClient.post<Category>('/categories', payload);
    return data;
  },

  getProducts: async (onlyAvailable = true): Promise<Product[]> => {
    const { data } = await apiClient.get<Product[]>('/products', {
      params: { onlyAvailable },
    });
    return data;
  },

  createProduct: async (payload: ProductPayload): Promise<Product> => {
    const { data } = await apiClient.post<Product>('/products', payload);
    return data;
  },

  updateProduct: async (id: number, payload: ProductPayload): Promise<Product> => {
    const { data } = await apiClient.put<Product>(`/products/${id}`, payload);
    return data;
  },

  toggleProductAvailability: async (id: number): Promise<Product> => {
    const { data } = await apiClient.patch<Product>(`/products/${id}/availability`);
    return data;
  },

  deleteProduct: async (id: number): Promise<void> => {
    await apiClient.delete(`/products/${id}`);
  },

  createOrder: async (payload: CreateOrderPayload): Promise<Order> => {
    const { data } = await apiClient.post<Order>('/orders', payload);
    return data;
  },

  getOrderById: async (id: number): Promise<Order> => {
    const { data } = await apiClient.get<Order>(`/orders/${id}`);
    return data;
  },

  getOrders: async (activeOnly = false): Promise<Order[]> => {
    const { data } = await apiClient.get<Order[]>('/orders', {
      params: { activeOnly },
    });
    return data;
  },

  updateOrderStatus: async (id: number, status: OrderStatus): Promise<Order> => {
    const { data } = await apiClient.patch<Order>(`/orders/${id}/status`, { status });
    return data;
  },

  getDashboardSummary: async (): Promise<DashboardSummary> => {
    const { data } = await apiClient.get<DashboardSummary>('/orders/dashboard');
    return data;
  },
};
