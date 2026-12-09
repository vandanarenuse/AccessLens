import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { PermissionStore, provideAccessLens } from 'accesslens';
import {
  AccessMaskPipe,
  FieldAccessRule,
  maskField,
} from '../../masking/src/public-api';

@Component({
  standalone: true,
  imports: [AccessMaskPipe],
  template: `
    <span id="email">{{ email() | accessMask: emailRule }}</span>
    <span id="account">{{ account() | accessMask: accountRule }}</span>
  `,
})
class PipeHostComponent {
  readonly email = signal('vandana@example.com');
  readonly account = signal('1234567890');

  readonly emailRule: FieldAccessRule<unknown, string> = {
    full: { permissions: ['pii:full', 'audit:read'], strategy: 'all' },
    masked: { permissions: ['pii:masked', 'support:view'], strategy: 'any' },
    strategy: 'email',
  };

  readonly accountRule: FieldAccessRule<unknown, string> = {
    full: 'pii:full',
    masked: 'pii:masked',
    strategy: 'last4',
  };
}

describe('AccessMaskPipe & maskField (Phase 4.2B Angular Integration)', () => {
  describe('AccessMaskPipe (Zone-based change detection)', () => {
    it('renders full, masked, and hidden states and updates on grant, revoke, and clear', () => {
      TestBed.configureTestingModule({
        imports: [PipeHostComponent],
      });

      const store = TestBed.inject(PermissionStore);
      const fixture = TestBed.createComponent(PipeHostComponent);
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('#email').textContent).toBe('');
      expect(fixture.nativeElement.querySelector('#account').textContent).toBe('');

      // Grant masked via 'any' requirement ('support:view')
      store.grant('support:view');
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('#email').textContent).toBe(
        'v••••••@example.com'
      );
      expect(fixture.nativeElement.querySelector('#account').textContent).toBe('');

      // Grant 'pii:full' only ('all' for email still requires 'audit:read', account becomes full)
      store.grant('pii:full');
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('#email').textContent).toBe(
        'v••••••@example.com'
      );
      expect(fixture.nativeElement.querySelector('#account').textContent).toBe('1234567890');

      // Grant 'audit:read' -> email becomes full
      store.grant('audit:read');
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('#email').textContent).toBe(
        'vandana@example.com'
      );

      // Clear on logout -> both hidden ('')
      store.clear();
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('#email').textContent).toBe('');
      expect(fixture.nativeElement.querySelector('#account').textContent).toBe('');
    });
  });

  describe('AccessMaskPipe (Zoneless change detection)', () => {
    it('updates reactively in provideZonelessChangeDetection() when permissions change', async () => {
      TestBed.configureTestingModule({
        imports: [PipeHostComponent],
        providers: [provideZonelessChangeDetection()],
      });

      const store = TestBed.inject(PermissionStore);
      const fixture = TestBed.createComponent(PipeHostComponent);
      await fixture.whenStable();

      expect(fixture.nativeElement.querySelector('#account').textContent).toBe('');

      store.grant('pii:masked');
      await fixture.whenStable();
      expect(fixture.nativeElement.querySelector('#account').textContent).toBe('••••••7890');

      store.grant('pii:full');
      await fixture.whenStable();
      expect(fixture.nativeElement.querySelector('#account').textContent).toBe('1234567890');

      store.revoke(['pii:full', 'pii:masked']);
      await fixture.whenStable();
      expect(fixture.nativeElement.querySelector('#account').textContent).toBe('');
    });
  });

  describe('maskField Signal helper', () => {
    it('reacts to direct permissions, role-derived permissions, reactive inputs, and multiple consumers without cleanup', () => {
      TestBed.configureTestingModule({
        providers: [
          provideAccessLens({
            roleMap: {
              Auditor: ['pii:full'],
              Support: ['pii:masked'],
            },
          }),
        ],
      });

      const store = TestBed.inject(PermissionStore);
      const phone = signal('5551234567');
      const eligible = signal(true);

      const rule: FieldAccessRule<{ eligible: boolean }, string> = {
        full: 'pii:full',
        masked: 'pii:masked',
        strategy: 'last4',
        when: (ctx) => ctx?.eligible === true,
      };

      const fieldA = TestBed.runInInjectionContext(() =>
        maskField(phone, rule, () => ({ eligible: eligible() }))
      );
      const fieldB = TestBed.runInInjectionContext(() =>
        maskField(phone, rule, () => ({ eligible: eligible() }))
      );

      expect(fieldA()).toEqual({ state: 'hidden', displayValue: '' });
      expect(fieldB()).toEqual({ state: 'hidden', displayValue: '' });

      // Role grant updates both consumers
      store.setRoles(['Support']);
      expect(fieldA()).toEqual({ state: 'masked', displayValue: '••••••4567' });
      expect(fieldB()).toEqual({ state: 'masked', displayValue: '••••••4567' });

      // Direct grant promotes to full
      store.grant('pii:full');
      expect(fieldA()).toEqual({ state: 'full', displayValue: '5551234567' });

      // Revoke direct + role reset
      store.revoke('pii:full');
      expect(fieldA()).toEqual({ state: 'masked', displayValue: '••••••4567' });

      // Reactive value update
      phone.set('9990001111');
      expect(fieldA()).toEqual({ state: 'masked', displayValue: '••••••1111' });

      // Reactive context condition
      eligible.set(false);
      expect(fieldA()).toEqual({ state: 'hidden', displayValue: '' });

      // Restore eligibility, then clear() on logout
      eligible.set(true);
      store.setRoles(['Auditor']);
      expect(fieldA()).toEqual({ state: 'full', displayValue: '9990001111' });

      store.clear();
      expect(fieldA()).toEqual({ state: 'hidden', displayValue: '' });
      expect(fieldB()).toEqual({ state: 'hidden', displayValue: '' });
    });
  });
});
