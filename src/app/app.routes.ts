import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';
import { AppLayoutComponent } from './core/layout/app-layout.component';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./core/auth/login.component').then((m) => m.LoginComponent)
  },
  {
    path: 'app',
    component: AppLayoutComponent,
    canActivate: [authGuard],
    children: [
      { path: 'dashboard', loadChildren: () => import('./features/dashboard/dashboard.routes').then((m) => m.DASHBOARD_ROUTES) },
      { path: 'ordenes', loadChildren: () => import('./features/ordenes/ordenes.routes').then((m) => m.ORDENES_ROUTES) },
      { path: 'paros', loadChildren: () => import('./features/paros/paros.routes').then((m) => m.PAROS_ROUTES) },
      { path: 'turnos', loadChildren: () => import('./features/turnos/turnos.routes').then((m) => m.TURNOS_ROUTES) },
      { path: 'calidad', loadChildren: () => import('./features/calidad/calidad.routes').then((m) => m.CALIDAD_ROUTES) },
      { path: 'trazabilidad', loadChildren: () => import('./features/trazabilidad/trazabilidad.routes').then((m) => m.TRAZABILIDAD_ROUTES) },
      { path: 'inventarios', loadChildren: () => import('./features/inventarios/inventarios.routes').then((m) => m.INVENTARIOS_ROUTES) },
      { path: 'bom', loadChildren: () => import('./features/bom/bom.routes').then((m) => m.BOM_ROUTES) },
      { path: 'mantenimiento', loadChildren: () => import('./features/mantenimiento/mantenimiento.routes').then((m) => m.MANTENIMIENTO_ROUTES) },
      { path: 'reportes', loadChildren: () => import('./features/reportes/reportes.routes').then((m) => m.REPORTES_ROUTES) },
      { path: 'admin', loadChildren: () => import('./features/admin/admin.routes').then((m) => m.ADMIN_ROUTES) },
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' }
    ]
  },
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  { path: '**', redirectTo: 'login' }
];
