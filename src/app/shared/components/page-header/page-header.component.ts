import { Component, input } from '@angular/core';

@Component({
  selector: 'app-page-header',
  template: `
    <header class="page-header">
      <div class="identidade">
        <div class="icone">
          <span class="material-symbols-outlined">{{ icone() }}</span>
        </div>
        <div>
          <h1>{{ titulo() }}</h1>
          @if (subtitulo()) {
            <p>{{ subtitulo() }}</p>
          }
        </div>
      </div>
      <div class="acoes">
        <ng-content />
      </div>
    </header>
  `,
  styleUrl: './page-header.component.scss',
})
export class PageHeaderComponent {
  readonly titulo = input.required<string>();
  readonly subtitulo = input('');
  readonly icone = input('inventory_2');
}
