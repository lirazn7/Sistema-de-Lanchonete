import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ChefHat, Lock, LucideAngularModule, Mail, ShieldCheck } from 'lucide-angular';
import { toast } from 'ngx-sonner';
import { z } from 'zod';
import { AuthStore } from '../../core/auth/auth.store';
import { extractApiErrorMessage } from '../../core/http/api-client';
import { lanchoneteApi } from '../../state/api.services';

const loginSchema = z.object({
  email: z.string().trim().email('Digite um e-mail válido'),
  password: z.string().min(4, 'Digite uma senha com pelo menos 4 caracteres'),
});

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [ReactiveFormsModule, LucideAngularModule],
  template: `
    <section class="mx-auto max-w-md px-4 py-8 sm:py-14">
      <div class="rounded-2xl border border-line bg-porcelain p-6 sm:p-8">
        <div class="mb-6">
          <h1 class="font-display text-2xl font-extrabold tracking-tight text-espresso">
            Entrar na área da equipe
          </h1>
          <p class="mt-1 text-sm text-espresso-muted">
            Use seu acesso da cozinha ou da gerência para continuar.
          </p>
        </div>

        <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-4">
          <div>
            <label for="login-email" class="mb-1.5 block text-xs font-medium text-espresso-muted">E-mail</label>
            <div class="relative">
              <span class="pointer-events-none absolute inset-y-0 left-3 flex items-center text-espresso-soft">
                <lucide-icon [img]="icons.Mail" class="h-4 w-4"></lucide-icon>
              </span>
              <input
                id="login-email"
                name="email"
                type="email"
                autocomplete="email"
                formControlName="email"
                placeholder="nome@lanchonetelira.com"
                class="w-full rounded-lg border border-line bg-porcelain py-2.5 pl-10 pr-3 text-sm text-espresso focus:border-espresso"
              />
            </div>
            @if (fieldErrors().email) {
              <p class="mt-1 text-xs font-medium text-lira-red">{{ fieldErrors().email }}</p>
            }
          </div>

          <div>
            <label for="login-password" class="mb-1.5 block text-xs font-medium text-espresso-muted">Senha</label>
            <div class="relative">
              <span class="pointer-events-none absolute inset-y-0 left-3 flex items-center text-espresso-soft">
                <lucide-icon [img]="icons.Lock" class="h-4 w-4"></lucide-icon>
              </span>
              <input
                id="login-password"
                name="password"
                type="password"
                autocomplete="current-password"
                formControlName="password"
                placeholder="Sua senha"
                class="w-full rounded-lg border border-line bg-porcelain py-2.5 pl-10 pr-3 text-sm text-espresso focus:border-espresso"
              />
            </div>
            @if (fieldErrors().password) {
              <p class="mt-1 text-xs font-medium text-lira-red">{{ fieldErrors().password }}</p>
            }
          </div>

          <button
            type="submit"
            [disabled]="loading()"
            class="w-full rounded-xl bg-lira-red py-2.5 text-sm font-bold text-white transition-colors hover:bg-lira-red-dark disabled:opacity-60"
          >
            {{ loading() ? 'Entrando...' : 'Entrar' }}
          </button>
        </form>

        <div class="mt-6 border-t border-line pt-5">
          <p class="mb-2.5 text-xs font-medium text-espresso-muted">
            Acessos rápidos de demonstração
          </p>
          <div class="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              (click)="fillDemo('admin@lanchonetelira.com', 'admin123')"
              class="flex items-center justify-center gap-1.5 rounded-lg border border-line bg-counter px-3 py-2 text-xs font-semibold text-espresso transition-colors hover:border-espresso/40"
            >
              <lucide-icon [img]="icons.ShieldCheck" class="h-3.5 w-3.5 text-lira-red"></lucide-icon>
              Gerência
            </button>
            <button
              type="button"
              (click)="fillDemo('cozinha@lanchonetelira.com', 'cozinha123')"
              class="flex items-center justify-center gap-1.5 rounded-lg border border-line bg-counter px-3 py-2 text-xs font-semibold text-espresso transition-colors hover:border-espresso/40"
            >
              <lucide-icon [img]="icons.ChefHat" class="h-3.5 w-3.5 text-lira-mustard"></lucide-icon>
              Cozinha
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
      toast.success(`Olá, ${response.user.name}.`);
      await this.router.navigate([response.user.role === 'ADMIN' ? '/hub' : '/kitchen']);
    } catch (err) {
      toast.error(extractApiErrorMessage(err, 'Não foi possível entrar. Confira seu e-mail e senha.'));
    } finally {
      this.loading.set(false);
    }
  }
}
