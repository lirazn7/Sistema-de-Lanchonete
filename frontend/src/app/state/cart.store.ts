import { Injectable, OnDestroy, computed, signal } from '@angular/core';
import { persist } from 'zustand/middleware';
import { createStore } from 'zustand/vanilla';
import { Product } from '../core/models/api.models';

export interface CartItem {
  product: Product;
  quantity: number;
  notes: string;
}

interface CartStoreState {
  items: CartItem[];
  activeOrderId: number | null;
  addItem: (product: Product) => void;
  incrementItem: (productId: number) => void;
  decrementItem: (productId: number) => void;
  updateNotes: (productId: number, notes: string) => void;
  removeItem: (productId: number) => void;
  clearCart: () => void;
  setActiveOrderId: (orderId: number | null) => void;
}

// Store vanilla do Zustand com middleware persist (salva automaticamente no localStorage)
export const vanillaCartStore = createStore<CartStoreState>()(
  persist(
    (set) => ({
      items: [],
      activeOrderId: null,

      addItem: (product) =>
        set((state) => {
          const existing = state.items.find((entry) => entry.product.id === product.id);
          if (existing) {
            return {
              items: state.items.map((entry) =>
                entry.product.id === product.id
                  ? { ...entry, quantity: entry.quantity + 1 }
                  : entry
              ),
            };
          }
          return {
            items: [...state.items, { product, quantity: 1, notes: '' }],
          };
        }),

      incrementItem: (productId) =>
        set((state) => ({
          items: state.items.map((entry) =>
            entry.product.id === productId
              ? { ...entry, quantity: entry.quantity + 1 }
              : entry
          ),
        })),

      decrementItem: (productId) =>
        set((state) => ({
          items: state.items
            .map((entry) =>
              entry.product.id === productId
                ? { ...entry, quantity: entry.quantity - 1 }
                : entry
            )
            .filter((entry) => entry.quantity > 0),
        })),

      updateNotes: (productId, notes) =>
        set((state) => ({
          items: state.items.map((entry) =>
            entry.product.id === productId ? { ...entry, notes } : entry
          ),
        })),

      removeItem: (productId) =>
        set((state) => ({
          items: state.items.filter((entry) => entry.product.id !== productId),
        })),

      clearCart: () => set({ items: [] }),

      setActiveOrderId: (orderId) => set({ activeOrderId: orderId }),
    }),
    {
      name: 'lira-cart-storage',
    }
  )
);

// Ponte reativa entre o Zustand (agnóstico) e os Angular Signals
@Injectable({ providedIn: 'root' })
export class CartStore implements OnDestroy {
  private readonly stateSignal = signal<CartStoreState>(vanillaCartStore.getState());
  private readonly drawerOpenSignal = signal<boolean>(false);
  private readonly unsubscribe: () => void;

  readonly items = computed(() => this.stateSignal().items);
  readonly activeOrderId = computed(() => this.stateSignal().activeOrderId);
  readonly isOpen = this.drawerOpenSignal.asReadonly();

  readonly itemCount = computed(() =>
    this.items().reduce((sum, entry) => sum + entry.quantity, 0)
  );

  readonly totalAmount = computed(() =>
    this.items().reduce((sum, entry) => sum + entry.product.price * entry.quantity, 0)
  );

  constructor() {
    this.unsubscribe = vanillaCartStore.subscribe((nextState) => {
      this.stateSignal.set(nextState);
    });
  }

  quantityOf(productId: number): number {
    return this.items().find((entry) => entry.product.id === productId)?.quantity ?? 0;
  }

  addItem(product: Product): void {
    vanillaCartStore.getState().addItem(product);
  }

  incrementItem(productId: number): void {
    vanillaCartStore.getState().incrementItem(productId);
  }

  decrementItem(productId: number): void {
    vanillaCartStore.getState().decrementItem(productId);
  }

  updateNotes(productId: number, notes: string): void {
    vanillaCartStore.getState().updateNotes(productId, notes);
  }

  removeItem(productId: number): void {
    vanillaCartStore.getState().removeItem(productId);
  }

  clearCart(): void {
    vanillaCartStore.getState().clearCart();
  }

  setActiveOrderId(orderId: number | null): void {
    vanillaCartStore.getState().setActiveOrderId(orderId);
  }

  openDrawer(): void {
    this.drawerOpenSignal.set(true);
  }

  closeDrawer(): void {
    this.drawerOpenSignal.set(false);
  }

  toggleDrawer(): void {
    this.drawerOpenSignal.update((open) => !open);
  }

  ngOnDestroy(): void {
    this.unsubscribe();
  }
}
