import { Component, input } from '@angular/core';
import type { TotaisPedido } from '../../../core/models/pedido.model';
import { BrlPipe } from '../../pipes/brl.pipe';

@Component({
  selector: 'app-resumo-valores',
  imports: [BrlPipe],
  template: `
    <dl class="resumo">
      <div>
        <dt>Subtotal</dt>
        <dd>{{ totais().subtotalCentavos | brl }}</dd>
      </div>
      <div>
        <dt>Frete</dt>
        <dd [class.gratis]="totais().freteCentavos === 0">
          {{ totais().freteCentavos === 0 ? 'Grátis' : (totais().freteCentavos | brl) }}
        </dd>
      </div>
      @if (totais().descontoCentavos > 0) {
        <div class="desconto">
          <dt>Desconto Pix (5%)</dt>
          <dd>- {{ totais().descontoCentavos | brl }}</dd>
        </div>
      }
      <div class="total">
        <dt>Total</dt>
        <dd>{{ totais().totalCentavos | brl }}</dd>
      </div>
    </dl>
  `,
  styleUrl: './resumo-valores.component.scss',
})
export class ResumoValoresComponent {
  readonly totais = input.required<TotaisPedido>();
}
