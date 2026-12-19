import { CurrencyPipe } from '@angular/common';
import { Component, computed, input, output } from '@angular/core';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { Check, LucideAngularModule, X } from 'lucide-angular';
import {
  ORDER_STATUS_LABELS,
  Order,
  OrderStatus,
  PAYMENT_METHOD_LABELS,
} from '../../core/models/api.models';
import { QUERY_KEYS, lanchoneteApi } from '../../state/api.services';

const STATUS_STEPS: { status: OrderStatus; label: string }[] = [
  { status: 'RECEIVED', label: 'Recebido' },
  { status: 'PREPARING', label: 'Na chapa' },
  { status: 'READY', label: 'Pronto no balcão' },
  { status: 'COMPLETED', label: 'Entregue' },
];

@Component({
  selector: 'app-order-tracker',
  standalone: true,
  imports: [CurrencyPipe, LucideAngularModule],
  template: `
    @if (orderQuery.data(); as order) {
      <section class="mb-8 rounded-2xl border border-line bg-porcelain p-5 sm:p-6">
        <div class="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-4">
          <div>
            <div class="flex flex-wrap items-center gap-2.5">
              <span class="tabular-nums font-display text-xl font-extrabold text-espresso">
                Senha {{ order.code }}
              </span>
              <span
                class="rounded-md px-2.5 py-0.5 text-xs font-semibold"
                [class]="order.status === 'CANCELED'
                  ? 'bg-lira-red-soft text-lira-red'
                  : order.status === 'READY' || order.status === 'COMPLETED'
                    ? 'bg-lira-mint-soft text-lira-mint'
                    : 'bg-lira-mustard-soft text-espresso'"
              >
                {{ statusLabels[order.status] }}
              </span>
            </div>
            <p class="mt-1 text-sm text-espresso-muted">
              Para {{ order.customerName }} ({{ order.tableOrCounter || 'Balcão' }}) com pagamento em {{ paymentLabels[order.paymentMethod] }}
            </p>
          </div>

          <div class="flex items-center gap-3">
            <span class="tabular-nums text-base font-bold text-espresso">
              {{ order.totalAmount | currency:'BRL':'symbol':'1.2-2' }}
            </span>
            <button
              type="button"
              (click)="dismiss.emit()"
              aria-label="Ocultar acompanhamento do pedido"
              class="rounded-lg p-1.5 text-espresso-muted transition-colors hover:bg-counter hover:text-espresso"
            >
              <lucide-icon [img]="icons.X" class="h-4 w-4"></lucide-icon>
            </button>
          </div>
        </div>

        <div class="pt-5">
          @if (order.status === 'CANCELED') {
            <p class="text-sm font-medium text-lira-red">
              Este pedido foi cancelado pela cozinha. Você pode montar um novo pedido abaixo.
            </p>
          } @else {
            <ol class="grid grid-cols-2 gap-3 sm:grid-cols-4">
              @for (step of steps; track step.status; let idx = $index) {
                <li class="flex flex-col gap-2">
                  <div
                    class="h-1.5 w-full rounded-full transition-colors"
                    [class]="idx <= currentStepIndex() ? 'bg-lira-mint' : 'bg-line'"
                  ></div>
                  <div class="flex items-center gap-1.5">
                    @if (idx <= currentStepIndex()) {
                      <lucide-icon [img]="icons.Check" class="h-3.5 w-3.5 shrink-0 text-lira-mint"></lucide-icon>
                    }
                    <span
                      class="text-xs font-medium"
                      [class]="idx <= currentStepIndex() ? 'font-semibold text-espresso' : 'text-espresso-soft'"
                    >
                      {{ step.label }}
                    </span>
                  </div>
                </li>
              }
            </ol>
          }

          <div class="mt-4 flex flex-wrap gap-2 border-t border-line/70 pt-3">
            @for (item of order.items; track item.id) {
              <span class="rounded-md bg-counter px-2.5 py-1 text-xs font-medium text-espresso">
                <span class="tabular-nums font-bold">{{ item.quantity }}x</span> {{ item.productName }}
                @if (item.notes) {
                  <span class="text-espresso-muted">({{ item.notes }})</span>
                }
              </span>
            }
          </div>
        </div>
      </section>
    }
  `,
})
export class OrderTrackerComponent {
  readonly orderId = input.required<number>();
  readonly dismiss = output<void>();

  readonly icons = { Check, X };
  readonly steps = STATUS_STEPS;
  readonly statusLabels = ORDER_STATUS_LABELS;
  readonly paymentLabels = PAYMENT_METHOD_LABELS;

  readonly orderQuery = injectQuery<Order>(() => ({
    queryKey: QUERY_KEYS.orderById(this.orderId()),
    queryFn: () => lanchoneteApi.getOrderById(this.orderId()),
    refetchInterval: 5000,
  }));

  readonly currentStepIndex = computed(() => {
    const status = this.orderQuery.data()?.status;
    return STATUS_STEPS.findIndex((s) => s.status === status);
  });
}
