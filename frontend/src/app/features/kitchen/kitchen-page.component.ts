import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-kitchen-placeholder',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="mx-auto max-w-3xl px-4 py-12">
      <div class="rounded-2xl border border-stone-200 bg-white p-8 shadow-sm">
        <span class="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
          Autenticado via JWT
        </span>
        <h1 class="mt-4 text-2xl font-bold text-stone-900">Fila Kanban da Cozinha (KDS)</h1>
        <p class="mt-2 text-sm text-stone-600">
          Sua autenticação JWT com o Spring Security funcionou! Construiremos o quadro Kanban em tempo real no Módulo 9.
        </p>
        <a routerLink="/" class="mt-6 inline-block rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700">
          Voltar ao Cardápio
        </a>
      </div>
    </div>
  `,
})
export class KitchenPageComponent {}
