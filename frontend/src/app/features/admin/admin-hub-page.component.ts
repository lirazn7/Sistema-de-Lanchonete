import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import {
  ArrowRight,
  ChefHat,
  LayoutDashboard,
  LucideAngularModule,
  ShieldCheck,
  Store,
  Users,
} from 'lucide-angular';
import { AuthStore } from '../../core/auth/auth.store';

@Component({
  selector: 'app-admin-hub-page',
  standalone: true,
  imports: [RouterLink, LucideAngularModule],
  template: `
    <section class="mx-auto max-w-4xl px-4 py-12">
      <div class="mb-8 text-center">
        <div class="mx-auto inline-flex items-center gap-2 rounded-full bg-brand-100 px-3.5 py-1 text-xs font-bold text-brand-800">
          <lucide-icon [img]="icons.ShieldCheck" class="h-3.5 w-3.5"></lucide-icon>
          Área Administrativa • {{ auth.user()?.name }}
        </div>
        <h1 class="mt-4 text-3xl font-extrabold tracking-tight text-stone-900">
          Onde você deseja entrar agora?
        </h1>
        <p class="mt-2 text-sm text-stone-500">
          Como Administrador, você pode operar diretamente a fila da Cozinha ou acessar a aba Equipe / Gestão Gerencial.
        </p>
      </div>

      <div class="grid gap-6 md:grid-cols-2">
        <!-- Cartão 1: Cozinha (KDS) -->
        <div class="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-7 shadow-sm transition hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-md">
          <div>
            <div class="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
              <lucide-icon [img]="icons.ChefHat" class="h-6 w-6"></lucide-icon>
            </div>
            <h2 class="mt-5 text-xl font-bold text-stone-900">Cozinha (Kanban KDS)</h2>
            <p class="mt-2 text-sm leading-relaxed text-stone-500">
              Acompanhe pedidos em tempo real, visualize observações da chapa e avance comandas de
              <strong>Recebido ➔ Em Preparo ➔ Pronto ➔ Entregue</strong>.
            </p>
          </div>

          <div class="mt-6 flex flex-col gap-2">
            <a
              routerLink="/kitchen"
              class="inline-flex items-center justify-center gap-2 rounded-xl bg-stone-900 px-4 py-3 text-sm font-bold text-white transition hover:bg-brand-600"
            >
              Entrar na Cozinha Agora
              <lucide-icon [img]="icons.ArrowRight" class="h-4 w-4"></lucide-icon>
            </a>
            <button
              type="button"
              (click)="switchToLogin()"
              class="rounded-xl border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-600 transition hover:bg-stone-50"
            >
              Trocar login / entrar com conta dedicada da Cozinha
            </button>
          </div>
        </div>

        <!-- Cartão 2: Aba Equipe / Painel Admin -->
        <div class="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-7 shadow-sm transition hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-md">
          <div>
            <div class="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-100 text-brand-700">
              <lucide-icon [img]="icons.Users" class="h-6 w-6"></lucide-icon>
            </div>
            <h2 class="mt-5 text-xl font-bold text-stone-900">Aba Equipe & Gestão Admin</h2>
            <p class="mt-2 text-sm leading-relaxed text-stone-500">
              Visualize indicadores financeiros, gráficos de vendas (<strong>Chart.js</strong>),
              ticket médio e gerencie todo o catálogo de produtos e categorias.
            </p>
          </div>

          <div class="mt-6 flex flex-col gap-2">
            <a
              routerLink="/admin"
              class="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-brand-700"
            >
              <lucide-icon [img]="icons.LayoutDashboard" class="h-4 w-4"></lucide-icon>
              Abrir Painel Equipe / Admin
              <lucide-icon [img]="icons.ArrowRight" class="h-4 w-4"></lucide-icon>
            </a>
            <a
              routerLink="/"
              class="inline-flex items-center justify-center gap-1.5 rounded-xl border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-600 transition hover:bg-stone-50"
            >
              <lucide-icon [img]="icons.Store" class="h-3.5 w-3.5"></lucide-icon>
              Visualizar Vitrine do Cardápio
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
  readonly icons = { ShieldCheck, ChefHat, Users, LayoutDashboard, ArrowRight, Store };

  async switchToLogin(): Promise<void> {
    this.auth.logout();
    await this.router.navigate(['/login']);
  }
}
