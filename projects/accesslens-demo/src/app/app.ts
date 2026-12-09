import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AccessLensService } from 'accesslens';
import { NotificationCenterComponent } from './shared/notification-center.component';
import {
  ADMIN_PROFILE,
  ANONYMOUS_PROFILE,
  STAFF_PROFILE,
  UserRoleProfile,
} from './configs/permission-configs';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive, NotificationCenterComponent],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App implements OnInit {
  protected readonly accessLens = inject(AccessLensService);
  protected readonly location = inject(Location);
  protected readonly router = inject(Router);

  // Active profile signal
  protected readonly activeProfile = signal<UserRoleProfile>(STAFF_PROFILE);

  // Profile switcher dropdown state in top bar
  protected readonly isProfileMenuOpen = signal<boolean>(false);

  // Theme toggle state (light / dark)
  protected readonly isDarkMode = signal<boolean>(false);

  // Header global search query
  protected readonly searchInput = signal<string>('');

  // Reactive held permissions list derived from AccessLens store
  protected readonly heldPermissions = computed(() => {
    return Array.from(this.accessLens.snapshot());
  });

  public ngOnInit(): void {
    // Initialize in-memory store with default Staff profile
    this.selectProfile(STAFF_PROFILE);
  }

  /**
   * Switches the active demo profile at runtime and replaces in-memory permissions.
   */
  protected selectProfile(profile: UserRoleProfile): void {
    this.activeProfile.set(profile);
    this.accessLens.set(profile.permissions);
    this.isProfileMenuOpen.set(false);
  }

  protected toggleProfileMenu(): void {
    this.isProfileMenuOpen.set(!this.isProfileMenuOpen());
  }

  protected toggleTheme(): void {
    this.isDarkMode.set(!this.isDarkMode());
  }

  protected goBack(): void {
    this.location.back();
  }

  protected onSearchSubmit(): void {
    const q = this.searchInput().trim();
    if (q) {
      this.router.navigate(['/employees'], { queryParams: { q } });
    }
  }

  /**
   * Simulates granting a single permission at runtime.
   */
  protected grantPermission(token: string): void {
    this.accessLens.grant(token);
  }

  /**
   * Simulates revoking a single permission at runtime.
   */
  protected revokePermission(token: string): void {
    this.accessLens.revoke(token);
  }

  protected readonly profiles = [ADMIN_PROFILE, STAFF_PROFILE, ANONYMOUS_PROFILE];
}
