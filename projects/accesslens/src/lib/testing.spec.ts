import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { provideAccessLensTesting } from './testing';
import { AccessLensService } from './services/accesslens.service';

describe('provideAccessLensTesting (Consumer Testing Utilities)', () => {
  it('initializes the store with pre-seeded permissions', () => {
    TestBed.configureTestingModule({
      providers: [
        provideAccessLensTesting(['employees:view', 'reports:view']),
      ],
    });

    const service = TestBed.inject(AccessLensService);
    expect(service.has('employees:view')()).toBe(true);
    expect(service.has('reports:view')()).toBe(true);
    expect(service.has('users:manage')()).toBe(false);
    expect(Array.from(service.snapshot())).toEqual(['employees:view', 'reports:view']);
  });

  it('handles a single permission token string input', () => {
    TestBed.configureTestingModule({
      providers: [
        provideAccessLensTesting('users:manage'),
      ],
    });

    const service = TestBed.inject(AccessLensService);
    expect(service.has('users:manage')()).toBe(true);
  });

  it('initializes empty when no permissions are provided', () => {
    TestBed.configureTestingModule({
      providers: [
        provideAccessLensTesting([]),
      ],
    });

    const service = TestBed.inject(AccessLensService);
    expect(service.snapshot().size).toBe(0);
    expect(service.has('reports:view')()).toBe(false);
  });

  it('allows runtime grant, revoke, and clear in test scenarios', () => {
    TestBed.configureTestingModule({
      providers: [
        provideAccessLensTesting(['employees:view']),
      ],
    });

    const service = TestBed.inject(AccessLensService);
    expect(service.has('employees:view')()).toBe(true);

    service.grant('employees:edit');
    expect(service.has('employees:edit')()).toBe(true);

    service.revoke('employees:view');
    expect(service.has('employees:view')()).toBe(false);

    service.clear();
    expect(service.snapshot().size).toBe(0);
  });

  it('evaluates ANY and ALL strategies accurately in test setups', () => {
    TestBed.configureTestingModule({
      providers: [
        provideAccessLensTesting(['reports:view']),
      ],
    });

    const service = TestBed.inject(AccessLensService);

    // ALL strategy requires both -> false
    expect(service.check({
      permissions: ['reports:view', 'reports:export'],
      strategy: 'all',
    })()).toBe(false);

    // ANY strategy requires at least one -> true
    expect(service.check({
      permissions: ['reports:view', 'reports:export'],
      strategy: 'any',
    })()).toBe(true);
  });

  it('fails closed safely on invalid configuration in test setups', () => {
    TestBed.configureTestingModule({
      providers: [
        provideAccessLensTesting(['reports:view']),
      ],
    });

    const service = TestBed.inject(AccessLensService);
    expect(service.check(null)()).toBe(false);
    expect(service.check({ permissions: [] })()).toBe(false);
  });
});
