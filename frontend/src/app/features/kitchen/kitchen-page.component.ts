import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { injectMutation, injectQuery, injectQueryClient } from '@tanstack/angular-query-experimental';
import {
  CheckCircle2,
  ChefHat,
  Clock,
  Flame,
  LucideAngularModule,
  PackageCheck,
  RefreshCw,
  XCircle,
} from 'lucide-angular';
import { toast } from 'ngx-sonner';
import { extractApiErrorMessage } from '../../core/http/api-client';
import {
  ORDER_STATUS_LABELS,
  Order,
  OrderStatus,
  PAYMENT_METHOD_LABELS,
} from '../../core/models/api.models';
import { QUERY_KEYS, lanchoneteApi } from '../../state/api.services';

@Component({
  selector: 'app-kitchen-page',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, LucideAngularModule],
  template: `
    <div class="mx-auto max-w-6xl px-4 py-8">
      <header class="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div class="flex items-center gap-3">
          <div class="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
            <lucide-icon [img]="icons.ChefHat" class="h-6 w-6"></lucide-icon>
          </div>
          <div>
            <h1 class="text-2xl font-extrabold tracking-tight text-stone-900">
              Cozinha — Quadro Kanban (KDS)
            </h1>
            <p class="text-xs text-stone-500">
              Atualização automática a cada 4 segundos via TanStack Query •
              <strong>{{ totalActive() }}</strong> {{ totalActive() === 1 ? 'pedido na fila' : 'pedidos na fila' }}
            </p>
          </div>
        </div>

        <button
          type="button"
          (click)="ordersQuery.refetch()"
          [disabled]="ordersQuery.isFetching()"
          class="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-4 py-2 text-xs font-bold text-stone-700 shadow-xs transition hover:border-brand-400 hover:text-brand-700 disabled:opacity-60"
        >
          <lucide-icon [img]="icons.RefreshCw" class="h-3.5 w-3.5" [class.animate-spin]="ordersQuery.isFetching()"></lucide-icon>
          Atualizar Fila
        </button>
      </header>

      @if (ordersQuery.isPending()) {
        <div class="grid gap-6 lg:grid-cols-3">
          @for (col of [1, 2, 3]; track col) {
            <div class="h-80 animate-pulse rounded-2xl border border-stone-200 bg-white p-4"></div>
          }
        </div>
      } @else {
        <div class="grid gap-6 lg:grid-cols-3">
          <!-- COLUNA 1: RECEBIDOS -->
          <section class="flex flex-col rounded-2xl border border-amber-200 bg-amber-50/40 p-4">
            <div class="mb-4 flex items-center justify-between">
              <div class="flex items-center gap-2">
                <lucide-icon [img]="icons.Clock" class="h-4 w-4 text-amber-600"></lucide-icon>
                <h2 class="text-sm font-extrabold uppercase tracking-wider text-amber-900">
                  Recebidos
                </h2>
              </div>
              <span class="rounded-full bg-amber-200 px-2.5 py-0.5 font-mono text-xs font-bold text-amber-900">
                {{ receivedOrders().length }}
              </span>
            </div>

            <div class="space-y-3">
              @for (order of receivedOrders(); track order.id) {
                <article class="rounded-2xl border border-amber-200 bg-white p-4 shadow-xs">
                  <div class="flex items-start justify-between">
                    <div>
                      <span class="font-mono text-base font-extrabold text-stone-900">{{ order.code }}</span>
                      <p class="text-xs font-semibold text-stone-700">
                        {{ order.customerName }} • {{ order.tableOrCounter || 'Balcão' }}
                      </p>
                    </div>
                    <span class="font-mono text-[11px] text-stone-400">
                      {{ order.createdAt | date:'HH:mm' }}
                    </span>
                  </div>

                  <ul class="mt-3 space-y-1.5 border-y border-stone-100 py-2.5 text-sm">
                    @for (item of order.items; track item.id) {
                      <li>
                        <div class="flex items-center justify-between">
                          <span class="font-semibold text-stone-800">
                            <span class="font-mono text-brand-700">{{ item.quantity }}x</span> {{ item.productName }}
                          </span>
                        </div>
                        @if (item.notes) {
                          <p class="mt-0.5 rounded-md bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-900">
                            Obs: {{ item.notes }}
                          </p>
                        }
                      </li>
                    }
                  </ul>

                  <div class="mt-3 flex items-center justify-between text-xs text-stone-500">
                    <span>{{ paymentLabels[order.paymentMethod] }}</span>
                    <span class="font-mono font-bold text-stone-900">
                      {{ order.totalAmount | currency:'BRL':'symbol':'1.2-2' }}
                    </span>
                  </div>

                  <div class="mt-3 flex gap-2">
                    <button
                      type="button"
                      (click)="moveOrder(order.id, 'PREPARING')"
                      [disabled]="statusMutation.isPending()"
                      class="flex-1 rounded-xl bg-amber-600 py-2 text-xs font-bold text-white transition hover:bg-amber-700 disabled:opacity-60"
                    >
                      Iniciar Preparo ➔
                    </button>
                    <button
                      type="button"
                      (click)="moveOrder(order.id, 'CANCELED')"
                      [disabled]="statusMutation.isPending()"
                      title="Cancelar pedido"
                      class="rounded-xl border border-red-200 px-2.5 text-red-600 transition hover:bg-red-50"
                    >
                      <lucide-icon [img]="icons.XCircle" class="h-4 w-4"></lucide-icon>
                    </button>
                  </div>
                </article>
              } @empty {
                <div class="rounded-xl border border-dashed border-amber-200 py-10 text-center text-xs text-amber-700/70">
                  Nenhum pedido aguardando início.
                </div>
              }
            </div>
          </section>

          <!-- COLUNA 2: EM PREPARO -->
          <section class="flex flex-col rounded-2xl border border-blue-200 bg-blue-50/40 p-4">
            <div class="mb-4 flex items-center justify-between">
              <div class="flex items-center gap-2">
                <lucide-icon [img]="icons.Flame" class="h-4 w-4 text-blue-600"></lucide-icon>
                <h2 class="text-sm font-extrabold uppercase tracking-wider text-blue-900">
                  Em Preparo
                </h2>
              </div>
              <span class="rounded-full bg-blue-200 px-2.5 py-0.5 font-mono text-xs font-bold text-blue-900">
                {{ preparingOrders().length }}
              </span>
            </div>

            <div class="space-y-3">
              @for (order of preparingOrders(); track order.id) {
                <article class="rounded-2xl border border-blue-200 bg-white p-4 shadow-xs">
                  <div class="flex items-start justify-between">
                    <div>
                      <span class="font-mono text-base font-extrabold text-stone-900">{{ order.code }}</span>
                      <p class="text-xs font-semibold text-stone-700">
                        {{ order.customerName }} • {{ order.tableOrCounter || 'Balcão' }}
                      </p>
                    </div>
                    <span class="font-mono text-[11px] text-stone-400">
                      {{ order.createdAt | date:'HH:mm' }}
                    </span>
                  </div>

                  <ul class="mt-3 space-y-1.5 border-y border-stone-100 py-2.5 text-sm">
                    @for (item of order.items; track item.id) {
                      <li>
                        <span class="font-semibold text-stone-800">
                          <span class="font-mono text-blue-700">{{ item.quantity }}x</span> {{ item.productName }}
                        </span>
                        @if (item.notes) {
                          <p class="mt-0.5 rounded-md bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-900">
                            Obs: {{ item.notes }}
                          </p>
                        }
                      </li>
                    }
                  </ul>

                  <div class="mt-3 flex gap-2">
                    <button
                      type="button"
                      (click)="moveOrder(order.id, 'READY')"
                      [disabled]="statusMutation.isPending()"
                      class="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-blue-600 py-2 text-xs font-bold text-white transition hover:bg-blue-700 disabled:opacity-60"
                    >
                      <lucide-icon [img]="icons.CheckCircle2" class="h-3.5 w-3.5"></lucide-icon>
                      Marcar Pronto ➔
                    </button>
                    <button
                      type="button"
                      (click)="moveOrder(order.id, 'CANCELED')"
                      [disabled]="statusMutation.isPending()"
                      title="Cancelar pedido"
                      class="rounded-xl border border-red-200 px-2.5 text-red-600 transition hover:bg-red-50"
                    >
                      <lucide-icon [img]="icons.XCircle" class="h-4 w-4"></lucide-icon>
                    </button>
                  </div>
                </article>
              } @empty {
                <div class="rounded-xl border border-dashed border-blue-200 py-10 text-center text-xs text-blue-700/70">
                  Chapa livre no momento.
                </div>
              }
            </div>
          </section>

          <!-- COLUNA 3: PRONTOS PARA RETIRADA -->
          <section class="flex flex-col rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4">
            <div class="mb-4 flex items-center justify-between">
              <div class="flex items-center gap-2">
                <lucide-icon [img]="icons.PackageCheck" class="h-4 w-4 text-emerald-600"></lucide-icon>
                <h2 class="text-sm font-extrabold uppercase tracking-wider text-emerald-900">
                  Prontos p/ Retirada
                </h2>
              </div>
              <span class="rounded-full bg-emerald-200 px-2.5 py-0.5 font-mono text-xs font-bold text-emerald-900">
                {{ readyOrders().length }}
              </span>
            </div>

            <div class="space-y-3">
              @for (order of readyOrders(); track order.id) {
                <article class="rounded-2xl border border-emerald-200 bg-white p-4 shadow-xs">
                  <div class="flex items-start justify-between">
                    <div>
                      <span class="font-mono text-base font-extrabold text-emerald-800">{{ order.code }}</span>
                      <p class="text-xs font-semibold text-stone-700">
                        {{ order.customerName }} • {{ order.tableOrCounter || 'Balcão' }}
                      </p>
                    </div>
                    <span class="font-mono text-[11px] text-stone-400">
                      {{ order.createdAt | date:'HH:mm' }}
                    </span>
                  </div>

                  <ul class="mt-3 space-y-1 border-y border-stone-100 py-2.5 text-sm">
                    @for (item of order.items; track item.id) {
                      <li class="font-medium text-stone-700">
                        <span class="font-mono font-bold text-emerald-700">{{ item.quantity }}x</span>
                        {{ item.productName }}
                      </li>
                    }
                  </ul>

                  <button
                    type="button"
                    (click)="moveOrder(order.id, 'COMPLETED')"
                    [disabled]="statusMutation.isPending()"
                    class="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:opacity-60"
                  >
                    <lucide-icon [img]="icons.PackageCheck" class="h-4 w-4"></lucide-icon>
                    Entregar e Concluir
                  </button>
                </article>
              } @empty {
                <div class="rounded-xl border border-dashed border-emerald-200 py-10 text-center text-xs text-emerald-700/70">
                  Nenhum pedido aguardando retirada.
                </div>
              }
            </div>
          </section>
        </div>
      }
    </div>
  `,
})
export class KitchenPageComponent {
  private readonly queryClient = injectQueryClient();

  readonly icons = { ChefHat, Clock, Flame, CheckCircle2, PackageCheck, RefreshCw, XCircle };
  readonly paymentLabels = PAYMENT_METHOD_LABELS;

  readonly ordersQuery = injectQuery<Order[]>(() => ({
    queryKey: QUERY_KEYS.orders(true),
    queryFn: () => lanchoneteApi.getOrders(true),
    refetchInterval: 4000,
  }));

  readonly receivedOrders = computed(() =>
    (this.ordersQuery.data() ?? []).filter((o) => o.status === 'RECEIVED')
  );
  readonly preparingOrders = computed(() =>
    (this.ordersQuery.data() ?? []).filter((o) => o.status === 'PREPARING')
  );
  readonly readyOrders = computed(() =>
    (this.ordersQuery.data() ?? []).filter((o) => o.status === 'READY')
  );
  readonly totalActive = computed(() => (this.ordersQuery.data() ?? []).length);

  readonly statusMutation = injectMutation(() => ({
    mutationFn: ({ id, status }: { id: number; status: OrderStatus }) =>
      lanchoneteApi.updateOrderStatus(id, status),
    onSuccess: (updated) => {
      this.queryClient.invalidateQueries({ queryKey: QUERY_KEYS.orders(true) });
      this.queryClient.invalidateQueries({ queryKey: QUERY_KEYS.orders(false) });
      this.queryClient.invalidateQueries({ queryKey: QUERY_KEYS.orderById(updated.id) });
      this.queryClient.invalidateQueries({ queryKey: QUERY_KEYS.dashboard });

      toast.success(`Pedido ${updated.code} movido para "${ORDER_STATUS_LABELS[updated.status]}"`);
    },
    onError: (err) => {
      toast.error(extractApiErrorMessage(err, 'Erro ao atualizar status do pedido.'));
    },
  }));

  moveOrder(id: number, status: OrderStatus): void {
    this.statusMutation.mutate({ id, status });
  }
}
