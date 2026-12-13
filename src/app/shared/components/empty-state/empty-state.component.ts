import { Component, input } from '@angular/core';

@Component({
  selector: 'app-empty-state',
  template: `
    <div class="vazio">
      <span class="material-symbols-outlined">{{ icone() }}</span>
      <h3>{{ titulo() }}</h3>
      <p>{{ mensagem() }}</p>
      <ng-content />
    </div>
  `,
  styleUrl: './empty-state.component.scss',
})
export class EmptyStateComponent {
  readonly icone = input('inbox');
  readonly titulo = input.required<string>();
  readonly mensagem = input('');
}
