import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { injectMutation, injectQuery, injectQueryClient } from '@tanstack/angular-query-experimental';
import { ChartConfiguration, ChartData } from 'chart.js';
import {
  BarChart3,
  DollarSign,
  Edit3,
  FolderPlus,
  LayoutDashboard,
  LucideAngularModule,
  Package,
  PauseCircle,
  PlayCircle,
  Plus,
  Receipt,
  ShoppingBag,
  Trash2,
  TrendingUp,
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
  price: z.coerce.number().positive('O preço deve ser maior que zero'),
  imageUrl: z.string().trim().max(500).optional(),
  categoryId: z.coerce.number().int().positive('Selecione uma categoria'),
  available: z.boolean(),
});

const categorySchema = z.object({
  name: z.string().trim().min(2, 'Nome da categoria obrigatório').max(60),
  description: z.string().trim().max(200).optional(),
  displayOrder: z.coerce.number().int().min(0, 'Ordem não pode ser negativa'),
});

@Component({
  selector: 'app-admin-page',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, ReactiveFormsModule, LucideAngularModule, BaseChartDirective],
  template: `
    <div class="mx-auto max-w-6xl px-4 py-8">
      <header class="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div class="flex items-center gap-3">
          <div class="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-100 text-brand-700">
            <lucide-icon [img]="icons.LayoutDashboard" class="h-6 w-6"></lucide-icon>
          </div>
          <div>
            <h1 class="text-2xl font-extrabold tracking-tight text-stone-900">
              Painel Gerencial & Equipe
            </h1>
            <p class="text-xs text-stone-500">
              Indicadores financeiros em tempo real (Chart.js) e gestão completa do cardápio
            </p>
          </div>
        </div>

        <!-- Seletor de Abas -->
        <div class="inline-flex rounded-2xl border border-stone-200 bg-white p-1 shadow-xs">
          <button
            type="button"
            (click)="activeTab.set('dashboard')"
            [class]="activeTab() === 'dashboard'
              ? 'inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-xs font-bold text-white shadow-xs'
              : 'inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-100'"
          >
            <lucide-icon [img]="icons.BarChart3" class="h-4 w-4"></lucide-icon>
            Dashboard & Vendas
          </button>
          <button
            type="button"
            (click)="activeTab.set('catalog')"
            [class]="activeTab() === 'catalog'
              ? 'inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-xs font-bold text-white shadow-xs'
              : 'inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-100'"
          >
            <lucide-icon [img]="icons.Package" class="h-4 w-4"></lucide-icon>
            Produtos & Categorias
          </button>
        </div>
      </header>

      <!-- ========================================================= -->
      <!-- ABA 1: DASHBOARD EXECUTIVO + GRÁFICOS CHART.JS            -->
      <!-- ========================================================= -->
      @if (activeTab() === 'dashboard') {
        @if (dashboardQuery.data(); as stats) {
          <!-- 4 KPI Cards -->
          <div class="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div class="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs">
              <div class="flex items-center justify-between text-xs font-semibold text-stone-500">
                <span>Faturamento Total</span>
                <lucide-icon [img]="icons.DollarSign" class="h-4 w-4 text-emerald-600"></lucide-icon>
              </div>
              <p class="mt-2 font-mono text-2xl font-extrabold text-stone-900">
                {{ stats.totalRevenue | currency:'BRL':'symbol':'1.2-2' }}
              </p>
              <span class="mt-1 block text-[11px] text-emerald-700">Pedidos válidos (sem cancelados)</span>
            </div>

            <div class="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs">
              <div class="flex items-center justify-between text-xs font-semibold text-stone-500">
                <span>Ticket Médio</span>
                <lucide-icon [img]="icons.TrendingUp" class="h-4 w-4 text-brand-600"></lucide-icon>
              </div>
              <p class="mt-2 font-mono text-2xl font-extrabold text-stone-900">
                {{ stats.averageTicket | currency:'BRL':'symbol':'1.2-2' }}
              </p>
              <span class="mt-1 block text-[11px] text-stone-400">Valor médio por pedido</span>
            </div>

            <div class="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs">
              <div class="flex items-center justify-between text-xs font-semibold text-stone-500">
                <span>Ativos na Cozinha</span>
                <lucide-icon [img]="icons.ShoppingBag" class="h-4 w-4 text-amber-600"></lucide-icon>
              </div>
              <p class="mt-2 font-mono text-2xl font-extrabold text-amber-700">
                {{ stats.activeOrders }}
              </p>
              <span class="mt-1 block text-[11px] text-stone-400">Recebidos, preparo ou prontos</span>
            </div>

            <div class="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs">
              <div class="flex items-center justify-between text-xs font-semibold text-stone-500">
                <span>Total de Pedidos</span>
                <lucide-icon [img]="icons.Receipt" class="h-4 w-4 text-blue-600"></lucide-icon>
              </div>
              <p class="mt-2 font-mono text-2xl font-extrabold text-stone-900">
                {{ stats.totalOrders }}
              </p>
              <span class="mt-1 block text-[11px] text-stone-400">{{ stats.completedOrders }} concluídos</span>
            </div>
          </div>

          <!-- 2 Gráficos Chart.js -->
          <div class="mb-8 grid gap-6 lg:grid-cols-3">
            <div class="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs lg:col-span-2">
              <h2 class="mb-4 text-sm font-bold text-stone-900">Top 5 Produtos Mais Vendidos (Unidades)</h2>
              <div class="h-64">
                <canvas
                  baseChart
                  [data]="topProductsChartData()"
                  [options]="barChartOptions"
                  type="bar"
                ></canvas>
              </div>
            </div>

            <div class="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs">
              <h2 class="mb-4 text-sm font-bold text-stone-900">Pedidos por Status</h2>
              <div class="h-64">
                <canvas
                  baseChart
                  [data]="statusChartData()"
                  [options]="doughnutChartOptions"
                  type="doughnut"
                ></canvas>
              </div>
            </div>
          </div>

          <!-- Tabela Histórico Recente -->
          <div class="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xs">
            <div class="border-b border-stone-100 px-6 py-4">
              <h2 class="text-sm font-bold text-stone-900">Histórico Geral de Pedidos</h2>
            </div>
            <div class="overflow-x-auto">
              <table class="w-full text-left text-sm">
                <thead class="bg-stone-50 text-xs uppercase text-stone-500">
                  <tr>
                    <th class="px-6 py-3">Senha</th>
                    <th class="px-6 py-3">Cliente</th>
                    <th class="px-6 py-3">Itens</th>
                    <th class="px-6 py-3">Status</th>
                    <th class="px-6 py-3 text-right">Total</th>
                    <th class="px-6 py-3 text-right">Horário</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-stone-100">
                  @for (order of allOrdersQuery.data() ?? []; track order.id) {
                    <tr class="hover:bg-stone-50/70">
                      <td class="px-6 py-3.5 font-mono font-bold text-stone-900">{{ order.code }}</td>
                      <td class="px-6 py-3.5">
                        <span class="font-semibold text-stone-800">{{ order.customerName }}</span>
                        <span class="block text-xs text-stone-400">{{ order.tableOrCounter || 'Balcão' }}</span>
                      </td>
                      <td class="px-6 py-3.5 text-xs text-stone-600">
                        {{ order.items.length }} {{ order.items.length === 1 ? 'item' : 'itens' }}
                      </td>
                      <td class="px-6 py-3.5">
                        <span class="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-bold text-stone-700">
                          {{ statusLabels[order.status] }}
                        </span>
                      </td>
                      <td class="px-6 py-3.5 text-right font-mono font-bold text-brand-700">
                        {{ order.totalAmount | currency:'BRL':'symbol':'1.2-2' }}
                      </td>
                      <td class="px-6 py-3.5 text-right font-mono text-xs text-stone-400">
                        {{ order.createdAt | date:'dd/MM HH:mm' }}
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
        } @else {
          <div class="h-64 animate-pulse rounded-2xl border border-stone-200 bg-white"></div>
        }
      }

      <!-- ========================================================= -->
      <!-- ABA 2: CRUD DE PRODUTOS E CATEGORIAS (ZOD + TANSTACK)     -->
      <!-- ========================================================= -->
      @if (activeTab() === 'catalog') {
        <div class="grid gap-6 lg:grid-cols-3">
          <!-- Coluna Esquerda: Formulários de Produto e Categoria -->
          <div class="space-y-6">
            <div class="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs">
              <div class="mb-4 flex items-center justify-between">
                <h2 class="text-base font-bold text-stone-900">
                  {{ editingProductId() ? 'Editar Produto' : 'Novo Produto' }}
                </h2>
                @if (editingProductId()) {
                  <button
                    type="button"
                    (click)="cancelEdit()"
                    class="text-xs font-semibold text-stone-500 hover:text-stone-800"
                  >
                    Cancelar edição
                  </button>
                }
              </div>

              <form [formGroup]="productForm" (ngSubmit)="submitProduct()" class="space-y-3.5">
                <div>
                  <label class="mb-1 block text-xs font-semibold text-stone-700">Nome *</label>
                  <input
                    type="text"
                    formControlName="name"
                    placeholder="Ex: Pastel de Queijo"
                    class="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm outline-none focus:border-brand-600"
                  />
                </div>

                <div class="grid grid-cols-2 gap-3">
                  <div>
                    <label class="mb-1 block text-xs font-semibold text-stone-700">Preço (R$) *</label>
                    <input
                      type="number"
                      step="0.01"
                      formControlName="price"
                      placeholder="12.90"
                      class="w-full rounded-xl border border-stone-300 px-3 py-2 font-mono text-sm outline-none focus:border-brand-600"
                    />
                  </div>
                  <div>
                    <label class="mb-1 block text-xs font-semibold text-stone-700">Categoria *</label>
                    <select
                      formControlName="categoryId"
                      class="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand-600"
                    >
                      <option [ngValue]="0">Selecione...</option>
                      @for (cat of categoriesQuery.data() ?? []; track cat.id) {
                        <option [ngValue]="cat.id">{{ cat.name }}</option>
                      }
                    </select>
                  </div>
                </div>

                <div>
                  <label class="mb-1 block text-xs font-semibold text-stone-700">Descrição</label>
                  <textarea
                    rows="2"
                    formControlName="description"
                    placeholder="Ingredientes e detalhes do preparo..."
                    class="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm outline-none focus:border-brand-600"
                  ></textarea>
                </div>

                <div>
                  <label class="mb-1 block text-xs font-semibold text-stone-700">URL da Foto</label>
                  <input
                    type="url"
                    formControlName="imageUrl"
                    placeholder="https://images.unsplash.com/..."
                    class="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs outline-none focus:border-brand-600"
                  />
                </div>

                <label class="flex items-center gap-2 text-xs font-semibold text-stone-700">
                  <input type="checkbox" formControlName="available" class="h-4 w-4 rounded accent-brand-600" />
                  Disponível no cardápio público
                </label>

                <button
                  type="submit"
                  [disabled]="saveProductMutation.isPending()"
                  class="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-brand-600 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-brand-700 disabled:opacity-60"
                >
                  <lucide-icon [img]="icons.Plus" class="h-4 w-4"></lucide-icon>
                  {{ editingProductId() ? 'Salvar Alterações' : 'Cadastrar Produto' }}
                </button>
              </form>
            </div>

            <!-- Cadastro Rápido de Categoria -->
            <div class="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs">
              <div class="mb-3 flex items-center gap-2">
                <lucide-icon [img]="icons.FolderPlus" class="h-4 w-4 text-brand-600"></lucide-icon>
                <h2 class="text-sm font-bold text-stone-900">Nova Categoria</h2>
              </div>

              <form [formGroup]="categoryForm" (ngSubmit)="submitCategory()" class="space-y-3">
                <div class="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    formControlName="name"
                    placeholder="Ex: Combos"
                    class="col-span-2 rounded-xl border border-stone-300 px-3 py-2 text-sm outline-none focus:border-brand-600"
                  />
                  <input
                    type="number"
                    formControlName="displayOrder"
                    placeholder="Ordem"
                    class="rounded-xl border border-stone-300 px-3 py-2 font-mono text-sm outline-none focus:border-brand-600"
                  />
                </div>
                <button
                  type="submit"
                  [disabled]="createCategoryMutation.isPending()"
                  class="w-full rounded-xl bg-stone-900 py-2 text-xs font-bold text-white transition hover:bg-stone-800"
                >
                  Criar Categoria
                </button>
              </form>
            </div>
          </div>

          <!-- Coluna Direita: Lista Completa de Produtos -->
          <div class="rounded-2xl border border-stone-200 bg-white shadow-xs lg:col-span-2">
            <div class="border-b border-stone-100 px-6 py-4">
              <h2 class="text-sm font-bold text-stone-900">
                Produtos Cadastrados ({{ (productsQuery.data() ?? []).length }})
              </h2>
            </div>

            <div class="divide-y divide-stone-100">
              @for (product of productsQuery.data() ?? []; track product.id) {
                <div class="flex flex-wrap items-center justify-between gap-4 px-6 py-4 hover:bg-stone-50/70">
                  <div class="flex items-center gap-3.5">
                    @if (product.imageUrl) {
                      <img
                        [src]="product.imageUrl"
                        [alt]="product.name"
                        class="h-12 w-12 rounded-xl object-cover"
                      />
                    } @else {
                      <div class="flex h-12 w-12 items-center justify-center rounded-xl bg-stone-100 text-stone-400">
                        <lucide-icon [img]="icons.Package" class="h-5 w-5"></lucide-icon>
                      </div>
                    }
                    <div>
                      <div class="flex items-center gap-2">
                        <h3 class="text-sm font-bold text-stone-900">{{ product.name }}</h3>
                        <span
                          class="rounded-full px-2 py-0.5 text-[11px] font-bold"
                          [class]="product.available
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-stone-200 text-stone-600'"
                        >
                          {{ product.available ? 'Ativo' : 'Pausado' }}
                        </span>
                      </div>
                      <p class="text-xs text-stone-500">
                        {{ product.categoryName }} •
                        <span class="font-mono font-bold text-brand-700">
                          {{ product.price | currency:'BRL':'symbol':'1.2-2' }}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div class="flex items-center gap-1.5">
                    <button
                      type="button"
                      (click)="toggleAvailabilityMutation.mutate(product.id)"
                      [title]="product.available ? 'Pausar no cardápio' : 'Ativar no cardápio'"
                      class="inline-flex items-center gap-1 rounded-xl border border-stone-200 px-2.5 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100"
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
                      title="Editar produto"
                      class="rounded-xl border border-stone-200 p-2 text-stone-600 hover:border-brand-400 hover:text-brand-700"
                    >
                      <lucide-icon [img]="icons.Edit3" class="h-3.5 w-3.5"></lucide-icon>
                    </button>

                    <button
                      type="button"
                      (click)="deleteProductMutation.mutate(product.id)"
                      title="Excluir produto"
                      class="rounded-xl border border-red-200 p-2 text-red-600 hover:bg-red-50"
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
    LayoutDashboard,
    BarChart3,
    Package,
    DollarSign,
    TrendingUp,
    ShoppingBag,
    Receipt,
    Plus,
    FolderPlus,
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

  // Dados reativos do Gráfico de Barras (Top 5 Produtos)
  readonly topProductsChartData = computed<ChartData<'bar'>>(() => {
    const items = this.dashboardQuery.data()?.topProducts ?? [];
    return {
      labels: items.map((p) => p.productName),
      datasets: [
        {
          label: 'Unidades vendidas',
          data: items.map((p) => p.unitsSold),
          backgroundColor: '#ea580c',
          borderRadius: 8,
        },
      ],
    };
  });

  // Dados reativos do Gráfico Doughnut (Pedidos por Status)
  readonly statusChartData = computed<ChartData<'doughnut'>>(() => {
    const map = this.dashboardQuery.data()?.ordersByStatus;
    return {
      labels: ['Recebidos', 'Em Preparo', 'Prontos', 'Concluídos', 'Cancelados'],
      datasets: [
        {
          data: [
            map?.RECEIVED ?? 0,
            map?.PREPARING ?? 0,
            map?.READY ?? 0,
            map?.COMPLETED ?? 0,
            map?.CANCELED ?? 0,
          ],
          backgroundColor: ['#f59e0b', '#3b82f6', '#10b981', '#1c1917', '#ef4444'],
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
          ? `Produto "${saved.name}" atualizado!`
          : `Produto "${saved.name}" cadastrado no cardápio!`
      );
      this.cancelEdit();
    },
    onError: (err) => toast.error(extractApiErrorMessage(err)),
  }));

  readonly toggleAvailabilityMutation = injectMutation(() => ({
    mutationFn: (id: number) => lanchoneteApi.toggleProductAvailability(id),
    onSuccess: (updated) => {
      this.invalidateCatalog();
      toast.info(
        updated.available
          ? `"${updated.name}" reativado no cardápio.`
          : `"${updated.name}" pausado no cardápio.`
      );
    },
    onError: (err) => toast.error(extractApiErrorMessage(err)),
  }));

  readonly deleteProductMutation = injectMutation(() => ({
    mutationFn: (id: number) => lanchoneteApi.deleteProduct(id),
    onSuccess: () => {
      this.invalidateCatalog();
      toast.success('Produto removido com sucesso.');
    },
    onError: (err) => toast.error(extractApiErrorMessage(err)),
  }));

  readonly createCategoryMutation = injectMutation(() => ({
    mutationFn: (payload: { name: string; description?: string; displayOrder: number }) =>
      lanchoneteApi.createCategory(payload),
    onSuccess: (created) => {
      this.queryClient.invalidateQueries({ queryKey: QUERY_KEYS.categories });
      this.categoryForm.reset({ name: '', description: '', displayOrder: 5 });
      toast.success(`Categoria "${created.name}" criada!`);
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
