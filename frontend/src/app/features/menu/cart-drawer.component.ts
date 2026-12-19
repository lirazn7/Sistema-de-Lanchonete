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
    .min(2, 'Informe seu nome (mínimo 2 letras)')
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
        <!-- Backdrop escurecido -->
        <div
          class="fixed inset-0 bg-stone-950/50 backdrop-blur-xs transition-opacity"
          (click)="cart.closeDrawer()"
        ></div>

        <!-- Painel lateral com foco aprisionado via Angular CDK (Acessibilidade) -->
        <aside
          #drawerPanel
          cdkTrapFocus
          [cdkTrapFocusAutoCapture]="true"
          role="dialog"
          aria-modal="true"
          aria-label="Carrinho e finalização de pedido"
          class="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl"
        >
          <header class="flex items-center justify-between border-b border-stone-200 px-6 py-4">
            <div class="flex items-center gap-2.5">
              <div class="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-100 text-brand-700">
                <lucide-icon [img]="icons.ShoppingBag" class="h-5 w-5"></lucide-icon>
              </div>
              <div>
                <h2 class="text-base font-bold text-stone-900">Seu Pedido</h2>
                <p class="text-xs text-stone-500">
                  {{ cart.itemCount() }} {{ cart.itemCount() === 1 ? 'item selecionado' : 'itens selecionados' }}
                </p>
              </div>
            </div>

            <button
              type="button"
              (click)="cart.closeDrawer()"
              aria-label="Fechar carrinho"
              class="rounded-xl p-2 text-stone-400 transition hover:bg-stone-100 hover:text-stone-700"
            >
              <lucide-icon [img]="icons.X" class="h-5 w-5"></lucide-icon>
            </button>
          </header>

          @if (cart.items().length === 0) {
            <div class="flex flex-1 flex-col items-center justify-center px-8 text-center">
              <div class="flex h-16 w-16 items-center justify-center rounded-2xl bg-stone-100 text-stone-400">
                <lucide-icon [img]="icons.ShoppingBag" class="h-8 w-8"></lucide-icon>
              </div>
              <h3 class="mt-4 text-base font-bold text-stone-900">Seu carrinho está vazio</h3>
              <p class="mt-1 text-sm text-stone-500">
                Escolha seus salgados, lanches ou bebidas favoritas no cardápio para montar seu pedido.
              </p>
              <button
                type="button"
                (click)="cart.closeDrawer()"
                class="mt-6 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
              >
                Explorar Cardápio
              </button>
            </div>
          } @else {
            <!-- Lista de itens + Formulário de Checkout -->
            <div class="flex-1 overflow-y-auto px-6 py-4">
              <div class="space-y-3">
                @for (entry of cart.items(); track entry.product.id) {
                  <div class="rounded-2xl border border-stone-200 bg-stone-50/70 p-3.5">
                    <div class="flex items-start justify-between gap-3">
                      <div class="min-w-0 flex-1">
                        <h4 class="truncate text-sm font-bold text-stone-900">
                          {{ entry.product.name }}
                        </h4>
                        <p class="font-mono text-xs font-semibold text-brand-700">
                          {{ entry.product.price * entry.quantity | currency:'BRL':'symbol':'1.2-2' }}
                          <span class="font-sans font-normal text-stone-400">
                            ({{ entry.product.price | currency:'BRL':'symbol':'1.2-2' }} un.)
                          </span>
                        </p>
                      </div>

                      <div class="flex items-center gap-1.5">
                        <button
                          type="button"
                          (click)="cart.decrementItem(entry.product.id)"
                          aria-label="Diminuir quantidade"
                          class="flex h-7 w-7 items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-700 hover:bg-stone-100"
                        >
                          <lucide-icon [img]="icons.Minus" class="h-3.5 w-3.5"></lucide-icon>
                        </button>
                        <span class="w-6 text-center font-mono text-sm font-bold text-stone-900">
                          {{ entry.quantity }}
                        </span>
                        <button
                          type="button"
                          (click)="cart.incrementItem(entry.product.id)"
                          aria-label="Aumentar quantidade"
                          class="flex h-7 w-7 items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-700 hover:bg-stone-100"
                        >
                          <lucide-icon [img]="icons.Plus" class="h-3.5 w-3.5"></lucide-icon>
                        </button>
                        <button
                          type="button"
                          (click)="cart.removeItem(entry.product.id)"
                          aria-label="Remover item"
                          class="ml-1 flex h-7 w-7 items-center justify-center rounded-lg text-stone-400 hover:bg-red-50 hover:text-red-600"
                        >
                          <lucide-icon [img]="icons.Trash2" class="h-3.5 w-3.5"></lucide-icon>
                        </button>
                      </div>
                    </div>

                    <input
                      type="text"
                      [value]="entry.notes"
                      (input)="onNotesInput(entry.product.id, $event)"
                      placeholder="Observação p/ cozinha (ex: sem cebola, bem passado)"
                      class="mt-2.5 w-full rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs text-stone-700 outline-none focus:border-brand-500"
                    />
                  </div>
                }
              </div>

              <!-- Formulário Tipado + Validação Zod -->
              <form [formGroup]="form" (ngSubmit)="submitOrder()" id="checkout-form" class="mt-6 space-y-4 border-t border-stone-200 pt-5">
                <h3 class="text-xs font-bold uppercase tracking-wider text-stone-400">
                  Dados para Retirada & Pagamento
                </h3>

                <div>
                  <label class="mb-1 block text-xs font-semibold text-stone-700">Seu Nome *</label>
                  <input
                    type="text"
                    formControlName="customerName"
                    placeholder="Ex: Igor Lira"
                    class="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
                  />
                  @if (fieldErrors().customerName) {
                    <p class="mt-1 text-xs font-medium text-red-600">{{ fieldErrors().customerName }}</p>
                  }
                </div>

                <div>
                  <label class="mb-1 block text-xs font-semibold text-stone-700">Mesa ou Retirada</label>
                  <input
                    type="text"
                    formControlName="tableOrCounter"
                    placeholder="Ex: Mesa 04 ou Balcão"
                    class="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
                  />
                </div>

                <div>
                  <label class="mb-1.5 block text-xs font-semibold text-stone-700">Forma de Pagamento</label>
                  <div class="grid grid-cols-2 gap-2">
                    @for (option of paymentOptions; track option.value) {
                      <button
                        type="button"
                        (click)="form.controls.paymentMethod.setValue(option.value)"
                        [class]="form.controls.paymentMethod.value === option.value
                          ? 'flex items-center gap-2 rounded-xl border-2 border-brand-600 bg-brand-50 px-3 py-2.5 text-xs font-bold text-brand-800'
                          : 'flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-xs font-medium text-stone-700 hover:border-stone-300'"
                      >
                        <lucide-icon [img]="option.icon" class="h-4 w-4"></lucide-icon>
                        {{ option.label }}
                      </button>
                    }
                  </div>
                </div>
              </form>
            </div>

            <!-- Rodapé fixo com Total + Botão Enviar Pedido -->
            <footer class="border-t border-stone-200 bg-stone-50 px-6 py-4">
              <div class="mb-3 flex items-center justify-between">
                <span class="text-sm font-medium text-stone-600">Total estimado</span>
                <span class="font-mono text-xl font-extrabold text-stone-900">
                  {{ cart.totalAmount() | currency:'BRL':'symbol':'1.2-2' }}
                </span>
              </div>

              <button
                type="submit"
                form="checkout-form"
                [disabled]="createOrderMutation.isPending()"
                class="w-full rounded-xl bg-brand-600 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-brand-700 disabled:opacity-60"
              >
                {{ createOrderMutation.isPending() ? 'Enviando para a cozinha...' : 'Confirmar e Enviar Pedido' }}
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

      toast.success(`Pedido ${createdOrder.code} enviado para a cozinha!`, {
        description: 'Acompanhe o preparo em tempo real no topo do cardápio.',
      });
    },
    onError: (err) => {
      toast.error(extractApiErrorMessage(err, 'Não foi possível enviar o pedido.'));
    },
  }));

  constructor() {
    // Animação fluida de entrada usando a biblioteca Motion quando o drawer abre
    effect(() => {
      const panelEl = this.drawerPanel()?.nativeElement;
      if (this.cart.isOpen() && panelEl) {
        animate(
          panelEl,
          { x: [420, 0], opacity: [0.4, 1] },
          { duration: 0.28, ease: [0.16, 1, 0.3, 1] }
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
