import { TestBed } from '@angular/core/testing';
import type { StatusPedido } from '../../../core/models/pedido.model';
import { StatusBadgeComponent } from './status-badge.component';

async function renderizar(status: StatusPedido): Promise<HTMLElement> {
  await TestBed.configureTestingModule({ imports: [StatusBadgeComponent] }).compileComponents();
  const fixture = TestBed.createComponent(StatusBadgeComponent);
  fixture.componentRef.setInput('status', status);
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

describe('StatusBadgeComponent', () => {
  it('renderiza rótulo, ícone e classe do status', async () => {
    const elemento = await renderizar('pago');
    const badge = elemento.querySelector('.badge');

    expect(badge?.textContent).toContain('Pago');
    expect(badge?.textContent).toContain('verified');
    expect(badge?.classList.contains('status-pago')).toBe(true);
  });

  it('reflete a classe correta para cada status', async () => {
    const elemento = await renderizar('cancelado');
    const badge = elemento.querySelector('.badge');

    expect(badge?.classList.contains('status-cancelado')).toBe(true);
    expect(badge?.textContent).toContain('Cancelado');
  });
});
