import { isDemoAccount } from '../../core/auth/models/demo-accounts';
import { AuthStore } from '../../core/auth/services/auth.store';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { ConfirmationDialog, ConfirmationData } from '../../shared/components/confirmation-dialog/confirmation-dialog';
import { DatePipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, timeout } from 'rxjs';
import { PageHeader } from '../../shared/components/page-header/page-header';
import { Breadcrumbs } from '../../shared/components/breadcrumbs/breadcrumbs';
import { EmployeeService } from './services/employee.service';
import { Employee, EmployeePage, EmployeeRole } from './models/employee.models';

@Component({
  selector: 'app-employee-directory',
  imports: [MatDialogModule, ReactiveFormsModule, DatePipe, PageHeader, Breadcrumbs],
  templateUrl: './employee-directory.html',
  styleUrl: './employee-directory.scss'
})
export class EmployeeDirectory {
  private readonly auth = inject(AuthStore);
  private readonly employees = inject(EmployeeService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(FormBuilder);
  private readonly dialog = inject(MatDialog);
  private confirm(data: ConfirmationData, action: () => void): void {
    this.dialog.open<ConfirmationDialog, ConfirmationData, boolean>(ConfirmationDialog, {
      data, width: '440px', maxWidth: '92vw', autoFocus: 'first-tabbable', restoreFocus: true
    }).afterClosed().pipe(takeUntilDestroyed(this.destroyRef)).subscribe(result => {
      if (result === true) action();
    });
  }
  requestStatus(employee: Employee): void {
    if (this.protectedEmployee(employee) || this.saving() || this.loading() || this.creating()) return;
    this.editing.set(null);
    this.editError.set('');
    this.notice.set('');
    this.confirm({
      title: (employee.enabled ? 'Deactivate ' : 'Reactivate ') + employee.email + '?',
      description: employee.enabled ? 'This will revoke existing sessions and prevent sign-in.' : 'This will restore sign-in access with the existing password.',
      confirmLabel: employee.enabled ? 'Deactivate' : 'Reactivate'
    }, () => this.confirmStatus(employee));
  }
  private confirmStatus(employee: Employee): void {
    if (!employee || this.protectedEmployee(employee) || this.saving() || this.loading()) return;
    const enabled = !employee.enabled;
    this.saving.set(true);
    this.editError.set('');
    this.employees.changeStatus(employee.id, enabled).pipe(
      timeout(30000), takeUntilDestroyed(this.destroyRef),
      finalize(() => this.saving.set(false))
    ).subscribe({
      next: () => {
        this.notice.set(enabled ? 'Employee account reactivated.' : 'Employee account deactivated.');
        this.load(this.page()?.number ?? 0);
      },
      error: () => {
        this.editError.set('Unable to confirm status change. Refresh the directory before retrying.');
      }
    });
  }
  readonly editing = signal<Employee | null>(null);
  readonly editError = signal('');
  readonly roleControl = this.fb.nonNullable.control<EmployeeRole>('PURCHASING_OFFICER');
  editRole(employee: Employee): void {
    if (employee.role === 'ADMIN' || this.protectedEmployee(employee) || this.saving() || this.loading() || this.creating()) return;
    this.editError.set('');
    this.notice.set('');
    this.roleControl.setValue(employee.role);
    this.editing.set(employee);
  }
  requestRoleChange(employee: Employee): void {
    const role = this.roleControl.value;
    if (this.protectedEmployee(employee) || this.saving() || this.loading() || role === employee.role) return;
    this.confirm({
      title: 'Change employee role?',
      description: employee.email + ' will become ' + this.roleLabels[role] + '. Existing sessions will be revoked.',
      confirmLabel: 'Save role'
    }, () => this.saveRole(employee, role));
  }
  private saveRole(employee: Employee, role: EmployeeRole): void {
    if (this.protectedEmployee(employee) || this.saving() || this.loading() || role === employee.role) return;
    this.saving.set(true);
    this.editError.set('');
    this.employees.changeRole(employee.id, role).pipe(
      timeout(30000), takeUntilDestroyed(this.destroyRef),
      finalize(() => this.saving.set(false))
    ).subscribe({
      next: () => {
        this.editing.set(null);
        this.notice.set('Employee role updated successfully.');
        this.load(this.page()?.number ?? 0);
      },
      error: () => this.editError.set('Unable to confirm role change. Refresh the directory before retrying.')
    });
  }
  readonly creating = signal(false);
  readonly saving = signal(false);
  readonly createError = signal('');
  readonly notice = signal('');
  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
    role: this.fb.nonNullable.control<EmployeeRole>('PURCHASING_OFFICER', Validators.required),
    password: ['', [Validators.required, Validators.minLength(15), Validators.maxLength(128), Validators.pattern(/.*\S.*/s)]]
  });
  toggleCreate(): void {
    if (this.saving()) return;
    this.editing.set(null);
    this.editError.set('');
    this.creating.update(value => !value);
    this.form.reset();
    this.createError.set('');
    this.notice.set('');
  }
  create(): void {
    if (this.saving() || this.loading()) return;
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    this.saving.set(true);
    this.createError.set('');
    this.notice.set('');
    const request = this.form.getRawValue();
    this.employees.create({...request, email: request.email.trim()}).pipe(
      timeout(30000), takeUntilDestroyed(this.destroyRef),
      finalize(() => { this.saving.set(false); this.form.controls.password.reset(); })
    ).subscribe({
      next: () => {
        this.form.reset();
        this.creating.set(false);
        this.notice.set('Employee account created successfully.');
        this.load(0);
      },
      error: (error: unknown) => this.createError.set(error instanceof HttpErrorResponse && error.status === 409
        ? 'An account with this email already exists.'
        : error instanceof HttpErrorResponse && error.status === 400
          ? 'Check the employee details and try again.'
          : 'Unable to confirm account creation. Refresh the directory before retrying.')
    });
  }
  readonly page = signal<EmployeePage | null>(null);
  readonly loading = signal(false);
  readonly error = signal('');
  isSharedDemo(employee:Employee):boolean { return isDemoAccount(employee.email); }
  hasDemoAccounts():boolean { return isDemoAccount(this.auth.user()?.email ?? '') || (this.page()?.content.some(employee=>this.isSharedDemo(employee)) ?? false); }
  protectedEmployee(employee:Employee):boolean { return employee.role==='ADMIN'||isDemoAccount(employee.email); }
  readonly roleLabels = { ADMIN: 'Administrator', PURCHASING_OFFICER: 'Purchasing Officer', APPROVER: 'Approver', WAREHOUSE_OFFICER: 'Warehouse Officer' };
  constructor() { this.load(0); }
  load(number: number): void {
    if (this.loading() || number < 0) return;
    this.editing.set(null);
    this.editError.set('');
    this.loading.set(true);
    this.error.set('');
    this.employees.list(number).pipe(timeout(30000), takeUntilDestroyed(this.destroyRef),
      finalize(() => this.loading.set(false))).subscribe({
      next: page => this.page.set(page),
      error: () => this.error.set('Unable to load employees. Please try again.')
    });
  }
}
