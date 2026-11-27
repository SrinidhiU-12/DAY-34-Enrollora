import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';

import { CancellationResponse, CancellationStatus } from '../../enrollments/cancellation.models';
import { CancellationService } from '../../enrollments/cancellation.service';

@Component({
  selector: 'app-cancellation-requests',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './cancellation-requests.html',
  styleUrl: './cancellation-requests.css',
})
export class CancellationRequestsComponent implements OnInit {
  private readonly cancellationService = inject(CancellationService);

  requests = signal<CancellationResponse[]>([]);
  status = signal<number | null>(null);
  remarks = signal<Record<number, string>>({});
  isLoading = signal(false);
  processingId = signal<number | null>(null);
  errorMessage = signal('');
  successMessage = signal('');
  pageNumber = signal(1);
  pageSize = signal(10);
  totalRecords = signal(0);
  totalPages = signal(0);

  readonly CancellationStatus = CancellationStatus;

  ngOnInit(): void {
    this.loadRequests();
  }

  loadRequests(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');

    this.cancellationService.getAll(this.pageNumber(), this.pageSize(), {
      status: this.status() as CancellationStatus | null,
    }).subscribe({
      next: (response) => {
        this.requests.set(response.items);
        this.totalRecords.set(response.totalRecords);
        this.totalPages.set(response.totalPages);
        this.isLoading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        const body = error.error;
        this.errorMessage.set(
          body?.detail || body?.message || body?.title ||
          'Unable to load cancellation requests.',
        );
        this.isLoading.set(false);
      },
    });
  }

  setStatus(value: string): void {
    this.status.set(value === '' ? null : Number(value));
    this.pageNumber.set(1);
    this.loadRequests();
  }

  updateRemarks(id: number, value: string): void {
    this.remarks.update((current) => ({ ...current, [id]: value }));
  }

  statusLabel(status: CancellationStatus): string {
    switch (status) {
      case CancellationStatus.Pending: return 'Pending';
      case CancellationStatus.Approved: return 'Approved';
      case CancellationStatus.Rejected: return 'Rejected';
      default: return 'Unknown';
    }
  }

  review(id: number, approve: boolean): void {
    this.processingId.set(id);
    this.errorMessage.set('');
    this.successMessage.set('');

    const request = { adminRemarks: this.remarks()[id]?.trim() || null };
    const action = approve
      ? this.cancellationService.approve(id, request)
      : this.cancellationService.reject(id, request);

    action.subscribe({
      next: () => {
        this.successMessage.set(
          approve ? 'Cancellation request approved.' : 'Cancellation request rejected.',
        );
        this.processingId.set(null);
        this.loadRequests();
      },
      error: (error: HttpErrorResponse) => {
        const body = error.error;
        this.errorMessage.set(
          body?.detail || body?.message || body?.title ||
          'Unable to review this cancellation request.',
        );
        this.processingId.set(null);
      },
    });
  }

  previousPage(): void {
    if (this.pageNumber() > 1) {
      this.pageNumber.update((page) => page - 1);
      this.loadRequests();
    }
  }

  nextPage(): void {
    if (this.pageNumber() < this.totalPages()) {
      this.pageNumber.update((page) => page + 1);
      this.loadRequests();
    }
  }
}

