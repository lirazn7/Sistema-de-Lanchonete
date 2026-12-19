import { CurrencyPipe } from '@angular/common';
import { Component, computed, signal } from '@angular/core';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { LucideAngularModule, RefreshCw, Sparkles } from 'lucide-angular';
import { QUERY_KEYS, lanchoneteApi } from '../../state/api.services';

@Component({
  selector: 'app-menu-page',
  standalone: true,
  imports: [CurrencyPipe, LucideAngularModule],
  template: `
    <div class="mx-auto max-w-6xl px-4 py-8">
      <div class="mb-8 rounded-2xl bg-gradient-to-r from-stone-900 via-stone-800 to-brand-900 p-8 text-white shadow-md">
        <div class="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-brand-200">
          <lucide-icon [img]="icons.Sparkles" class="h-3.5 w-3.5"></lucide-icon>
          Autoatendimento Digital • Lanchonete Lira
        </div>
        <h1 class="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
          Feito na hora, do seu jeito.
        </h1>
        <p class="mt-2 max-w-xl text-sm text-stone-300">
          Cardápio conectado em tempo real à API Java 21 + Spring Boot 3 via Axios e TanStack Query.
        </p>
      </div>

      <!-- Filtro de Categorias vindas do Backend -->
      <div class="mb-6 flex flex-wrap gap-2">
        <button
          type="button"
          (click)="selectedCategoryId.set(null)"
          [class]="selectedCategoryId() === null
            ? 'rounded-full bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm'
            : 'rounded-full border border-stone-200 bg-white px-4 py-2 text-sm font-medium text-stone-700 hover:border-brand-400'"
        >
          Todos os itens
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
          <h2 class="text-base font-bold">API Java ainda não está rodando na porta 8080</h2>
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
                  <span class="text-xs font-medium text-stone-400">
                    Carrinho Zustand no Módulo 8
                  </span>
                </div>
              </div>
            </article>
          }
        </div>
      }
    </div>
  `,
})
export class MenuPageComponent {
  readonly icons = { RefreshCw, Sparkles };
  readonly selectedCategoryId = signal<number | null>(null);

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
    if (categoryId === null) {
      return products;
    }
    return products.filter((item) => item.categoryId === categoryId);
  });

  retryAll(): void {
    this.categoriesQuery.refetch();
    this.productsQuery.refetch();
  }
}
