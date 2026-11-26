import { Routes } from '@angular/router';
import { permissionGuard } from 'accesslens';
import { DashboardScreen } from './screens/dashboard/dashboard.component';
import { EmployeesScreen } from './screens/employees/employees.component';
import { ReportsScreen } from './screens/reports/reports.component';
import { AdminScreen } from './screens/admin/admin.component';
import { SettingsScreen } from './screens/settings/settings.component';
import { UnauthorizedScreen } from './screens/unauthorized/unauthorized.component';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'dashboard',
  },
  {
    path: 'dashboard',
    component: DashboardScreen,
  },
  {
    path: 'employees',
    component: EmployeesScreen,
  },
  {
    path: 'reports',
    component: ReportsScreen,
  },
  {
    path: 'admin',
    component: AdminScreen,
    canActivate: [
      permissionGuard({
        permissions: ['users:manage'],
        redirectTo: '/unauthorized',
      }),
    ],
  },
  {
    path: 'settings',
    component: SettingsScreen,
  },
  {
    path: 'unauthorized',
    component: UnauthorizedScreen,
  },
  {
    path: '**',
    redirectTo: 'dashboard',
  },
];
