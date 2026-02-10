import { HttpInterceptorFn } from '@angular/common/http';
import { delay } from 'rxjs/operators';

export const latencyInterceptor: HttpInterceptorFn = (req, next) => next(req).pipe(delay(250));
