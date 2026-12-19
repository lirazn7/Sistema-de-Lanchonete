import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ChefHat, LayoutDashboard, LucideAngularModule, Store } from 'lucide-angular';
import { AuthStore } from '../../core/auth/auth.store';

@Component({
  selector: 'app-admin-hub-page',
  standalone: true,
  imports: [RouterLink, LucideAngularModule],
  template: `
    <section class="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-14">
      <div class="mb-6 max-w-xl sm:mb-8">
        <h1 class="font-display text-2xl font-extrabold tracking-tight text-espresso sm:text-4xl">
          Escolha onde trabalhar agora
        </h1>
        <p class="mt-2 text-sm leading-relaxed text-espresso-muted">
          Você entrou como {{ auth.user()?.name }}. Abra a fila de comandas da cozinha ou vá direto para a gestão da equipe e vendas.
        </p>
      </div>

      <div class="grid gap-6 md:grid-cols-2">
        <!-- Opção 1: Cozinha -->
        <div class="flex flex-col justify-between rounded-2xl border border-line bg-porcelain p-7">
          <div>
            <div class="flex h-11 w-11 items-center justify-center rounded-xl bg-lira-mustard-soft text-espresso">
              <lucide-icon [img]="icons.ChefHat" class="h-5 w-5"></lucide-icon>
            </div>
            <h2 class="mt-5 font-display text-xl font-bold text-espresso">Cozinha e fila de pedidos</h2>
            <p class="mt-2 text-sm leading-relaxed text-espresso-muted">
              Veja novas comandas conforme chegam, confira observações de cada prato e avance o status até a retirada no balcão.
            </p>
          </div>

          <div class="mt-6 flex flex-col gap-2">
            <a
              routerLink="/kitchen"
              class="inline-flex items-center justify-center rounded-xl bg-espresso px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-espresso/90"
            >
              Abrir cozinha
            </a>
            <button
              type="button"
              (click)="switchToLogin()"
              class="rounded-xl border border-line px-4 py-2 text-xs font-semibold text-espresso-muted transition-colors hover:bg-counter hover:text-espresso"
            >
              Entrar com outro usuário da cozinha
            </button>
          </div>
        </div>

        <!-- Opção 2: Aba Equipe / Gerência -->
        <div class="flex flex-col justify-between rounded-2xl border border-line bg-porcelain p-7">
          <div>
            <div class="flex h-11 w-11 items-center justify-center rounded-xl bg-lira-red-soft text-lira-red">
              <lucide-icon [img]="icons.LayoutDashboard" class="h-5 w-5"></lucide-icon>
            </div>
            <h2 class="mt-5 font-display text-xl font-bold text-espresso">Aba Equipe e gestão</h2>
            <p class="mt-2 text-sm leading-relaxed text-espresso-muted">
              Acompanhe faturamento, ticket médio, pratos mais pedidos e atualize preços, fotos ou disponibilidade do cardápio.
            </p>
          </div>

          <div class="mt-6 flex flex-col gap-2">
            <a
              routerLink="/admin"
              class="inline-flex items-center justify-center rounded-xl bg-lira-red px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-lira-red-dark"
            >
              Abrir aba Equipe
            </a>
            <a
              routerLink="/"
              class="inline-flex items-center justify-center gap-1.5 rounded-xl border border-line px-4 py-2 text-xs font-semibold text-espresso-muted transition-colors hover:bg-counter hover:text-espresso"
            >
              <lucide-icon [img]="icons.Store" class="h-3.5 w-3.5"></lucide-icon>
              Ver cardápio como cliente
            </a>
          </div>
        </div>
      </div>
    </section>
  `,
})
export class AdminHubPageComponent {
  readonly auth = inject(AuthStore);
  private readonly router = inject(Router);
  readonly icons = { ChefHat, LayoutDashboard, Store };

  async switchToLogin(): Promise<void> {
    this.auth.logout();
    await this.router.navigate(['/login']);
  }
}
