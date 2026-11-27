import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';

import { CancellationResponse, CancellationStatus } from '../../cancellation.models';
import { CancellationService } from '../../cancellation.service';
import { EnrollmentResponse } from '../../enrollment.models';
import { EnrollmentService } from '../../enrollment.service';

@Component({
  selector: 'app-my-enrollments',
  standalone: true,
  imports: [CommonModule],
  styleUrl: './my-enrollments.css',
  templateUrl: './my-enrollments.html',
})
export class MyEnrollments implements OnInit {
  private readonly enrollmentService = inject(EnrollmentService);
  private readonly cancellationService = inject(CancellationService);

  enrollments = signal<EnrollmentResponse[]>([]);
  cancellationRequests = signal<CancellationResponse[]>([]);
  isLoading = signal(false);
  isSubmitting = signal(false);
  errorMessage = signal('');
  cancellationError = signal('');
  successMessage = signal('');
  selectedEnrollmentId = signal<number | null>(null);
  reason = signal('');
  pageNumber = signal(1);
  pageSize = signal(10);
  totalRecords = signal(0);
  totalPages = signal(0);

  ngOnInit(): void {
    this.loadEnrollments();
    this.loadCancellationRequests();
  }

  loadEnrollments(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');

    this.enrollmentService
      .getMyEnrollments(this.pageNumber(), this.pageSize())
      .subscribe({
        next: (response) => {
          this.enrollments.set(response.items);
          this.totalRecords.set(response.totalRecords);
          this.totalPages.set(response.totalPages);
          this.isLoading.set(false);
        },
        error: (error: HttpErrorResponse) => {
          const body = error.error;
          this.errorMessage.set(
            body?.detail || body?.message || body?.title ||
            'Unable to load your enrollments.',
          );
          this.isLoading.set(false);
        },
      });
  }

  loadCancellationRequests(): void {
    this.cancellationService.getMine(1, 100).subscribe({
      next: (response) => this.cancellationRequests.set(response.items),
      error: () => this.cancellationError.set('Unable to load cancellation request statuses.'),
    });
  }

  cancellationFor(enrollmentId: number): CancellationResponse | undefined {
    return this.cancellationRequests().find(
      (request) => request.enrollmentId === enrollmentId &&
        request.status === CancellationStatus.Pending,
    ) ?? this.cancellationRequests().find(
      (request) => request.enrollmentId === enrollmentId,
    );
  }

  cancellationStatusLabel(status: CancellationStatus): string {
    switch (status) {
      case CancellationStatus.Pending: return 'Cancellation Pending';
      case CancellationStatus.Approved: return 'Cancellation Approved';
      case CancellationStatus.Rejected: return 'Cancellation Rejected';
      default: return 'No Request';
    }
  }

  statusLabel(status: number): string {
    return status === 1 ? 'Active' : 'Cancelled';
  }

  openCancellationForm(enrollmentId: number): void {
    this.selectedEnrollmentId.set(enrollmentId);
    this.reason.set('');
    this.cancellationError.set('');
    this.successMessage.set('');
  }

  closeCancellationForm(): void {
    this.selectedEnrollmentId.set(null);
    this.reason.set('');
    this.cancellationError.set('');
  }

  submitCancellationRequest(): void {
    const enrollmentId = this.selectedEnrollmentId();
    const reason = this.reason().trim();

    if (enrollmentId === null || !reason) {
      this.cancellationError.set('Please enter a reason for cancellation.');
      return;
    }

    this.isSubmitting.set(true);
    this.cancellationError.set('');

    this.cancellationService.create(enrollmentId, { reason }).subscribe({
      next: (response) => {
        this.cancellationRequests.update((requests) => [response, ...requests]);
        this.selectedEnrollmentId.set(null);
        this.reason.set('');
        this.successMessage.set('Cancellation request submitted successfully.');
        this.isSubmitting.set(false);
      },
      error: (error: HttpErrorResponse) => {
        const body = error.error;
        this.cancellationError.set(
          body?.detail || body?.message || body?.title ||
          'Unable to submit the cancellation request.',
        );
        this.isSubmitting.set(false);
      },
    });
  }

  previousPage(): void {
    if (this.pageNumber() > 1) {
      this.pageNumber.update((page) => page - 1);
      this.loadEnrollments();
    }
  }

  nextPage(): void {
    if (this.pageNumber() < this.totalPages()) {
      this.pageNumber.update((page) => page + 1);
      this.loadEnrollments();
    }
  }
}
