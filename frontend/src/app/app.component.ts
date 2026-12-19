import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import {
  ChefHat,
  Compass,
  LayoutDashboard,
  LogIn,
  LogOut,
  LucideAngularModule,
  Menu,
  ShoppingBag,
  UtensilsCrossed,
  X,
} from 'lucide-angular';
import { NgxSonnerToaster, toast } from 'ngx-sonner';
import { AuthStore } from './core/auth/auth.store';
import { CartDrawerComponent } from './features/menu/cart-drawer.component';
import { CartStore } from './state/cart.store';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    LucideAngularModule,
    NgxSonnerToaster,
    CartDrawerComponent,
  ],
  template: `
    <div class="flex min-h-[100dvh] flex-col bg-counter text-espresso">
      <header class="sticky top-0 z-40 border-b border-line bg-porcelain/95 backdrop-blur-sm">
        <div class="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
          <a
            [routerLink]="authStore.isAdmin() ? '/hub' : (authStore.canAccessKitchen() ? '/kitchen' : '/')"
            (click)="mobileMenuOpen.set(false)"
            class="flex min-w-0 items-center gap-2.5 sm:gap-3"
          >
            <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-lira-red font-display text-lg font-extrabold text-white">
              L
            </span>
            <div class="min-w-0 leading-tight">
              <span class="block truncate font-display text-base font-bold tracking-tight text-espresso sm:text-lg">
                Lanchonete Lira
              </span>
              <span class="hidden text-xs text-espresso-muted sm:block">
                Balcão e pedidos
              </span>
            </div>
          </a>

          <!-- Navegação Desktop / Tablet Paisagem (lg+) -->
          <nav class="hidden items-center gap-1.5 lg:flex">
            @if (authStore.isAdmin()) {
              <a
                routerLink="/hub"
                routerLinkActive="bg-lira-red-soft text-lira-red"
                class="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-espresso-muted transition-colors hover:bg-counter hover:text-espresso"
              >
                <lucide-icon [img]="icons.Compass" class="h-4 w-4"></lucide-icon>
                Central
              </a>

              <a
                routerLink="/"
                routerLinkActive="bg-lira-red-soft text-lira-red"
                [routerLinkActiveOptions]="{ exact: true }"
                class="rounded-lg px-3 py-2 text-sm font-medium text-espresso-muted transition-colors hover:bg-counter hover:text-espresso"
              >
                Cardápio
              </a>
            }

            @if (authStore.canAccessKitchen()) {
              <a
                routerLink="/kitchen"
                routerLinkActive="bg-lira-red-soft text-lira-red"
                class="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-espresso-muted transition-colors hover:bg-counter hover:text-espresso"
              >
                <lucide-icon [img]="icons.ChefHat" class="h-4 w-4"></lucide-icon>
                Cozinha
              </a>
            }

            @if (authStore.isAdmin()) {
              <a
                routerLink="/admin"
                routerLinkActive="bg-lira-red-soft text-lira-red"
                class="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-espresso-muted transition-colors hover:bg-counter hover:text-espresso"
              >
                <lucide-icon [img]="icons.LayoutDashboard" class="h-4 w-4"></lucide-icon>
                Equipe
              </a>
            }

            @if (!authStore.isAuthenticated() || authStore.isAdmin()) {
              <button
                type="button"
                (click)="cartStore.toggleDrawer()"
                aria-label="Abrir sacola de pedido"
                class="inline-flex items-center gap-2 rounded-lg border border-line bg-porcelain px-3.5 py-2 text-sm font-semibold text-espresso transition-colors hover:border-espresso/40"
              >
                <lucide-icon [img]="icons.ShoppingBag" class="h-4 w-4 text-lira-red"></lucide-icon>
                Sacola
                @if (cartStore.itemCount() > 0) {
                  <span class="tabular-nums flex h-5 min-w-5 items-center justify-center rounded-full bg-lira-red px-1.5 text-xs font-bold text-white">
                    {{ cartStore.itemCount() }}
                  </span>
                }
              </button>
            }

            <div class="mx-1 h-5 w-px bg-line"></div>

            @if (authStore.isAuthenticated()) {
              <div class="flex items-center gap-2">
                <span class="hidden text-xs font-medium text-espresso-muted lg:inline-block">
                  {{ authStore.user()?.name }}
                </span>
                <button
                  type="button"
                  (click)="handleLogout()"
                  class="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-2 text-xs font-semibold text-espresso transition-colors hover:bg-counter"
                >
                  <lucide-icon [img]="icons.LogOut" class="h-3.5 w-3.5"></lucide-icon>
                  Sair
                </button>
              </div>
            } @else {
              <a
                routerLink="/login"
                class="inline-flex items-center gap-1.5 rounded-lg bg-espresso px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-espresso/90"
              >
                <lucide-icon [img]="icons.LogIn" class="h-3.5 w-3.5"></lucide-icon>
                Equipe
              </a>
            }
          </nav>

          <!-- Ações Mobile e Tablet Retrato (< lg): preserva marca íntegra sem truncar -->
          <div class="flex shrink-0 items-center gap-2 lg:hidden">
            @if (!authStore.isAuthenticated() || authStore.isAdmin()) {
              <button
                type="button"
                (click)="cartStore.toggleDrawer()"
                aria-label="Abrir sacola de pedido"
                class="inline-flex h-10 items-center gap-1.5 rounded-lg border border-line bg-porcelain px-3 text-sm font-semibold text-espresso"
              >
                <lucide-icon [img]="icons.ShoppingBag" class="h-4 w-4 text-lira-red"></lucide-icon>
                @if (cartStore.itemCount() > 0) {
                  <span class="tabular-nums flex h-5 min-w-5 items-center justify-center rounded-full bg-lira-red px-1.5 text-xs font-bold text-white">
                    {{ cartStore.itemCount() }}
                  </span>
                }
              </button>
            }

            @if (authStore.isAuthenticated()) {
              <button
                type="button"
                (click)="mobileMenuOpen.set(!mobileMenuOpen())"
                [attr.aria-expanded]="mobileMenuOpen()"
                aria-label="Abrir menu de navegação"
                class="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-porcelain text-espresso"
              >
                <lucide-icon [img]="mobileMenuOpen() ? icons.X : icons.Menu" class="h-5 w-5"></lucide-icon>
              </button>
            } @else {
              <a
                routerLink="/login"
                class="inline-flex h-10 items-center gap-1.5 rounded-lg bg-espresso px-3.5 text-xs font-semibold text-white"
              >
                <lucide-icon [img]="icons.LogIn" class="h-3.5 w-3.5"></lucide-icon>
                Equipe
              </a>
            }
          </div>
        </div>

        <!-- Menu Expansível Mobile/Tablet para Equipe Autenticada (ADMIN / KITCHEN) -->
        @if (mobileMenuOpen() && authStore.isAuthenticated()) {
          <nav class="border-t border-line bg-porcelain px-4 py-3 sm:px-6 lg:hidden">
            <p class="mb-2 px-3 text-xs font-medium text-espresso-muted">
              Conectado como {{ authStore.user()?.name }}
            </p>
            <div class="flex flex-col gap-1">
              @if (authStore.isAdmin()) {
                <a
                  routerLink="/hub"
                  routerLinkActive="bg-lira-red-soft text-lira-red"
                  (click)="mobileMenuOpen.set(false)"
                  class="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold text-espresso"
                >
                  <lucide-icon [img]="icons.Compass" class="h-4 w-4"></lucide-icon>
                  Central de escolha
                </a>
                <a
                  routerLink="/"
                  routerLinkActive="bg-lira-red-soft text-lira-red"
                  [routerLinkActiveOptions]="{ exact: true }"
                  (click)="mobileMenuOpen.set(false)"
                  class="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold text-espresso"
                >
                  <lucide-icon [img]="icons.UtensilsCrossed" class="h-4 w-4"></lucide-icon>
                  Cardápio
                </a>
              }

              @if (authStore.canAccessKitchen()) {
                <a
                  routerLink="/kitchen"
                  routerLinkActive="bg-lira-red-soft text-lira-red"
                  (click)="mobileMenuOpen.set(false)"
                  class="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold text-espresso"
                >
                  <lucide-icon [img]="icons.ChefHat" class="h-4 w-4"></lucide-icon>
                  Cozinha
                </a>
              }

              @if (authStore.isAdmin()) {
                <a
                  routerLink="/admin"
                  routerLinkActive="bg-lira-red-soft text-lira-red"
                  (click)="mobileMenuOpen.set(false)"
                  class="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold text-espresso"
                >
                  <lucide-icon [img]="icons.LayoutDashboard" class="h-4 w-4"></lucide-icon>
                  Equipe e gestão
                </a>
              }

              <button
                type="button"
                (click)="handleLogout()"
                class="mt-2 flex items-center gap-2.5 rounded-lg border border-line px-3 py-2.5 text-sm font-semibold text-lira-red"
              >
                <lucide-icon [img]="icons.LogOut" class="h-4 w-4"></lucide-icon>
                Sair da conta
              </button>
            </div>
          </nav>
        }
      </header>

      <main class="flex-1">
        <router-outlet></router-outlet>
      </main>

      <footer class="border-t border-line bg-porcelain py-6">
        <div class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 text-xs text-espresso-muted sm:px-6">
          <span class="font-display font-semibold text-espresso">Lanchonete Lira</span>
          <span>Pedidos feitos na hora para mesa ou retirada no balcão</span>
        </div>
      </footer>

      <app-cart-drawer />
      <ngx-sonner-toaster richColors position="top-right" />
    </div>
  `,
})
export class AppComponent {
  readonly authStore = inject(AuthStore);
  readonly cartStore = inject(CartStore);
  private readonly router = inject(Router);
  readonly mobileMenuOpen = signal(false);

  readonly icons = {
    ChefHat,
    Compass,
    LayoutDashboard,
    LogIn,
    LogOut,
    Menu,
    ShoppingBag,
    UtensilsCrossed,
    X,
  };

  async handleLogout(): Promise<void> {
    this.mobileMenuOpen.set(false);
    this.authStore.logout();
    toast.info('Você saiu da conta.');
    await this.router.navigate(['/']);
  }
}
