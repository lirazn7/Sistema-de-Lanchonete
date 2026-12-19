import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, input, output } from '@angular/core';
import { injectQuery } from '@tanstack/angular-query-experimental';
import {
  CheckCircle2,
  ChefHat,
  Clock,
  LucideAngularModule,
  PackageCheck,
  X,
} from 'lucide-angular';
import {
  ORDER_STATUS_LABELS,
  Order,
  OrderStatus,
  PAYMENT_METHOD_LABELS,
} from '../../core/models/api.models';
import { QUERY_KEYS, lanchoneteApi } from '../../state/api.services';

const STATUS_STEPS: { status: OrderStatus; label: string }[] = [
  { status: 'RECEIVED', label: 'Recebido' },
  { status: 'PREPARING', label: 'Em Preparo' },
  { status: 'READY', label: 'Pronto' },
  { status: 'COMPLETED', label: 'Entregue' },
];

@Component({
  selector: 'app-order-tracker',
  standalone: true,
  imports: [CurrencyPipe, LucideAngularModule],
  template: `
    @if (orderQuery.data(); as order) {
      <section class="mb-8 overflow-hidden rounded-2xl border border-brand-200 bg-white shadow-sm">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-brand-100 bg-brand-50/70 px-5 py-4">
          <div class="flex items-center gap-3">
            <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
              <lucide-icon [img]="icons.ChefHat" class="h-5 w-5"></lucide-icon>
            </div>
            <div>
              <div class="flex items-center gap-2">
                <span class="font-mono text-base font-extrabold text-stone-900">{{ order.code }}</span>
                <span
                  class="rounded-full px-2.5 py-0.5 text-xs font-bold"
                  [class]="order.status === 'CANCELED'
                    ? 'bg-red-100 text-red-700'
                    : order.status === 'READY' || order.status === 'COMPLETED'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-brand-100 text-brand-800'"
                >
                  {{ statusLabels[order.status] }}
                </span>
              </div>
              <p class="text-xs text-stone-600">
                Cliente: <strong>{{ order.customerName }}</strong> • {{ order.tableOrCounter || 'Balcão' }} •
                {{ paymentLabels[order.paymentMethod] }}
              </p>
            </div>
          </div>

          <div class="flex items-center gap-3">
            <span class="font-mono text-sm font-bold text-brand-700">
              {{ order.totalAmount | currency:'BRL':'symbol':'1.2-2' }}
            </span>
            <button
              type="button"
              (click)="dismiss.emit()"
              title="Fechar acompanhamento"
              class="rounded-lg p-1.5 text-stone-400 transition hover:bg-stone-200/70 hover:text-stone-700"
            >
              <lucide-icon [img]="icons.X" class="h-4 w-4"></lucide-icon>
            </button>
          </div>
        </div>

        <div class="p-5">
          @if (order.status === 'CANCELED') {
            <p class="text-sm font-medium text-red-600">
              Este pedido foi cancelado pela equipe. Você pode montar um novo pedido no cardápio abaixo.
            </p>
          } @else {
            <div class="grid grid-cols-4 gap-2">
              @for (step of steps; track step.status; let idx = $index) {
                <div class="flex flex-col items-center text-center">
                  <div
                    class="flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition"
                    [class]="idx <= currentStepIndex()
                      ? 'bg-brand-600 text-white shadow-sm'
                      : 'bg-stone-100 text-stone-400'"
                  >
                    @if (idx < currentStepIndex()) {
                      <lucide-icon [img]="icons.CheckCircle2" class="h-4 w-4"></lucide-icon>
                    } @else if (idx === 3) {
                      <lucide-icon [img]="icons.PackageCheck" class="h-4 w-4"></lucide-icon>
                    } @else {
                      <lucide-icon [img]="icons.Clock" class="h-4 w-4"></lucide-icon>
                    }
                  </div>
                  <span
                    class="mt-1.5 text-[11px] font-semibold sm:text-xs"
                    [class]="idx <= currentStepIndex() ? 'text-stone-900' : 'text-stone-400'"
                  >
                    {{ step.label }}
                  </span>
                </div>
              }
            </div>
          }

          <div class="mt-4 flex flex-wrap gap-2 border-t border-stone-100 pt-3">
            @for (item of order.items; track item.id) {
              <span class="rounded-lg bg-stone-100 px-2.5 py-1 text-xs font-medium text-stone-700">
                {{ item.quantity }}x {{ item.productName }}
                @if (item.notes) {
                  <span class="text-stone-500">({{ item.notes }})</span>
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

  readonly icons = { CheckCircle2, ChefHat, Clock, PackageCheck, X };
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
