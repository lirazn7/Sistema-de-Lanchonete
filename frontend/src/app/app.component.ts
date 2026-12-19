import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import {
  ChefHat,
  Compass,
  LayoutDashboard,
  LogIn,
  LogOut,
  LucideAngularModule,
  ShoppingBag,
  UtensilsCrossed,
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
    <div class="min-h-screen flex flex-col bg-stone-50">
      <header class="sticky top-0 z-40 border-b border-stone-200 bg-white/90 backdrop-blur-md">
        <div class="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <a [routerLink]="authStore.isAdmin() ? '/hub' : (authStore.canAccessKitchen() ? '/kitchen' : '/')" class="flex items-center gap-2.5">
            <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
              <lucide-icon [img]="icons.UtensilsCrossed" class="h-5 w-5"></lucide-icon>
            </div>
            <div>
              <span class="block text-base font-extrabold tracking-tight text-stone-900">
                Lanchonete Lira
              </span>
              <span class="block text-[11px] font-medium text-stone-500">
                Cardápio & Cozinha Digital
              </span>
            </div>
          </a>

          <nav class="flex items-center gap-1 sm:gap-2">
            <!-- Regra de perfil: somente ADMIN visualiza a aba Cardápio e o Hub de escolha -->
            @if (authStore.isAdmin()) {
              <a
                routerLink="/hub"
                routerLinkActive="bg-brand-50 text-brand-700"
                class="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-stone-600 transition hover:bg-stone-100"
              >
                <lucide-icon [img]="icons.Compass" class="h-4 w-4"></lucide-icon>
                <span class="hidden sm:inline">Central</span>
              </a>

              <a
                routerLink="/"
                routerLinkActive="bg-brand-50 text-brand-700"
                [routerLinkActiveOptions]="{ exact: true }"
                class="rounded-xl px-3 py-2 text-sm font-semibold text-stone-600 transition hover:bg-stone-100"
              >
                Cardápio
              </a>
            }

            @if (authStore.canAccessKitchen()) {
              <a
                routerLink="/kitchen"
                routerLinkActive="bg-brand-50 text-brand-700"
                class="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-stone-600 transition hover:bg-stone-100"
              >
                <lucide-icon [img]="icons.ChefHat" class="h-4 w-4"></lucide-icon>
                <span class="hidden sm:inline">Cozinha</span>
              </a>
            }

            @if (authStore.isAdmin()) {
              <a
                routerLink="/admin"
                routerLinkActive="bg-brand-50 text-brand-700"
                class="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-stone-600 transition hover:bg-stone-100"
              >
                <lucide-icon [img]="icons.LayoutDashboard" class="h-4 w-4"></lucide-icon>
                <span class="hidden sm:inline">Equipe</span>
              </a>
            }

            <!-- Botão do Carrinho para visitantes e admins testando a vitrine -->
            @if (!authStore.isAuthenticated() || authStore.isAdmin()) {
              <button
                type="button"
                (click)="cartStore.toggleDrawer()"
                aria-label="Abrir carrinho"
                class="relative inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-bold text-stone-800 shadow-xs transition hover:border-brand-400 hover:bg-brand-50"
              >
                <lucide-icon [img]="icons.ShoppingBag" class="h-4 w-4 text-brand-600"></lucide-icon>
                <span class="hidden sm:inline">Carrinho</span>
                @if (cartStore.itemCount() > 0) {
                  <span class="flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-600 px-1.5 font-mono text-[11px] font-bold text-white">
                    {{ cartStore.itemCount() }}
                  </span>
                }
              </button>
            }

            <div class="mx-1 h-5 w-px bg-stone-200"></div>

            @if (authStore.isAuthenticated()) {
              <div class="flex items-center gap-2">
                <span class="hidden rounded-full bg-stone-100 px-2.5 py-1 text-xs font-semibold text-stone-700 md:inline-block">
                  {{ authStore.user()?.name }} ({{ authStore.user()?.role }})
                </span>
                <button
                  type="button"
                  (click)="handleLogout()"
                  class="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 px-3 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-100"
                >
                  <lucide-icon [img]="icons.LogOut" class="h-3.5 w-3.5"></lucide-icon>
                  Sair
                </button>
              </div>
            } @else {
              <a
                routerLink="/login"
                class="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-stone-800"
              >
                <lucide-icon [img]="icons.LogIn" class="h-3.5 w-3.5"></lucide-icon>
                Equipe
              </a>
            }
          </nav>
        </div>
      </header>

      <main class="flex-1">
        <router-outlet></router-outlet>
      </main>

      <footer class="border-t border-stone-200 bg-white py-5 text-center text-xs text-stone-500">
        Lanchonete Lira • Java 21 + Spring Boot 3 & Angular 19 • Portfólio Igor Nathan Lira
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
  readonly icons = {
    UtensilsCrossed,
    ChefHat,
    Compass,
    LayoutDashboard,
    LogIn,
    LogOut,
    ShoppingBag,
  };

  async handleLogout(): Promise<void> {
    this.authStore.logout();
    toast.info('Sessão encerrada com sucesso.');
    await this.router.navigate(['/']);
  }
}
