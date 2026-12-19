import { A11yModule } from '@angular/cdk/a11y';
import { CurrencyPipe } from '@angular/common';
import {
  Component,
  ElementRef,
  HostListener,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { injectMutation, injectQueryClient } from '@tanstack/angular-query-experimental';
import {
  Banknote,
  CreditCard,
  LucideAngularModule,
  Minus,
  Plus,
  QrCode,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-angular';
import { animate } from 'motion';
import { toast } from 'ngx-sonner';
import { z } from 'zod';
import { extractApiErrorMessage } from '../../core/http/api-client';
import { PaymentMethod } from '../../core/models/api.models';
import { QUERY_KEYS, lanchoneteApi } from '../../state/api.services';
import { CartStore } from '../../state/cart.store';

const checkoutSchema = z.object({
  customerName: z
    .string()
    .trim()
    .min(2, 'Digite seu nome para chamarmos sua senha')
    .max(80, 'Nome muito longo'),
  tableOrCounter: z.string().trim().max(40, 'Máximo de 40 caracteres').optional(),
  paymentMethod: z.enum(['PIX', 'CREDIT_CARD', 'DEBIT_CARD', 'CASH']),
});

@Component({
  selector: 'app-cart-drawer',
  standalone: true,
  imports: [A11yModule, CurrencyPipe, ReactiveFormsModule, LucideAngularModule],
  template: `
    @if (cart.isOpen()) {
      <div class="fixed inset-0 z-50 flex justify-end">
        <div
          class="fixed inset-0 bg-espresso/45 backdrop-blur-xs"
          (click)="cart.closeDrawer()"
        ></div>

        <aside
          #drawerPanel
          cdkTrapFocus
          [cdkTrapFocusAutoCapture]="true"
          role="dialog"
          aria-modal="true"
          aria-label="Sua sacola de pedido"
          class="relative z-10 flex h-[100dvh] w-full max-w-md flex-col border-l border-line bg-porcelain shadow-2xl"
        >
          <header class="flex items-center justify-between border-b border-line px-6 py-4">
            <div>
              <h2 class="font-display text-lg font-bold text-espresso">Sua sacola</h2>
              <p class="text-xs text-espresso-muted">
                {{ cart.itemCount() }} {{ cart.itemCount() === 1 ? 'item selecionado' : 'itens selecionados' }}
              </p>
            </div>

            <button
              type="button"
              (click)="cart.closeDrawer()"
              aria-label="Fechar sacola"
              class="rounded-lg p-2 text-espresso-muted transition-colors hover:bg-counter hover:text-espresso"
            >
              <lucide-icon [img]="icons.X" class="h-5 w-5"></lucide-icon>
            </button>
          </header>

          @if (cart.items().length === 0) {
            <div class="flex flex-1 flex-col items-center justify-center px-8 text-center">
              <div class="flex h-14 w-14 items-center justify-center rounded-xl bg-counter text-espresso-soft">
                <lucide-icon [img]="icons.ShoppingBag" class="h-7 w-7"></lucide-icon>
              </div>
              <h3 class="mt-4 font-display text-lg font-bold text-espresso">A sacola está vazia</h3>
              <p class="mt-1 text-sm text-espresso-muted">
                Escolha seus salgados, lanches ou bebidas no cardápio para montar seu pedido.
              </p>
              <button
                type="button"
                (click)="cart.closeDrawer()"
                class="mt-6 rounded-xl bg-lira-red px-5 py-2.5 text-sm font-semibold text-white hover:bg-lira-red-dark"
              >
                Voltar ao cardápio
              </button>
            </div>
          } @else {
            <div class="flex-1 overflow-y-auto px-6 py-5">
              <div class="divide-y divide-line">
                @for (entry of cart.items(); track entry.product.id) {
                  <div class="py-4 first:pt-0">
                    <div class="flex items-start justify-between gap-3">
                      <div class="min-w-0 flex-1">
                        <h4 class="truncate text-sm font-bold text-espresso">
                          {{ entry.product.name }}
                        </h4>
                        <p class="tabular-nums mt-0.5 text-sm font-semibold text-lira-red">
                          {{ entry.product.price * entry.quantity | currency:'BRL':'symbol':'1.2-2' }}
                          <span class="text-xs font-normal text-espresso-soft">
                            ({{ entry.product.price | currency:'BRL':'symbol':'1.2-2' }} cada)
                          </span>
                        </p>
                      </div>

                      <div class="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          (click)="cart.decrementItem(entry.product.id)"
                          aria-label="Diminuir quantidade"
                          class="flex h-9 w-9 items-center justify-center rounded-md border border-line bg-counter text-espresso hover:border-espresso/40 sm:h-7 sm:w-7"
                        >
                          <lucide-icon [img]="icons.Minus" class="h-3.5 w-3.5"></lucide-icon>
                        </button>
                        <span class="tabular-nums w-6 text-center text-sm font-bold text-espresso">
                          {{ entry.quantity }}
                        </span>
                        <button
                          type="button"
                          (click)="cart.incrementItem(entry.product.id)"
                          aria-label="Aumentar quantidade"
                          class="flex h-9 w-9 items-center justify-center rounded-md border border-line bg-counter text-espresso hover:border-espresso/40 sm:h-7 sm:w-7"
                        >
                          <lucide-icon [img]="icons.Plus" class="h-3.5 w-3.5"></lucide-icon>
                        </button>
                        <button
                          type="button"
                          (click)="cart.removeItem(entry.product.id)"
                          aria-label="Remover item"
                          class="ml-1 flex h-9 w-9 items-center justify-center rounded-md text-espresso-soft hover:bg-lira-red-soft hover:text-lira-red sm:h-7 sm:w-7"
                        >
                          <lucide-icon [img]="icons.Trash2" class="h-3.5 w-3.5"></lucide-icon>
                        </button>
                      </div>
                    </div>

                    <input
                      [id]="'cart-note-' + entry.product.id"
                      [name]="'cartNote_' + entry.product.id"
                      type="text"
                      aria-label="Observação para a chapa"
                      [value]="entry.notes"
                      (input)="onNotesInput(entry.product.id, $event)"
                      placeholder="Observação para a chapa (ex: sem picles, aquecer)"
                      class="mt-2.5 w-full rounded-lg border border-line bg-counter px-3 py-1.5 text-xs text-espresso placeholder:text-espresso-soft focus:border-espresso focus:bg-porcelain"
                    />
                  </div>
                }
              </div>

              <form [formGroup]="form" (ngSubmit)="submitOrder()" id="checkout-form" class="mt-4 space-y-4 border-t border-line pt-5">
                <h3 class="font-display text-sm font-bold text-espresso">
                  Retirada e pagamento
                </h3>

                <div>
                  <label for="checkout-customer-name" class="mb-1 block text-xs font-medium text-espresso-muted">Seu nome</label>
                  <input
                    id="checkout-customer-name"
                    name="customerName"
                    type="text"
                    autocomplete="name"
                    formControlName="customerName"
                    placeholder="Ex: Igor Lira"
                    class="w-full rounded-lg border border-line bg-porcelain px-3.5 py-2.5 text-sm text-espresso focus:border-espresso"
                  />
                  @if (fieldErrors().customerName) {
                    <p class="mt-1 text-xs font-medium text-lira-red">{{ fieldErrors().customerName }}</p>
                  }
                </div>

                <div>
                  <label for="checkout-table" class="mb-1 block text-xs font-medium text-espresso-muted">Onde entregar</label>
                  <input
                    id="checkout-table"
                    name="tableOrCounter"
                    type="text"
                    formControlName="tableOrCounter"
                    placeholder="Balcão ou número da mesa"
                    class="w-full rounded-lg border border-line bg-porcelain px-3.5 py-2.5 text-sm text-espresso focus:border-espresso"
                  />
                </div>

                <div>
                  <label class="mb-1.5 block text-xs font-medium text-espresso-muted">Forma de pagamento</label>
                  <div class="grid grid-cols-2 gap-2">
                    @for (option of paymentOptions; track option.value) {
                      <button
                        type="button"
                        (click)="form.controls.paymentMethod.setValue(option.value)"
                        [class]="form.controls.paymentMethod.value === option.value
                          ? 'flex items-center gap-2 rounded-lg border-2 border-lira-red bg-lira-red-soft px-3 py-2.5 text-xs font-bold text-lira-red'
                          : 'flex items-center gap-2 rounded-lg border border-line bg-porcelain px-3 py-2.5 text-xs font-medium text-espresso hover:border-espresso/40'"
                      >
                        <lucide-icon [img]="option.icon" class="h-4 w-4"></lucide-icon>
                        {{ option.label }}
                      </button>
                    }
                  </div>
                </div>
              </form>
            </div>

            <footer class="border-t border-line bg-counter px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6">
              <div class="mb-3 flex items-baseline justify-between">
                <span class="text-sm text-espresso-muted">Total do pedido</span>
                <span class="tabular-nums font-display text-2xl font-extrabold text-espresso">
                  {{ cart.totalAmount() | currency:'BRL':'symbol':'1.2-2' }}
                </span>
              </div>

              <button
                type="submit"
                form="checkout-form"
                [disabled]="createOrderMutation.isPending()"
                class="w-full rounded-xl bg-lira-red py-3 text-sm font-bold text-white transition-colors hover:bg-lira-red-dark disabled:opacity-60"
              >
                {{ createOrderMutation.isPending() ? 'Enviando pedido...' : 'Enviar pedido' }}
              </button>
            </footer>
          }
        </aside>
      </div>
    }
  `,
})
export class CartDrawerComponent {
  readonly cart = inject(CartStore);
  private readonly fb = inject(FormBuilder);
  private readonly queryClient = injectQueryClient();

  readonly drawerPanel = viewChild<ElementRef<HTMLElement>>('drawerPanel');
  readonly icons = { ShoppingBag, X, Plus, Minus, Trash2, QrCode, CreditCard, Banknote };
  readonly fieldErrors = signal<{ customerName?: string }>({});

  readonly paymentOptions: { value: PaymentMethod; label: string; icon: typeof QrCode }[] = [
    { value: 'PIX', label: 'Pix', icon: QrCode },
    { value: 'CREDIT_CARD', label: 'Crédito', icon: CreditCard },
    { value: 'DEBIT_CARD', label: 'Débito', icon: CreditCard },
    { value: 'CASH', label: 'Dinheiro', icon: Banknote },
  ];

  readonly form = this.fb.nonNullable.group({
    customerName: '',
    tableOrCounter: 'Balcão',
    paymentMethod: 'PIX' as PaymentMethod,
  });

  readonly createOrderMutation = injectMutation(() => ({
    mutationFn: () => {
      const { customerName, tableOrCounter, paymentMethod } = this.form.getRawValue();
      return lanchoneteApi.createOrder({
        customerName: customerName.trim(),
        tableOrCounter: tableOrCounter.trim() || 'Balcão',
        paymentMethod,
        items: this.cart.items().map((entry) => ({
          productId: entry.product.id,
          quantity: entry.quantity,
          notes: entry.notes.trim() || undefined,
        })),
      });
    },
    onSuccess: (createdOrder) => {
      this.cart.clearCart();
      this.cart.setActiveOrderId(createdOrder.id);
      this.cart.closeDrawer();
      this.form.reset({ customerName: '', tableOrCounter: 'Balcão', paymentMethod: 'PIX' });

      this.queryClient.invalidateQueries({ queryKey: QUERY_KEYS.orders(true) });
      this.queryClient.invalidateQueries({ queryKey: QUERY_KEYS.orders(false) });
      this.queryClient.invalidateQueries({ queryKey: QUERY_KEYS.dashboard });

      toast.success(`Pedido ${createdOrder.code} enviado.`, {
        description: 'Acompanhe o preparo no topo do cardápio.',
      });
    },
    onError: (err) => {
      toast.error(extractApiErrorMessage(err, 'Não foi possível enviar o pedido. Tente novamente.'));
    },
  }));

  constructor() {
    effect(() => {
      const panelEl = this.drawerPanel()?.nativeElement;
      if (this.cart.isOpen() && panelEl) {
        animate(
          panelEl,
          { x: [420, 0], opacity: [0.6, 1] },
          { duration: 0.25, ease: [0.16, 1, 0.3, 1] }
        );
      }
    });
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.cart.isOpen()) {
      this.cart.closeDrawer();
    }
  }

  onNotesInput(productId: number, event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.cart.updateNotes(productId, value);
  }

  submitOrder(): void {
    const parsed = checkoutSchema.safeParse(this.form.getRawValue());
    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors;
      this.fieldErrors.set({
        customerName: flat.customerName?.[0],
      });
      return;
    }

    this.fieldErrors.set({});
    this.createOrderMutation.mutate();
  }
}
