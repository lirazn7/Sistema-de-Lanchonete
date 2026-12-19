import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { injectQuery } from '@tanstack/angular-query-experimental';
import {
  LucideAngularModule,
  Minus,
  Plus,
  RefreshCw,
  Search,
  ShoppingBag,
  Sparkles,
} from 'lucide-angular';
import { animate } from 'motion';
import { toast } from 'ngx-sonner';
import { Product } from '../../core/models/api.models';
import { QUERY_KEYS, lanchoneteApi } from '../../state/api.services';
import { CartStore } from '../../state/cart.store';
import { OrderTrackerComponent } from './order-tracker.component';

@Component({
  selector: 'app-menu-page',
  standalone: true,
  imports: [CurrencyPipe, LucideAngularModule, OrderTrackerComponent],
  template: `
    <div class="mx-auto max-w-6xl px-4 py-8 pb-28">
      <!-- Acompanhamento ao vivo do último pedido enviado pelo cliente -->
      @if (cart.activeOrderId(); as trackedId) {
        <app-order-tracker
          [orderId]="trackedId"
          (dismiss)="cart.setActiveOrderId(null)"
        />
      }

      <!-- Banner Hero da Lanchonete Lira -->
      <div class="mb-8 rounded-2xl bg-gradient-to-r from-stone-900 via-stone-800 to-brand-900 p-8 text-white shadow-md">
        <div class="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-brand-200">
          <lucide-icon [img]="icons.Sparkles" class="h-3.5 w-3.5"></lucide-icon>
          Autoatendimento Digital • Lanchonete Lira
        </div>
        <h1 class="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
          Feito na hora, do seu jeito.
        </h1>
        <p class="mt-2 max-w-xl text-sm text-stone-300">
          Escolha seus itens, adicione observações para a chapa e acompanhe o preparo da sua senha em tempo real.
        </p>
      </div>

      <!-- Barra de Busca + Filtro de Categorias -->
      <div class="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div class="flex flex-wrap gap-2">
          <button
            type="button"
            (click)="selectedCategoryId.set(null)"
            [class]="selectedCategoryId() === null
              ? 'rounded-full bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm'
              : 'rounded-full border border-stone-200 bg-white px-4 py-2 text-sm font-medium text-stone-700 hover:border-brand-400'"
          >
            Todos
          </button>

          @for (cat of categoriesQuery.data() ?? []; track cat.id) {
            <button
              type="button"
              (click)="selectedCategoryId.set(cat.id)"
              [class]="selectedCategoryId() === cat.id
                ? 'rounded-full bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm'
                : 'rounded-full border border-stone-200 bg-white px-4 py-2 text-sm font-medium text-stone-700 hover:border-brand-400'"
            >
              {{ cat.name }}
            </button>
          }
        </div>

        <div class="relative w-full md:w-72">
          <lucide-icon
            [img]="icons.Search"
            class="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-stone-400"
          ></lucide-icon>
          <input
            type="search"
            [value]="searchTerm()"
            (input)="onSearchInput($event)"
            placeholder="Buscar esfiha, burger, suco..."
            class="w-full rounded-xl border border-stone-200 bg-white py-2 pl-10 pr-4 text-sm text-stone-800 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
          />
        </div>
      </div>

      @if (productsQuery.isPending()) {
        <div class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          @for (skeleton of [1, 2, 3, 4, 5, 6]; track skeleton) {
            <div class="h-72 animate-pulse rounded-2xl border border-stone-200 bg-white p-4">
              <div class="h-40 rounded-xl bg-stone-200"></div>
              <div class="mt-4 h-4 w-2/3 rounded bg-stone-200"></div>
              <div class="mt-2 h-3 w-full rounded bg-stone-100"></div>
            </div>
          }
        </div>
      } @else if (productsQuery.isError()) {
        <div class="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-amber-900">
          <h2 class="text-base font-bold">API Java indisponível na porta 8080</h2>
          <p class="mt-1 text-sm text-amber-800">
            Inicie o backend Spring Boot para carregar as categorias e os produtos reais do banco H2.
          </p>
          <button
            type="button"
            (click)="retryAll()"
            class="mt-4 inline-flex items-center gap-2 rounded-xl bg-amber-900 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-800"
          >
            <lucide-icon [img]="icons.RefreshCw" class="h-3.5 w-3.5"></lucide-icon>
            Tentar reconectar
          </button>
        </div>
      } @else if (filteredProducts().length === 0) {
        <div class="rounded-2xl border border-stone-200 bg-white p-10 text-center">
          <p class="text-base font-bold text-stone-800">Nenhum item encontrado</p>
          <p class="mt-1 text-sm text-stone-500">
            Tente limpar a busca ou selecionar outra categoria acima.
          </p>
        </div>
      } @else {
        <div class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          @for (product of filteredProducts(); track product.id) {
            <article class="group flex flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
              <div class="relative h-44 overflow-hidden bg-stone-100">
                @if (product.imageUrl) {
                  <img
                    [src]="product.imageUrl"
                    [alt]="product.name"
                    class="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                }
                <span class="absolute left-3 top-3 rounded-full bg-stone-900/80 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-sm">
                  {{ product.categoryName }}
                </span>

                @if (cart.quantityOf(product.id) > 0) {
                  <span class="absolute right-3 top-3 rounded-full bg-brand-600 px-2.5 py-1 font-mono text-xs font-bold text-white shadow">
                    {{ cart.quantityOf(product.id) }} no carrinho
                  </span>
                }
              </div>

              <div class="flex flex-1 flex-col p-5">
                <h3 class="text-base font-bold text-stone-900">{{ product.name }}</h3>
                <p class="mt-1 line-clamp-2 flex-1 text-sm text-stone-500">
                  {{ product.description || 'Preparado na hora com ingredientes selecionados.' }}
                </p>

                <div class="mt-4 flex items-center justify-between border-t border-stone-100 pt-3">
                  <span class="font-mono text-lg font-bold text-brand-700">
                    {{ product.price | currency:'BRL':'symbol':'1.2-2' }}
                  </span>

                  @if (cart.quantityOf(product.id) === 0) {
                    <button
                      type="button"
                      (click)="handleAdd(product, $event)"
                      class="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-brand-600"
                    >
                      <lucide-icon [img]="icons.Plus" class="h-3.5 w-3.5"></lucide-icon>
                      Adicionar
                    </button>
                  } @else {
                    <div class="flex items-center gap-1.5">
                      <button
                        type="button"
                        (click)="cart.decrementItem(product.id)"
                        aria-label="Remover uma unidade"
                        class="flex h-8 w-8 items-center justify-center rounded-xl border border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100"
                      >
                        <lucide-icon [img]="icons.Minus" class="h-3.5 w-3.5"></lucide-icon>
                      </button>
                      <span class="w-6 text-center font-mono text-sm font-bold text-stone-900">
                        {{ cart.quantityOf(product.id) }}
                      </span>
                      <button
                        type="button"
                        (click)="handleAdd(product, $event)"
                        aria-label="Adicionar mais uma unidade"
                        class="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-600 text-white hover:bg-brand-700"
                      >
                        <lucide-icon [img]="icons.Plus" class="h-3.5 w-3.5"></lucide-icon>
                      </button>
                    </div>
                  }
                </div>
              </div>
            </article>
          }
        </div>
      }
    </div>

    <!-- Barra flutuante de resumo do carrinho no rodapé -->
    @if (cart.itemCount() > 0) {
      <div class="fixed bottom-4 left-1/2 z-30 w-[calc(100%-2rem)] max-w-md -translate-x-1/2">
        <button
          type="button"
          (click)="cart.openDrawer()"
          class="flex w-full items-center justify-between rounded-2xl bg-stone-900 px-5 py-3.5 text-white shadow-xl transition hover:bg-brand-700"
        >
          <div class="flex items-center gap-3">
            <span class="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-600 font-mono text-xs font-extrabold">
              {{ cart.itemCount() }}
            </span>
            <span class="text-sm font-bold">Ver Carrinho & Finalizar</span>
          </div>
          <span class="font-mono text-sm font-extrabold text-brand-200">
            {{ cart.totalAmount() | currency:'BRL':'symbol':'1.2-2' }}
          </span>
        </button>
      </div>
    }
  `,
})
export class MenuPageComponent {
  readonly cart = inject(CartStore);
  readonly icons = { RefreshCw, Sparkles, Plus, Minus, Search, ShoppingBag };
  readonly selectedCategoryId = signal<number | null>(null);
  readonly searchTerm = signal('');

  readonly categoriesQuery = injectQuery(() => ({
    queryKey: QUERY_KEYS.categories,
    queryFn: () => lanchoneteApi.getCategories(),
  }));

  readonly productsQuery = injectQuery(() => ({
    queryKey: QUERY_KEYS.products(true),
    queryFn: () => lanchoneteApi.getProducts(true),
  }));

  readonly filteredProducts = computed(() => {
    const products = this.productsQuery.data() ?? [];
    const categoryId = this.selectedCategoryId();
    const query = this.searchTerm().trim().toLowerCase();

    return products.filter((item) => {
      const matchesCategory = categoryId === null || item.categoryId === categoryId;
      const matchesSearch =
        !query ||
        item.name.toLowerCase().includes(query) ||
        (item.description?.toLowerCase().includes(query) ?? false);
      return matchesCategory && matchesSearch;
    });
  });

  onSearchInput(event: Event): void {
    this.searchTerm.set((event.target as HTMLInputElement).value);
  }

  handleAdd(product: Product, event: Event): void {
    const firstAdd = this.cart.quantityOf(product.id) === 0;
    this.cart.addItem(product);

    const btn = event.currentTarget as HTMLElement | null;
    if (btn) {
      animate(btn, { scale: [1, 0.92, 1.06, 1] }, { duration: 0.24 });
    }

    if (firstAdd) {
      toast.success(`${product.name} adicionado ao carrinho!`);
    }
  }

  retryAll(): void {
    this.categoriesQuery.refetch();
    this.productsQuery.refetch();
  }
}
