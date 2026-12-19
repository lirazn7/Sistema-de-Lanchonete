import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { injectMutation, injectQuery, injectQueryClient } from '@tanstack/angular-query-experimental';
import { LucideAngularModule, RefreshCw, X } from 'lucide-angular';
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
    <div class="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <header class="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
        <div>
          <h1 class="font-display text-3xl font-extrabold tracking-tight text-espresso">
            Comandas da cozinha
          </h1>
          <p class="mt-1 text-sm text-espresso-muted">
            <span class="tabular-nums font-semibold text-espresso">{{ totalActive() }}</span>
            {{ totalActive() === 1 ? 'pedido em andamento agora' : 'pedidos em andamento agora' }}
          </p>
        </div>

        <button
          type="button"
          (click)="ordersQuery.refetch()"
          [disabled]="ordersQuery.isFetching()"
          class="inline-flex items-center gap-2 rounded-lg border border-line bg-porcelain px-3.5 py-2 text-xs font-semibold text-espresso transition-colors hover:border-espresso/40 disabled:opacity-60"
        >
          <lucide-icon [img]="icons.RefreshCw" class="h-3.5 w-3.5" [class.animate-spin]="ordersQuery.isFetching()"></lucide-icon>
          Atualizar fila
        </button>
      </header>

      @if (ordersQuery.isPending()) {
        <div class="grid gap-6 lg:grid-cols-3">
          @for (col of [1, 2, 3]; track col) {
            <div class="h-80 animate-pulse rounded-2xl border border-line bg-porcelain"></div>
          }
        </div>
      } @else {
        <div class="grid gap-6 lg:grid-cols-3">
          <!-- TRILHO 1: NOVOS PEDIDOS -->
          <section class="flex flex-col rounded-2xl border border-line bg-porcelain p-4">
            <div class="mb-4 flex items-center justify-between border-b-2 border-lira-mustard pb-3">
              <h2 class="font-display text-base font-bold text-espresso">Novos pedidos</h2>
              <span class="tabular-nums rounded-md bg-lira-mustard-soft px-2.5 py-0.5 text-xs font-bold text-espresso">
                {{ receivedOrders().length }}
              </span>
            </div>

            <div class="space-y-3">
              @for (order of receivedOrders(); track order.id) {
                <article class="rounded-xl border border-line bg-counter p-4">
                  <div class="flex items-baseline justify-between gap-2">
                    <span class="tabular-nums font-display text-lg font-extrabold text-espresso">
                      {{ order.code }}
                    </span>
                    <span class="tabular-nums text-xs text-espresso-muted">
                      {{ order.createdAt | date:'HH:mm' }}
                    </span>
                  </div>
                  <p class="text-xs font-medium text-espresso-muted">
                    {{ order.customerName }} ({{ order.tableOrCounter || 'Balcão' }})
                  </p>

                  <ul class="mt-3 space-y-2 border-y border-line py-3 text-sm">
                    @for (item of order.items; track item.id) {
                      <li>
                        <span class="font-semibold text-espresso">
                          <span class="tabular-nums text-lira-red">{{ item.quantity }}x</span> {{ item.productName }}
                        </span>
                        @if (item.notes) {
                          <p class="mt-1 rounded-md bg-lira-mustard-soft px-2 py-1 text-xs font-medium text-espresso">
                            {{ item.notes }}
                          </p>
                        }
                      </li>
                    }
                  </ul>

                  <div class="mt-3 flex items-center justify-between text-xs text-espresso-muted">
                    <span>{{ paymentLabels[order.paymentMethod] }}</span>
                    <span class="tabular-nums font-bold text-espresso">
                      {{ order.totalAmount | currency:'BRL':'symbol':'1.2-2' }}
                    </span>
                  </div>

                  <div class="mt-3 flex gap-2">
                    <button
                      type="button"
                      (click)="moveOrder(order.id, 'PREPARING')"
                      [disabled]="statusMutation.isPending()"
                      class="flex-1 rounded-lg bg-espresso py-2 text-xs font-semibold text-white transition-colors hover:bg-espresso/90 disabled:opacity-60"
                    >
                      Iniciar preparo
                    </button>
                    <button
                      type="button"
                      (click)="moveOrder(order.id, 'CANCELED')"
                      [disabled]="statusMutation.isPending()"
                      aria-label="Cancelar pedido"
                      title="Cancelar pedido"
                      class="rounded-lg border border-line bg-porcelain px-2.5 text-espresso-muted transition-colors hover:border-lira-red hover:text-lira-red"
                    >
                      <lucide-icon [img]="icons.X" class="h-4 w-4"></lucide-icon>
                    </button>
                  </div>
                </article>
              } @empty {
                <p class="py-10 text-center text-sm text-espresso-soft">
                  Sem pedidos aguardando.
                </p>
              }
            </div>
          </section>

          <!-- TRILHO 2: NA CHAPA / EM PREPARO -->
          <section class="flex flex-col rounded-2xl border border-line bg-porcelain p-4">
            <div class="mb-4 flex items-center justify-between border-b-2 border-lira-red pb-3">
              <h2 class="font-display text-base font-bold text-espresso">Na chapa</h2>
              <span class="tabular-nums rounded-md bg-lira-red-soft px-2.5 py-0.5 text-xs font-bold text-lira-red">
                {{ preparingOrders().length }}
              </span>
            </div>

            <div class="space-y-3">
              @for (order of preparingOrders(); track order.id) {
                <article class="rounded-xl border border-line bg-counter p-4">
                  <div class="flex items-baseline justify-between gap-2">
                    <span class="tabular-nums font-display text-lg font-extrabold text-espresso">
                      {{ order.code }}
                    </span>
                    <span class="tabular-nums text-xs text-espresso-muted">
                      {{ order.createdAt | date:'HH:mm' }}
                    </span>
                  </div>
                  <p class="text-xs font-medium text-espresso-muted">
                    {{ order.customerName }} ({{ order.tableOrCounter || 'Balcão' }})
                  </p>

                  <ul class="mt-3 space-y-2 border-y border-line py-3 text-sm">
                    @for (item of order.items; track item.id) {
                      <li>
                        <span class="font-semibold text-espresso">
                          <span class="tabular-nums text-lira-red">{{ item.quantity }}x</span> {{ item.productName }}
                        </span>
                        @if (item.notes) {
                          <p class="mt-1 rounded-md bg-lira-mustard-soft px-2 py-1 text-xs font-medium text-espresso">
                            {{ item.notes }}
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
                      class="flex-1 rounded-lg bg-lira-red py-2 text-xs font-semibold text-white transition-colors hover:bg-lira-red-dark disabled:opacity-60"
                    >
                      Marcar pronto
                    </button>
                    <button
                      type="button"
                      (click)="moveOrder(order.id, 'CANCELED')"
                      [disabled]="statusMutation.isPending()"
                      aria-label="Cancelar pedido"
                      title="Cancelar pedido"
                      class="rounded-lg border border-line bg-porcelain px-2.5 text-espresso-muted transition-colors hover:border-lira-red hover:text-lira-red"
                    >
                      <lucide-icon [img]="icons.X" class="h-4 w-4"></lucide-icon>
                    </button>
                  </div>
                </article>
              } @empty {
                <p class="py-10 text-center text-sm text-espresso-soft">
                  Nenhum prato na chapa agora.
                </p>
              }
            </div>
          </section>

          <!-- TRILHO 3: PRONTOS NO BALCÃO -->
          <section class="flex flex-col rounded-2xl border border-line bg-porcelain p-4">
            <div class="mb-4 flex items-center justify-between border-b-2 border-lira-mint pb-3">
              <h2 class="font-display text-base font-bold text-espresso">Prontos no balcão</h2>
              <span class="tabular-nums rounded-md bg-lira-mint-soft px-2.5 py-0.5 text-xs font-bold text-lira-mint">
                {{ readyOrders().length }}
              </span>
            </div>

            <div class="space-y-3">
              @for (order of readyOrders(); track order.id) {
                <article class="rounded-xl border border-line bg-counter p-4">
                  <div class="flex items-baseline justify-between gap-2">
                    <span class="tabular-nums font-display text-lg font-extrabold text-lira-mint">
                      {{ order.code }}
                    </span>
                    <span class="tabular-nums text-xs text-espresso-muted">
                      {{ order.createdAt | date:'HH:mm' }}
                    </span>
                  </div>
                  <p class="text-xs font-medium text-espresso-muted">
                    {{ order.customerName }} ({{ order.tableOrCounter || 'Balcão' }})
                  </p>

                  <ul class="mt-3 space-y-1.5 border-y border-line py-3 text-sm">
                    @for (item of order.items; track item.id) {
                      <li class="font-medium text-espresso">
                        <span class="tabular-nums font-bold text-lira-mint">{{ item.quantity }}x</span>
                        {{ item.productName }}
                      </li>
                    }
                  </ul>

                  <button
                    type="button"
                    (click)="moveOrder(order.id, 'COMPLETED')"
                    [disabled]="statusMutation.isPending()"
                    class="mt-3 w-full rounded-lg bg-lira-mint py-2 text-xs font-semibold text-white transition-colors hover:opacity-90 disabled:opacity-60"
                  >
                    Entregar pedido
                  </button>
                </article>
              } @empty {
                <p class="py-10 text-center text-sm text-espresso-soft">
                  Nenhuma comanda aguardando retirada.
                </p>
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

  readonly icons = { RefreshCw, X };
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

      toast.success(`Pedido ${updated.code}: ${ORDER_STATUS_LABELS[updated.status]}.`);
    },
    onError: (err) => {
      toast.error(extractApiErrorMessage(err, 'Não foi possível atualizar o status do pedido.'));
    },
  }));

  moveOrder(id: number, status: OrderStatus): void {
    this.statusMutation.mutate({ id, status });
  }
}
