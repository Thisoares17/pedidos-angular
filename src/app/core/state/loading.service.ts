import { Injectable } from '@angular/core';
import { BehaviorSubject, distinctUntilChanged, map, Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class LoadingService {
  private readonly pendentes = new BehaviorSubject<number>(0);

  readonly carregando$: Observable<boolean> = this.pendentes.pipe(
    map((total) => total > 0),
    distinctUntilChanged(),
  );

  iniciar(): void {
    this.pendentes.next(this.pendentes.value + 1);
  }

  finalizar(): void {
    this.pendentes.next(Math.max(0, this.pendentes.value - 1));
  }
}
