import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { catchError, tap, throwError } from 'rxjs';

const KEY = 'albero.admin';

export interface Session {
  token: string;
  exp: number;
  id: number;
  name: string;
  /** reparto della persona: la pagina che le si apre */
  dept: string;
  /** gestisce il pannello luci e tutti i reparti */
  admin: boolean;
}

/**
 * Accesso con PIN personale: dal PIN il backend sa chi è e di che reparto.
 * Il token resta nel browser (30 giorni) e va in ogni richiesta all'API.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private session = signal<Session | null>(this.restore());

  /** chi ha fatto l'accesso, null se nessuno */
  readonly user = this.session.asReadonly();
  readonly admin = () => !!this.session()?.admin;
  readonly token = () => this.session()?.token ?? null;

  /** può comandare la luce di questa persona? (la propria; gli amministratori tutte) */
  canEdit(personId: number) {
    const s = this.session();
    return !!s && (s.admin || s.id === personId);
  }

  /** è del reparto (o amministratore)? può girare la ruota «Chi offre…?» */
  isOf(slug: string) {
    const s = this.session();
    return !!s && (s.admin || s.dept === slug);
  }

  login(pin: string) {
    return this.http.post<Session>('/api/login', { pin }).pipe(
      tap((s) => {
        this.session.set(s);
        localStorage.setItem(KEY, JSON.stringify(s));
      }),
    );
  }

  logout() {
    this.session.set(null);
    localStorage.removeItem(KEY);
  }

  private restore(): Session | null {
    try {
      const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Session | null;
      return s && s.exp > Date.now() ? s : null;
    } catch {
      return null;
    }
  }
}

/** Aggiunge il token alle richieste all'API; se il backend lo rifiuta (401) chiude la sessione */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const token = auth.token();
  const isLogin = req.url.endsWith('/api/login');
  return next(token && !isLogin ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req).pipe(
    catchError((err: HttpErrorResponse) => {
      if (err.status === 401 && token && !isLogin) auth.logout();
      return throwError(() => err);
    }),
  );
};
