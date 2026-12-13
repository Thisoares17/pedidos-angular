import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-nao-encontrado-page',
  imports: [RouterLink, MatButtonModule],
  template: `
    <div class="nao-encontrado">
      <span class="codigo">404</span>
      <h1>Página não encontrada</h1>
      <p>
        O endereço acessado não existe ou o recurso foi movido. Volte ao catálogo para
        continuar navegando.
      </p>
      <div class="acoes">
        <a mat-flat-button routerLink="/catalogo">Ir ao catálogo</a>
        <a mat-stroked-button routerLink="/dashboard">Abrir dashboard</a>
      </div>
    </div>
  `,
  styles: `
    .nao-encontrado {
      max-width: 34rem;
      margin: 0 auto;
      padding: 5rem 1.25rem;
      text-align: center;
      display: grid;
      justify-items: center;
      gap: 0.6rem;
    }
    .codigo {
      font-size: clamp(4rem, 12vw, 7rem);
      font-weight: 800;
      letter-spacing: -0.06em;
      line-height: 1;
      background: linear-gradient(120deg, var(--app-brand), #7c3aed);
      -webkit-background-clip: text;
      background-clip: text;
      color: transparent;
    }
    h1 {
      margin: 0;
      font-size: 1.35rem;
      color: var(--app-text-strong);
    }
    p {
      margin: 0;
      color: var(--app-text-muted);
      font-size: 0.88rem;
      line-height: 1.6;
    }
    .acoes {
      display: flex;
      gap: 0.5rem;
      flex-wrap: wrap;
      justify-content: center;
      margin-top: 0.5rem;
    }
    .acoes a {
      --mdc-filled-button-container-shape: 999px;
      --mdc-outlined-button-container-shape: 999px;
    }
  `,
})
export class NaoEncontradoPage {}
