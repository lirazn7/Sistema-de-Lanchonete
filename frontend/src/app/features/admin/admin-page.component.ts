import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { injectMutation, injectQuery, injectQueryClient } from '@tanstack/angular-query-experimental';
import { ChartConfiguration, ChartData } from 'chart.js';
import {
  Edit3,
  LucideAngularModule,
  Package,
  PauseCircle,
  PlayCircle,
  Plus,
  Trash2,
} from 'lucide-angular';
import { BaseChartDirective } from 'ng2-charts';
import { toast } from 'ngx-sonner';
import { z } from 'zod';
import { extractApiErrorMessage } from '../../core/http/api-client';
import {
  Category,
  DashboardSummary,
  ORDER_STATUS_LABELS,
  Order,
  Product,
  ProductPayload,
} from '../../core/models/api.models';
import { QUERY_KEYS, lanchoneteApi } from '../../state/api.services';

const productSchema = z.object({
  name: z.string().trim().min(2, 'Informe o nome do produto').max(100),
  description: z.string().trim().max(400).optional(),
  price: z.coerce.number().positive('Informe um preço maior que zero'),
  imageUrl: z.string().trim().max(500).optional(),
  categoryId: z.coerce.number().int().positive('Selecione uma categoria'),
  available: z.boolean(),
});

const categorySchema = z.object({
  name: z.string().trim().min(2, 'Informe o nome da categoria').max(60),
  description: z.string().trim().max(200).optional(),
  displayOrder: z.coerce.number().int().min(0, 'A ordem não pode ser negativa'),
});

@Component({
  selector: 'app-admin-page',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, ReactiveFormsModule, LucideAngularModule, BaseChartDirective],
  template: `
    <div class="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <header class="mb-6 flex flex-col gap-4 border-b border-line pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 class="font-display text-2xl font-extrabold tracking-tight text-espresso sm:text-3xl">
            Gestão da lanchonete
          </h1>
          <p class="mt-1 text-sm text-espresso-muted">
            Resumo de vendas, histórico de pedidos e cadastro do cardápio
          </p>
        </div>

        <div class="grid w-full shrink-0 grid-cols-2 gap-1 rounded-xl border border-line bg-porcelain p-1 sm:inline-flex sm:w-auto">
          <button
            type="button"
            (click)="activeTab.set('dashboard')"
            [class]="activeTab() === 'dashboard'
              ? 'whitespace-nowrap rounded-lg bg-espresso px-4 py-2.5 text-xs font-semibold text-white sm:py-2'
              : 'whitespace-nowrap rounded-lg px-4 py-2.5 text-xs font-medium text-espresso-muted hover:text-espresso sm:py-2'"
          >
            Resumo e vendas
          </button>
          <button
            type="button"
            (click)="activeTab.set('catalog')"
            [class]="activeTab() === 'catalog'
              ? 'whitespace-nowrap rounded-lg bg-espresso px-4 py-2.5 text-xs font-semibold text-white sm:py-2'
              : 'whitespace-nowrap rounded-lg px-4 py-2.5 text-xs font-medium text-espresso-muted hover:text-espresso sm:py-2'"
          >
            Cardápio e categorias
          </button>
        </div>
      </header>

      <!-- ABA 1: RESUMO DE VENDAS -->
      @if (activeTab() === 'dashboard') {
        @if (dashboardQuery.data(); as stats) {
          <div class="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div class="rounded-xl border border-line bg-porcelain p-5">
              <p class="text-xs font-medium text-espresso-muted">Faturamento líquido</p>
              <p class="tabular-nums mt-2 font-display text-2xl font-extrabold text-espresso">
                {{ stats.totalRevenue | currency:'BRL':'symbol':'1.2-2' }}
              </p>
              <p class="mt-1 text-xs text-lira-mint">Exclui pedidos cancelados</p>
            </div>

            <div class="rounded-xl border border-line bg-porcelain p-5">
              <p class="text-xs font-medium text-espresso-muted">Ticket médio</p>
              <p class="tabular-nums mt-2 font-display text-2xl font-extrabold text-espresso">
                {{ stats.averageTicket | currency:'BRL':'symbol':'1.2-2' }}
              </p>
              <p class="mt-1 text-xs text-espresso-soft">Média por pedido válido</p>
            </div>

            <div class="rounded-xl border border-line bg-porcelain p-5">
              <p class="text-xs font-medium text-espresso-muted">Na fila da cozinha</p>
              <p class="tabular-nums mt-2 font-display text-2xl font-extrabold text-lira-red">
                {{ stats.activeOrders }}
              </p>
              <p class="mt-1 text-xs text-espresso-soft">Recebidos, na chapa ou prontos</p>
            </div>

            <div class="rounded-xl border border-line bg-porcelain p-5">
              <p class="text-xs font-medium text-espresso-muted">Pedidos registrados</p>
              <p class="tabular-nums mt-2 font-display text-2xl font-extrabold text-espresso">
                {{ stats.totalOrders }}
              </p>
              <p class="tabular-nums mt-1 text-xs text-espresso-soft">
                {{ stats.completedOrders }} {{ stats.completedOrders === 1 ? 'entregue' : 'entregues' }}
              </p>
            </div>
          </div>

          <div class="mb-8 grid gap-6 lg:grid-cols-3">
            <div class="min-w-0 rounded-2xl border border-line bg-porcelain p-5 sm:p-6 lg:col-span-2">
              <h2 class="mb-4 font-display text-base font-bold text-espresso">
                Itens mais pedidos (unidades)
              </h2>
              <div class="relative h-56 w-full sm:h-64">
                <canvas
                  baseChart
                  [data]="topProductsChartData()"
                  [options]="barChartOptions"
                  type="bar"
                ></canvas>
              </div>
            </div>

            <div class="min-w-0 rounded-2xl border border-line bg-porcelain p-5 sm:p-6">
              <h2 class="mb-4 font-display text-base font-bold text-espresso">
                Situação dos pedidos
              </h2>
              <div class="relative h-56 w-full sm:h-64">
                <canvas
                  baseChart
                  [data]="statusChartData()"
                  [options]="doughnutChartOptions"
                  type="doughnut"
                ></canvas>
              </div>
            </div>
          </div>

          <div class="overflow-hidden rounded-2xl border border-line bg-porcelain">
            <div class="border-b border-line px-5 py-4 sm:px-6">
              <h2 class="font-display text-base font-bold text-espresso">Pedidos recentes</h2>
            </div>

            <!-- Cartões empilhados no Celular (< md) -->
            <div class="divide-y divide-line md:hidden">
              @for (order of allOrdersQuery.data() ?? []; track order.id) {
                <div class="space-y-2 px-5 py-4">
                  <div class="flex items-center justify-between gap-2">
                    <span class="tabular-nums font-display text-base font-bold text-espresso">
                      {{ order.code }}
                    </span>
                    <span class="rounded-md bg-counter px-2.5 py-0.5 text-xs font-semibold text-espresso">
                      {{ statusLabels[order.status] }}
                    </span>
                  </div>
                  <div class="flex items-center justify-between gap-2 text-xs text-espresso-muted">
                    <span>{{ order.customerName }} ({{ order.tableOrCounter || 'Balcão' }})</span>
                    <span class="tabular-nums">{{ order.createdAt | date:'dd/MM HH:mm' }}</span>
                  </div>
                  <div class="flex items-center justify-between gap-2 pt-1 text-sm">
                    <span class="tabular-nums text-xs text-espresso-muted">
                      {{ order.items.length }} {{ order.items.length === 1 ? 'item' : 'itens' }}
                    </span>
                    <span class="tabular-nums font-bold text-espresso">
                      {{ order.totalAmount | currency:'BRL':'symbol':'1.2-2' }}
                    </span>
                  </div>
                </div>
              }
            </div>

            <!-- Tabela completa em Tablet / Desktop (md+) -->
            <div class="hidden overflow-x-auto md:block">
              <table class="w-full text-left text-sm">
                <thead class="border-b border-line bg-counter text-xs font-semibold text-espresso-muted">
                  <tr>
                    <th class="px-6 py-3">Senha</th>
                    <th class="px-6 py-3">Cliente</th>
                    <th class="px-6 py-3">Itens</th>
                    <th class="px-6 py-3">Situação</th>
                    <th class="px-6 py-3 text-right">Valor</th>
                    <th class="px-6 py-3 text-right">Horário</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-line">
                  @for (order of allOrdersQuery.data() ?? []; track order.id) {
                    <tr class="hover:bg-counter/60">
                      <td class="tabular-nums px-6 py-3.5 font-display font-bold text-espresso">
                        {{ order.code }}
                      </td>
                      <td class="px-6 py-3.5">
                        <span class="font-semibold text-espresso">{{ order.customerName }}</span>
                        <span class="block text-xs text-espresso-muted">{{ order.tableOrCounter || 'Balcão' }}</span>
                      </td>
                      <td class="tabular-nums px-6 py-3.5 text-xs text-espresso-muted">
                        {{ order.items.length }} {{ order.items.length === 1 ? 'item' : 'itens' }}
                      </td>
                      <td class="px-6 py-3.5">
                        <span class="rounded-md bg-counter px-2.5 py-1 text-xs font-semibold text-espresso">
                          {{ statusLabels[order.status] }}
                        </span>
                      </td>
                      <td class="tabular-nums px-6 py-3.5 text-right font-bold text-espresso">
                        {{ order.totalAmount | currency:'BRL':'symbol':'1.2-2' }}
                      </td>
                      <td class="tabular-nums px-6 py-3.5 text-right text-xs text-espresso-muted">
                        {{ order.createdAt | date:'dd/MM HH:mm' }}
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
        } @else {
          <div class="h-64 animate-pulse rounded-2xl border border-line bg-porcelain"></div>
        }
      }

      <!-- ABA 2: GESTÃO DO CARDÁPIO -->
      @if (activeTab() === 'catalog') {
        <div class="grid gap-6 lg:grid-cols-3">
          <div class="space-y-6">
            <div class="rounded-2xl border border-line bg-porcelain p-6">
              <div class="mb-4 flex items-center justify-between">
                <h2 class="font-display text-base font-bold text-espresso">
                  {{ editingProductId() ? 'Editar produto' : 'Cadastrar produto' }}
                </h2>
                @if (editingProductId()) {
                  <button
                    type="button"
                    (click)="cancelEdit()"
                    class="text-xs font-semibold text-espresso-muted hover:text-espresso"
                  >
                    Cancelar
                  </button>
                }
              </div>

              <form [formGroup]="productForm" (ngSubmit)="submitProduct()" class="space-y-3.5">
                <div>
                  <label for="admin-prod-name" class="mb-1 block text-xs font-medium text-espresso-muted">Nome do item</label>
                  <input
                    id="admin-prod-name"
                    name="productName"
                    type="text"
                    formControlName="name"
                    placeholder="Ex: Pastel de queijo"
                    class="w-full rounded-lg border border-line bg-porcelain px-3 py-2 text-sm text-espresso focus:border-espresso"
                  />
                </div>

                <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label for="admin-prod-price" class="mb-1 block text-xs font-medium text-espresso-muted">Preço (R$)</label>
                    <input
                      id="admin-prod-price"
                      name="productPrice"
                      type="number"
                      step="0.01"
                      formControlName="price"
                      placeholder="12.90"
                      class="tabular-nums w-full rounded-lg border border-line bg-porcelain px-3 py-2 text-sm text-espresso focus:border-espresso"
                    />
                  </div>
                  <div>
                    <label for="admin-prod-category" class="mb-1 block text-xs font-medium text-espresso-muted">Categoria</label>
                    <select
                      id="admin-prod-category"
                      name="productCategory"
                      formControlName="categoryId"
                      class="w-full rounded-lg border border-line bg-porcelain px-3 py-2 text-sm text-espresso focus:border-espresso"
                    >
                      <option [ngValue]="0">Selecione</option>
                      @for (cat of categoriesQuery.data() ?? []; track cat.id) {
                        <option [ngValue]="cat.id">{{ cat.name }}</option>
                      }
                    </select>
                  </div>
                </div>

                <div>
                  <label for="admin-prod-desc" class="mb-1 block text-xs font-medium text-espresso-muted">Descrição</label>
                  <textarea
                    id="admin-prod-desc"
                    name="productDescription"
                    rows="2"
                    formControlName="description"
                    placeholder="Ingredientes e modo de preparo"
                    class="w-full rounded-lg border border-line bg-porcelain px-3 py-2 text-sm text-espresso focus:border-espresso"
                  ></textarea>
                </div>

                <div>
                  <label for="admin-prod-img" class="mb-1 block text-xs font-medium text-espresso-muted">Link da foto</label>
                  <input
                    id="admin-prod-img"
                    name="productImageUrl"
                    type="url"
                    formControlName="imageUrl"
                    placeholder="https://..."
                    class="w-full rounded-lg border border-line bg-porcelain px-3 py-2 text-xs text-espresso focus:border-espresso"
                  />
                </div>

                <label for="admin-prod-available" class="flex items-center gap-2 text-xs font-medium text-espresso">
                  <input id="admin-prod-available" name="productAvailable" type="checkbox" formControlName="available" class="h-4 w-4 rounded accent-lira-red" />
                  Mostrar no cardápio agora
                </label>

                <button
                  type="submit"
                  [disabled]="saveProductMutation.isPending()"
                  class="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-lira-red py-2.5 text-sm font-semibold text-white transition-colors hover:bg-lira-red-dark disabled:opacity-60"
                >
                  <lucide-icon [img]="icons.Plus" class="h-4 w-4"></lucide-icon>
                  {{ editingProductId() ? 'Salvar alterações' : 'Salvar produto' }}
                </button>
              </form>
            </div>

            <div class="rounded-2xl border border-line bg-porcelain p-6">
              <h2 class="mb-3 font-display text-base font-bold text-espresso">Nova categoria</h2>

              <form [formGroup]="categoryForm" (ngSubmit)="submitCategory()" class="space-y-3">
                <div class="grid grid-cols-3 gap-2">
                  <input
                    id="admin-cat-name"
                    name="categoryName"
                    type="text"
                    aria-label="Nome da nova categoria"
                    formControlName="name"
                    placeholder="Ex: Combos"
                    class="col-span-2 rounded-lg border border-line bg-porcelain px-3 py-2 text-sm text-espresso focus:border-espresso"
                  />
                  <input
                    id="admin-cat-order"
                    name="categoryOrder"
                    type="number"
                    aria-label="Ordem de exibição da categoria"
                    formControlName="displayOrder"
                    placeholder="Ordem"
                    class="tabular-nums rounded-lg border border-line bg-porcelain px-3 py-2 text-sm text-espresso focus:border-espresso"
                  />
                </div>
                <button
                  type="submit"
                  [disabled]="createCategoryMutation.isPending()"
                  class="w-full rounded-xl bg-espresso py-2.5 text-xs font-semibold text-white transition-colors hover:bg-espresso/90"
                >
                  Criar categoria
                </button>
              </form>
            </div>
          </div>

          <div class="rounded-2xl border border-line bg-porcelain lg:col-span-2">
            <div class="border-b border-line px-6 py-4">
              <h2 class="font-display text-base font-bold text-espresso">
                Itens cadastrados ({{ (productsQuery.data() ?? []).length }})
              </h2>
            </div>

            <div class="divide-y divide-line">
              @for (product of productsQuery.data() ?? []; track product.id) {
                <div class="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                  <div class="flex min-w-0 items-center gap-3.5">
                    @if (product.imageUrl) {
                      <img
                        [src]="product.imageUrl"
                        [alt]="product.name"
                        class="h-12 w-12 shrink-0 rounded-lg object-cover"
                      />
                    } @else {
                      <div class="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-counter text-espresso-soft">
                        <lucide-icon [img]="icons.Package" class="h-5 w-5"></lucide-icon>
                      </div>
                    }
                    <div class="min-w-0">
                      <div class="flex flex-wrap items-center gap-2">
                        <h3 class="truncate text-sm font-bold text-espresso">{{ product.name }}</h3>
                        <span
                          class="rounded-md px-2 py-0.5 text-xs font-semibold"
                          [class]="product.available
                            ? 'bg-lira-mint-soft text-lira-mint'
                            : 'bg-counter text-espresso-muted'"
                        >
                          {{ product.available ? 'Ativo' : 'Pausado' }}
                        </span>
                      </div>
                      <p class="text-xs text-espresso-muted">
                        {{ product.categoryName }}
                        <span class="tabular-nums ml-2 font-bold text-espresso">
                          {{ product.price | currency:'BRL':'symbol':'1.2-2' }}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div class="flex items-center justify-end gap-1.5 sm:shrink-0">
                    <button
                      type="button"
                      (click)="toggleAvailabilityMutation.mutate(product.id)"
                      class="inline-flex h-9 items-center gap-1 rounded-lg border border-line bg-porcelain px-3 text-xs font-semibold text-espresso hover:bg-counter sm:h-8 sm:px-2.5"
                    >
                      <lucide-icon
                        [img]="product.available ? icons.PauseCircle : icons.PlayCircle"
                        class="h-3.5 w-3.5"
                      ></lucide-icon>
                      {{ product.available ? 'Pausar' : 'Ativar' }}
                    </button>

                    <button
                      type="button"
                      (click)="startEdit(product)"
                      aria-label="Editar produto"
                      title="Editar produto"
                      class="flex h-9 w-9 items-center justify-center rounded-lg border border-line text-espresso-muted hover:border-espresso/40 hover:text-espresso sm:h-8 sm:w-8"
                    >
                      <lucide-icon [img]="icons.Edit3" class="h-3.5 w-3.5"></lucide-icon>
                    </button>

                    <button
                      type="button"
                      (click)="deleteProductMutation.mutate(product.id)"
                      aria-label="Excluir produto"
                      title="Excluir produto"
                      class="flex h-9 w-9 items-center justify-center rounded-lg border border-line text-espresso-muted hover:border-lira-red hover:text-lira-red sm:h-8 sm:w-8"
                    >
                      <lucide-icon [img]="icons.Trash2" class="h-3.5 w-3.5"></lucide-icon>
                    </button>
                  </div>
                </div>
              }
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class AdminPageComponent {
  private readonly fb = inject(FormBuilder);
  private readonly queryClient = injectQueryClient();

  readonly activeTab = signal<'dashboard' | 'catalog'>('dashboard');
  readonly editingProductId = signal<number | null>(null);
  readonly statusLabels = ORDER_STATUS_LABELS;

  readonly icons = {
    Package,
    Plus,
    PauseCircle,
    PlayCircle,
    Edit3,
    Trash2,
  };

  readonly productForm = this.fb.nonNullable.group({
    name: '',
    description: '',
    price: 0,
    imageUrl: '',
    categoryId: 0,
    available: true,
  });

  readonly categoryForm = this.fb.nonNullable.group({
    name: '',
    description: '',
    displayOrder: 5,
  });

  readonly dashboardQuery = injectQuery<DashboardSummary>(() => ({
    queryKey: QUERY_KEYS.dashboard,
    queryFn: () => lanchoneteApi.getDashboardSummary(),
  }));

  readonly allOrdersQuery = injectQuery<Order[]>(() => ({
    queryKey: QUERY_KEYS.orders(false),
    queryFn: () => lanchoneteApi.getOrders(false),
  }));

  readonly categoriesQuery = injectQuery<Category[]>(() => ({
    queryKey: QUERY_KEYS.categories,
    queryFn: () => lanchoneteApi.getCategories(),
  }));

  readonly productsQuery = injectQuery<Product[]>(() => ({
    queryKey: QUERY_KEYS.products(false),
    queryFn: () => lanchoneteApi.getProducts(false),
  }));

  readonly topProductsChartData = computed<ChartData<'bar'>>(() => {
    const items = this.dashboardQuery.data()?.topProducts ?? [];
    return {
      labels: items.map((p) => p.productName),
      datasets: [
        {
          label: 'Unidades',
          data: items.map((p) => p.unitsSold),
          backgroundColor: '#C82829',
          borderRadius: 6,
        },
      ],
    };
  });

  readonly statusChartData = computed<ChartData<'doughnut'>>(() => {
    const map = this.dashboardQuery.data()?.ordersByStatus;
    return {
      labels: ['Recebidos', 'Na chapa', 'Prontos', 'Entregues', 'Cancelados'],
      datasets: [
        {
          data: [
            map?.RECEIVED ?? 0,
            map?.PREPARING ?? 0,
            map?.READY ?? 0,
            map?.COMPLETED ?? 0,
            map?.CANCELED ?? 0,
          ],
          backgroundColor: ['#D99B00', '#C82829', '#1E6B4B', '#241715', '#B8ADA6'],
          borderWidth: 0,
        },
      ],
    };
  });

  readonly barChartOptions: ChartConfiguration<'bar'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      y: { beginAtZero: true, ticks: { precision: 0 } },
    },
  };

  readonly doughnutChartOptions: ChartConfiguration<'doughnut'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { position: 'bottom' } },
  };

  readonly saveProductMutation = injectMutation(() => ({
    mutationFn: ({ id, payload }: { id: number | null; payload: ProductPayload }) =>
      id ? lanchoneteApi.updateProduct(id, payload) : lanchoneteApi.createProduct(payload),
    onSuccess: (saved) => {
      this.invalidateCatalog();
      toast.success(
        this.editingProductId()
          ? `Alterações salvas em ${saved.name}.`
          : `${saved.name} salvo no cardápio.`
      );
      this.cancelEdit();
    },
    onError: (err) => toast.error(extractApiErrorMessage(err)),
  }));

  readonly toggleAvailabilityMutation = injectMutation(() => ({
    mutationFn: (id: number) => lanchoneteApi.toggleProductAvailability(id),
    onSuccess: (updated) => {
      this.invalidateCatalog();
      toast.info(updated.available ? `${updated.name} ativado.` : `${updated.name} pausado.`);
    },
    onError: (err) => toast.error(extractApiErrorMessage(err)),
  }));

  readonly deleteProductMutation = injectMutation(() => ({
    mutationFn: (id: number) => lanchoneteApi.deleteProduct(id),
    onSuccess: () => {
      this.invalidateCatalog();
      toast.success('Produto removido.');
    },
    onError: (err) => toast.error(extractApiErrorMessage(err)),
  }));

  readonly createCategoryMutation = injectMutation(() => ({
    mutationFn: (payload: { name: string; description?: string; displayOrder: number }) =>
      lanchoneteApi.createCategory(payload),
    onSuccess: (created) => {
      this.queryClient.invalidateQueries({ queryKey: QUERY_KEYS.categories });
      this.categoryForm.reset({ name: '', description: '', displayOrder: 5 });
      toast.success(`Categoria ${created.name} criada.`);
    },
    onError: (err) => toast.error(extractApiErrorMessage(err)),
  }));

  startEdit(product: Product): void {
    this.editingProductId.set(product.id);
    this.productForm.setValue({
      name: product.name,
      description: product.description ?? '',
      price: product.price,
      imageUrl: product.imageUrl ?? '',
      categoryId: product.categoryId,
      available: product.available,
    });
  }

  cancelEdit(): void {
    this.editingProductId.set(null);
    this.productForm.reset({
      name: '',
      description: '',
      price: 0,
      imageUrl: '',
      categoryId: 0,
      available: true,
    });
  }

  submitProduct(): void {
    const parsed = productSchema.safeParse(this.productForm.getRawValue());
    if (!parsed.success) {
      const firstError = Object.values(parsed.error.flatten().fieldErrors).flat()[0];
      toast.error(firstError ?? 'Revise os campos do produto.');
      return;
    }

    this.saveProductMutation.mutate({
      id: this.editingProductId(),
      payload: {
        ...parsed.data,
        description: parsed.data.description || null,
        imageUrl: parsed.data.imageUrl || null,
      },
    });
  }

  submitCategory(): void {
    const parsed = categorySchema.safeParse(this.categoryForm.getRawValue());
    if (!parsed.success) {
      const firstError = Object.values(parsed.error.flatten().fieldErrors).flat()[0];
      toast.error(firstError ?? 'Revise os campos da categoria.');
      return;
    }
    this.createCategoryMutation.mutate(parsed.data);
  }

  private invalidateCatalog(): void {
    this.queryClient.invalidateQueries({ queryKey: QUERY_KEYS.products(false) });
    this.queryClient.invalidateQueries({ queryKey: QUERY_KEYS.products(true) });
  }
}
