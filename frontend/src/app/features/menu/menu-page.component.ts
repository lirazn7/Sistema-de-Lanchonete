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
} from 'lucide-angular';
import { animate } from 'motion';
import { toast } from 'ngx-sonner';
import { Category, Product } from '../../core/models/api.models';
import { QUERY_KEYS, lanchoneteApi } from '../../state/api.services';
import { CartStore } from '../../state/cart.store';
import { OrderTrackerComponent } from './order-tracker.component';

interface MenuSection {
  category: Category;
  products: Product[];
}

@Component({
  selector: 'app-menu-page',
  standalone: true,
  imports: [CurrencyPipe, LucideAngularModule, OrderTrackerComponent],
  template: `
    <div class="mx-auto max-w-6xl px-4 pb-28 pt-8 sm:px-6">
      <!-- Rastreamento ao vivo do pedido recém-enviado -->
      @if (cart.activeOrderId(); as trackedId) {
        <app-order-tracker
          [orderId]="trackedId"
          (dismiss)="cart.setActiveOrderId(null)"
        />
      }

      <!-- Abertura Assimétrica: Tipografia forte à esquerda + Destaque fotográfico à direita -->
      <section class="grid items-center gap-8 border-b border-line pb-10 lg:grid-cols-12">
        <div class="lg:col-span-7">
          <h1 class="max-w-xl font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-espresso sm:text-5xl">
            Salgados na estufa, chapa quente na hora.
          </h1>
          <p class="mt-4 max-w-lg text-base leading-relaxed text-espresso-muted">
            Escolha seus lanches, adicione observações para o preparo e acompanhe a sua senha direto da mesa ou no balcão.
          </p>

          <div class="mt-6 flex flex-wrap items-center gap-6 text-sm text-espresso-muted">
            <div class="flex items-center gap-2">
              <span class="h-2 w-2 rounded-full bg-lira-mint"></span>
              <span>Cozinha aberta agora</span>
            </div>
            <div>
              <span class="font-semibold text-espresso">10 a 15 min</span> de preparo médio
            </div>
          </div>
        </div>

        <!-- Ponto focal único: Destaque da Estufa -->
        @if (featuredProduct(); as featured) {
          <div class="lg:col-span-5">
            <article class="overflow-hidden rounded-2xl border border-line bg-porcelain">
              <div class="relative aspect-[16/10] bg-counter">
                @if (featured.imageUrl) {
                  <img
                    [src]="featured.imageUrl"
                    [alt]="featured.name"
                    class="h-full w-full object-cover"
                  />
                }
                <span class="absolute left-3.5 top-3.5 rounded-md bg-lira-mustard px-2.5 py-1 text-xs font-bold text-espresso">
                  Destaque de hoje
                </span>
              </div>

              <div class="flex items-end justify-between gap-4 p-5">
                <div class="min-w-0">
                  <p class="text-xs font-medium text-espresso-muted">{{ featured.categoryName }}</p>
                  <h2 class="truncate font-display text-xl font-bold text-espresso">
                    {{ featured.name }}
                  </h2>
                  <p class="tabular-nums mt-1 text-base font-bold text-lira-red">
                    {{ featured.price | currency:'BRL':'symbol':'1.2-2' }}
                  </p>
                </div>

                <button
                  type="button"
                  (click)="handleAdd(featured, $event)"
                  class="shrink-0 rounded-xl bg-lira-red px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-lira-red-dark"
                >
                  Adicionar
                </button>
              </div>
            </article>
          </div>
        }
      </section>

      <!-- Barra de Categorias (abas de cardápio) + Busca -->
      <section class="sticky top-16 z-30 -mx-4 border-b border-line bg-counter/95 px-4 pt-3 backdrop-blur-sm sm:-mx-6 sm:px-6">
        <div class="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div class="flex gap-1 overflow-x-auto pb-0">
            <button
              type="button"
              (click)="selectedCategoryId.set(null)"
              [class]="selectedCategoryId() === null
                ? 'shrink-0 border-b-2 border-lira-red px-3 pb-3 pt-1 text-sm font-bold text-espresso'
                : 'shrink-0 border-b-2 border-transparent px-3 pb-3 pt-1 text-sm font-medium text-espresso-muted transition-colors hover:text-espresso'"
            >
              Cardápio completo
            </button>

            @for (cat of categoriesQuery.data() ?? []; track cat.id) {
              <button
                type="button"
                (click)="selectedCategoryId.set(cat.id)"
                [class]="selectedCategoryId() === cat.id
                  ? 'shrink-0 border-b-2 border-lira-red px-3 pb-3 pt-1 text-sm font-bold text-espresso'
                  : 'shrink-0 border-b-2 border-transparent px-3 pb-3 pt-1 text-sm font-medium text-espresso-muted transition-colors hover:text-espresso'"
              >
                {{ cat.name }}
              </button>
            }
          </div>

          <div class="relative mb-2.5 w-full md:mb-2 md:w-64">
            <span class="pointer-events-none absolute inset-y-0 left-3 flex items-center text-espresso-soft">
              <lucide-icon [img]="icons.Search" class="h-4 w-4"></lucide-icon>
            </span>
            <input
              id="menu-search"
              name="menuSearch"
              type="search"
              aria-label="Buscar no cardápio"
              [value]="searchTerm()"
              (input)="onSearchInput($event)"
              placeholder="Buscar no cardápio"
              class="w-full rounded-lg border border-line bg-porcelain py-2 pl-9 pr-3 text-sm text-espresso placeholder:text-espresso-soft focus:border-espresso"
            />
          </div>
        </div>
      </section>

      <!-- Conteúdo do Cardápio -->
      <div class="mt-8">
        @if (productsQuery.isPending()) {
          <div class="grid gap-4 md:grid-cols-2">
            @for (s of [1, 2, 3, 4, 5, 6]; track s) {
              <div class="flex h-36 animate-pulse items-center justify-between gap-4 rounded-xl border border-line bg-porcelain p-4">
                <div class="flex-1 space-y-2.5">
                  <div class="h-4 w-1/2 rounded bg-line"></div>
                  <div class="h-3 w-full rounded bg-counter"></div>
                  <div class="h-4 w-20 rounded bg-line"></div>
                </div>
                <div class="h-24 w-24 shrink-0 rounded-lg bg-line"></div>
              </div>
            }
          </div>
        } @else if (productsQuery.isError()) {
          <div class="rounded-xl border border-lira-red/30 bg-lira-red-soft p-6">
            <h2 class="font-display text-lg font-bold text-espresso">
              Não foi possível carregar o cardápio
            </h2>
            <p class="mt-1 text-sm text-espresso-muted">
              O servidor da lanchonete não respondeu. Verifique se o sistema está aberto na porta 8080 e tente de novo.
            </p>
            <button
              type="button"
              (click)="retryAll()"
              class="mt-4 inline-flex items-center gap-2 rounded-lg bg-lira-red px-4 py-2 text-sm font-semibold text-white hover:bg-lira-red-dark"
            >
              <lucide-icon [img]="icons.RefreshCw" class="h-4 w-4"></lucide-icon>
              Recarregar cardápio
            </button>
          </div>
        } @else if (groupedSections().length === 0) {
          <div class="rounded-xl border border-line bg-porcelain px-6 py-12 text-center">
            <h2 class="font-display text-lg font-bold text-espresso">
              Nenhum item corresponde à busca
            </h2>
            <p class="mt-1 text-sm text-espresso-muted">
              Limpe o termo digitado ou troque a seção selecionada para ver todos os itens disponíveis.
            </p>
            <button
              type="button"
              (click)="resetFilters()"
              class="mt-4 rounded-lg border border-line px-4 py-2 text-sm font-semibold text-espresso hover:bg-counter"
            >
              Mostrar todo o cardápio
            </button>
          </div>
        } @else {
          <div class="space-y-10">
            @for (section of groupedSections(); track section.category.id) {
              <section>
                <div class="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h2 class="font-display text-2xl font-bold tracking-tight text-espresso">
                      {{ section.category.name }}
                    </h2>
                    @if (section.category.description) {
                      <p class="mt-0.5 text-sm text-espresso-muted">
                        {{ section.category.description }}
                      </p>
                    }
                  </div>
                  <span class="tabular-nums text-xs font-medium text-espresso-soft">
                    {{ section.products.length }} {{ section.products.length === 1 ? 'opção' : 'opções' }}
                  </span>
                </div>

                <!-- Linhas horizontais autênticas de cardápio (2 colunas no desktop) -->
                <div class="grid gap-4 md:grid-cols-2">
                  @for (product of section.products; track product.id) {
                    <article
                      class="flex justify-between gap-4 rounded-xl border border-line bg-porcelain p-4 transition-colors hover:border-espresso/30"
                    >
                      <div class="flex min-w-0 flex-1 flex-col justify-between">
                        <div>
                          <h3 class="font-display text-base font-bold text-espresso">
                            {{ product.name }}
                          </h3>
                          <p class="mt-1 line-clamp-2 text-sm leading-relaxed text-espresso-muted">
                            {{ product.description || 'Preparado na hora com ingredientes frescos.' }}
                          </p>
                        </div>

                        <div class="mt-4 flex items-center justify-between gap-3">
                          <span class="tabular-nums text-base font-bold text-espresso">
                            {{ product.price | currency:'BRL':'symbol':'1.2-2' }}
                          </span>

                          @if (cart.quantityOf(product.id) === 0) {
                            <button
                              type="button"
                              (click)="handleAdd(product, $event)"
                              class="inline-flex items-center gap-1.5 rounded-lg border border-line bg-counter px-3 py-1.5 text-xs font-semibold text-espresso transition-colors hover:border-lira-red hover:bg-lira-red hover:text-white"
                            >
                              <lucide-icon [img]="icons.Plus" class="h-3.5 w-3.5"></lucide-icon>
                              Adicionar
                            </button>
                          } @else {
                            <div class="inline-flex items-center gap-1 rounded-lg border border-lira-red/30 bg-lira-red-soft p-0.5">
                              <button
                                type="button"
                                (click)="cart.decrementItem(product.id)"
                                aria-label="Remover uma unidade"
                                class="flex h-7 w-7 items-center justify-center rounded-md text-lira-red transition-colors hover:bg-porcelain"
                              >
                                <lucide-icon [img]="icons.Minus" class="h-3.5 w-3.5"></lucide-icon>
                              </button>
                              <span class="tabular-nums w-6 text-center text-sm font-bold text-espresso">
                                {{ cart.quantityOf(product.id) }}
                              </span>
                              <button
                                type="button"
                                (click)="handleAdd(product, $event)"
                                aria-label="Adicionar mais uma unidade"
                                class="flex h-7 w-7 items-center justify-center rounded-md bg-lira-red text-white transition-colors hover:bg-lira-red-dark"
                              >
                                <lucide-icon [img]="icons.Plus" class="h-3.5 w-3.5"></lucide-icon>
                              </button>
                            </div>
                          }
                        </div>
                      </div>

                      @if (product.imageUrl) {
                        <div class="h-28 w-28 shrink-0 overflow-hidden rounded-lg bg-counter sm:h-32 sm:w-32">
                          <img
                            [src]="product.imageUrl"
                            [alt]="product.name"
                            class="h-full w-full object-cover"
                          />
                        </div>
                      }
                    </article>
                  }
                </div>
              </section>
            }
          </div>
        }
      </div>
    </div>

    <!-- Barra inferior discreta quando há itens na sacola e o drawer está fechado -->
    @if (cart.itemCount() > 0 && !cart.isOpen()) {
      <div class="fixed bottom-4 left-1/2 z-30 w-[calc(100%-2rem)] max-w-md -translate-x-1/2">
        <button
          type="button"
          (click)="cart.openDrawer()"
          class="flex w-full items-center justify-between rounded-xl bg-lira-red px-5 py-3.5 text-white shadow-lg transition-colors hover:bg-lira-red-dark"
        >
          <div class="flex items-center gap-3">
            <span class="tabular-nums flex h-7 min-w-7 items-center justify-center rounded-md bg-white/20 px-2 text-xs font-bold">
              {{ cart.itemCount() }}
            </span>
            <span class="text-sm font-semibold">Abrir sacola e finalizar</span>
          </div>
          <span class="tabular-nums text-sm font-bold">
            {{ cart.totalAmount() | currency:'BRL':'symbol':'1.2-2' }}
          </span>
        </button>
      </div>
    }
  `,
})
export class MenuPageComponent {
  readonly cart = inject(CartStore);
  readonly icons = { RefreshCw, Plus, Minus, Search, ShoppingBag };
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

  // Escolhe o lanche assinatura (ou primeiro produto com foto) como destaque único do topo
  readonly featuredProduct = computed(() => {
    const products = this.productsQuery.data() ?? [];
    if (products.length === 0) {
      return null;
    }
    return (
      products.find((p) => p.name.toLowerCase().includes('smash')) ??
      products.find((p) => Boolean(p.imageUrl)) ??
      products[0]
    );
  });

  readonly groupedSections = computed<MenuSection[]>(() => {
    const categories = this.categoriesQuery.data() ?? [];
    const products = this.productsQuery.data() ?? [];
    const categoryId = this.selectedCategoryId();
    const query = this.searchTerm().trim().toLowerCase();

    const matchingProducts = products.filter((item) => {
      const matchesCat = categoryId === null || item.categoryId === categoryId;
      const matchesText =
        !query ||
        item.name.toLowerCase().includes(query) ||
        (item.description?.toLowerCase().includes(query) ?? false);
      return matchesCat && matchesText;
    });

    return categories
      .filter((cat) => categoryId === null || cat.id === categoryId)
      .map((category) => ({
        category,
        products: matchingProducts.filter((p) => p.categoryId === category.id),
      }))
      .filter((section) => section.products.length > 0);
  });

  onSearchInput(event: Event): void {
    this.searchTerm.set((event.target as HTMLInputElement).value);
  }

  resetFilters(): void {
    this.selectedCategoryId.set(null);
    this.searchTerm.set('');
  }

  handleAdd(product: Product, event: Event): void {
    const firstAdd = this.cart.quantityOf(product.id) === 0;
    this.cart.addItem(product);

    const btn = event.currentTarget as HTMLElement | null;
    if (btn) {
      animate(btn, { scale: [1, 0.94, 1.04, 1] }, { duration: 0.2 });
    }

    if (firstAdd) {
      toast.success(`${product.name} adicionado à sacola.`);
    }
  }

  retryAll(): void {
    this.categoriesQuery.refetch();
    this.productsQuery.refetch();
  }
}
