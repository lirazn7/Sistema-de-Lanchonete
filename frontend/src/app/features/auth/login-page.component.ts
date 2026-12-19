import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { LucideAngularModule, Lock, Mail, ShieldCheck, ChefHat } from 'lucide-angular';
import { toast } from 'ngx-sonner';
import { z } from 'zod';
import { AuthStore } from '../../core/auth/auth.store';
import { extractApiErrorMessage } from '../../core/http/api-client';
import { lanchoneteApi } from '../../state/api.services';

const loginSchema = z.object({
  email: z.string().trim().email('Digite um e-mail válido'),
  password: z.string().min(4, 'A senha deve ter pelo menos 4 caracteres'),
});

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [ReactiveFormsModule, LucideAngularModule],
  template: `
    <section class="mx-auto max-w-md px-4 py-12">
      <div class="rounded-2xl border border-stone-200 bg-white p-8 shadow-sm">
        <div class="mb-6 flex items-center gap-3">
          <div class="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-100 text-brand-700">
            <lucide-icon [img]="icons.ShieldCheck" class="h-6 w-6"></lucide-icon>
          </div>
          <div>
            <h1 class="text-xl font-bold text-stone-900">Acesso da Equipe</h1>
            <p class="text-sm text-stone-500">Autenticação JWT integrada ao Spring Security</p>
          </div>
        </div>

        <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-4">
          <div>
            <label class="mb-1.5 block text-sm font-medium text-stone-700">E-mail corporativo</label>
            <div class="relative">
              <lucide-icon [img]="icons.Mail" class="pointer-events-none absolute left-3 top-3 h-4 w-4 text-stone-400"></lucide-icon>
              <input
                type="email"
                formControlName="email"
                placeholder="admin@lanchonetelira.com"
                class="w-full rounded-xl border border-stone-300 py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
              />
            </div>
            @if (fieldErrors().email) {
              <p class="mt-1 text-xs font-medium text-red-600">{{ fieldErrors().email }}</p>
            }
          </div>

          <div>
            <label class="mb-1.5 block text-sm font-medium text-stone-700">Senha</label>
            <div class="relative">
              <lucide-icon [img]="icons.Lock" class="pointer-events-none absolute left-3 top-3 h-4 w-4 text-stone-400"></lucide-icon>
              <input
                type="password"
                formControlName="password"
                placeholder="••••••••"
                class="w-full rounded-xl border border-stone-300 py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
              />
            </div>
            @if (fieldErrors().password) {
              <p class="mt-1 text-xs font-medium text-red-600">{{ fieldErrors().password }}</p>
            }
          </div>

          <button
            type="submit"
            [disabled]="loading()"
            class="w-full rounded-xl bg-brand-600 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:opacity-60"
          >
            {{ loading() ? 'Autenticando...' : 'Entrar no Painel' }}
          </button>
        </form>

        <div class="mt-6 border-t border-stone-100 pt-5">
          <p class="mb-2.5 text-xs font-semibold uppercase tracking-wider text-stone-400">
            Contas de demonstração (1 clique)
          </p>
          <div class="grid grid-cols-2 gap-2">
            <button
              type="button"
              (click)="fillDemo('admin@lanchonetelira.com', 'admin123')"
              class="flex items-center justify-center gap-1.5 rounded-lg border border-stone-200 px-3 py-2 text-xs font-medium text-stone-700 transition hover:border-brand-500 hover:bg-brand-50"
            >
              <lucide-icon [img]="icons.ShieldCheck" class="h-3.5 w-3.5 text-brand-600"></lucide-icon>
              Gerente (ADMIN)
            </button>
            <button
              type="button"
              (click)="fillDemo('cozinha@lanchonetelira.com', 'cozinha123')"
              class="flex items-center justify-center gap-1.5 rounded-lg border border-stone-200 px-3 py-2 text-xs font-medium text-stone-700 transition hover:border-brand-500 hover:bg-brand-50"
            >
              <lucide-icon [img]="icons.ChefHat" class="h-3.5 w-3.5 text-brand-600"></lucide-icon>
              Cozinha (KDS)
            </button>
          </div>
        </div>
      </div>
    </section>
  `,
})
export class LoginPageComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authStore = inject(AuthStore);
  private readonly router = inject(Router);

  readonly icons = { Lock, Mail, ShieldCheck, ChefHat };
  readonly loading = signal(false);
  readonly fieldErrors = signal<{ email?: string; password?: string }>({});

  readonly form = this.fb.nonNullable.group({
    email: '',
    password: '',
  });

  fillDemo(email: string, password: string): void {
    this.form.setValue({ email, password });
    this.fieldErrors.set({});
  }

  async submit(): Promise<void> {
    const parsed = loginSchema.safeParse(this.form.getRawValue());
    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors;
      this.fieldErrors.set({
        email: flat.email?.[0],
        password: flat.password?.[0],
      });
      return;
    }

    this.fieldErrors.set({});
    this.loading.set(true);

    try {
      const response = await lanchoneteApi.login(parsed.data);
      this.authStore.setSession(response);
      toast.success(`Bem-vindo, ${response.user.name}!`);
      await this.router.navigate([response.user.role === 'ADMIN' ? '/admin' : '/kitchen']);
    } catch (err) {
      toast.error(extractApiErrorMessage(err, 'Falha ao autenticar.'));
    } finally {
      this.loading.set(false);
    }
  }
}
