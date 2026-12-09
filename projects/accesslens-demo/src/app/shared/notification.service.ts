import { Injectable, signal } from '@angular/core';

export type NotificationType = 'success' | 'error' | 'warning' | 'info';

export interface DemoNotification {
  readonly id: number;
  readonly type: NotificationType;
  readonly label: string;
  readonly message: string;
}

const TYPE_LABELS: Record<NotificationType, string> = {
  success: 'Success',
  error: 'Error',
  warning: 'Warning',
  info: 'Info',
};

const MAX_NOTIFICATIONS = 4;

@Injectable({
  providedIn: 'root',
})
export class NotificationService {
  private readonly _notifications = signal<readonly DemoNotification[]>([]);
  private readonly timers = new Map<number, ReturnType<typeof setTimeout>>();
  private nextId = 0;

  public readonly notifications = this._notifications.asReadonly();

  public show(
    message: string,
    type: NotificationType = 'info',
    durationMs = 5000
  ): number {
    const id = ++this.nextId;
    const entry: DemoNotification = {
      id,
      type,
      label: TYPE_LABELS[type],
      message,
    };

    const current = this._notifications();
    const updated = [...current, entry];
    if (updated.length > MAX_NOTIFICATIONS) {
      const removed = updated.shift();
      if (removed) {
        this.clearTimer(removed.id);
      }
    }
    this._notifications.set(updated);

    if (durationMs > 0) {
      const timer = setTimeout(() => this.dismiss(id), durationMs);
      this.timers.set(id, timer);
    }

    return id;
  }

  public success(message: string, durationMs = 5000): number {
    return this.show(message, 'success', durationMs);
  }

  public error(message: string, durationMs = 5000): number {
    return this.show(message, 'error', durationMs);
  }

  public warning(message: string, durationMs = 5000): number {
    return this.show(message, 'warning', durationMs);
  }

  public info(message: string, durationMs = 5000): number {
    return this.show(message, 'info', durationMs);
  }

  public dismiss(id: number): void {
    this.clearTimer(id);
    this._notifications.update((list) => list.filter((item) => item.id !== id));
  }

  public clear(): void {
    for (const timer of this.timers.values()) {
      clearTimeout(timer);
    }
    this.timers.clear();
    this._notifications.set([]);
  }

  private clearTimer(id: number): void {
    const timer = this.timers.get(id);
    if (timer !== undefined) {
      clearTimeout(timer);
      this.timers.delete(id);
    }
  }
}
