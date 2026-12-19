import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-admin-placeholder',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="mx-auto max-w-3xl px-4 py-12">
      <div class="rounded-2xl border border-stone-200 bg-white p-8 shadow-sm">
        <span class="rounded-full bg-brand-100 px-3 py-1 text-xs font-bold text-brand-800">
          Perfil ADMIN Validado
        </span>
        <h1 class="mt-4 text-2xl font-bold text-stone-900">Painel Gerencial & Dashboard</h1>
        <p class="mt-2 text-sm text-stone-600">
          Login JWT e Guard de rota ADMIN ativos! No Módulo 9 adicionaremos os gráficos Chart.js e o CRUD completo de produtos.
        </p>
        <a routerLink="/" class="mt-6 inline-block rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700">
          Ver Vitrine do Cardápio
        </a>
      </div>
    </div>
  `,
})
export class AdminPageComponent {}
