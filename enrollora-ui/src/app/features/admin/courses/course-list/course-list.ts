
import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { CourseService } from '../course.service';
import { CourseResponse, SaveCourseRequest } from '../course.models';

@Component({
  selector: 'app-course-list',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './course-list.html',
  styleUrl: './course-list.css',
})
export class CourseListComponent implements OnInit {
  private courseService = inject(CourseService);

  courses = signal<CourseResponse[]>([]);
  isLoading = signal(false);
  isSaving = signal(false);
  errorMessage = signal('');
  successMessage = signal('');
  showCreateForm = signal(false);
  editingCourseId = signal<number | null>(null);

  pageNumber = signal(1);
  pageSize = signal(10);
  totalRecords = signal(0);
  totalPages = signal(0);

  newCourse: SaveCourseRequest = this.emptyCourse();

  private emptyCourse(): SaveCourseRequest {
    return {
      courseName: '',
      duration: '',
      fees: 0,
      capacity: 30,
      isActive: true,
    };
  }

  ngOnInit(): void {
    this.loadCourses();
  }

  loadCourses(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');

    this.courseService.getCourses(this.pageNumber(), this.pageSize()).subscribe({
      next: (response) => {
        this.courses.set(response.items);
        this.totalRecords.set(response.totalRecords);
        this.totalPages.set(response.totalPages);
        this.isLoading.set(false);
      },
      error: (error) => {
        console.error(error);
        this.errorMessage.set('Unable to load courses.');
        this.isLoading.set(false);
      },
    });
  }

  openCreateForm(): void {
    this.newCourse = this.emptyCourse();
    this.editingCourseId.set(null);
    this.errorMessage.set('');
    this.successMessage.set('');
    this.showCreateForm.set(true);
  }

  openEditForm(course: CourseResponse): void {
    this.newCourse = {
      courseName: course.courseName,
      duration: course.duration,
      fees: course.fees,
      capacity: course.capacity,
      isActive: course.isActive,
    };

    this.editingCourseId.set(course.courseId);
    this.errorMessage.set('');
    this.successMessage.set('');
    this.showCreateForm.set(true);
  }

  closeCreateForm(): void {
    this.showCreateForm.set(false);
    this.editingCourseId.set(null);
  }

  saveCourse(): void {
    if (
      !this.newCourse.courseName.trim() ||
      !this.newCourse.duration.trim() ||
      this.newCourse.fees < 0 ||
      this.newCourse.capacity < 1
    ) {
      this.errorMessage.set('Please enter valid course details.');
      return;
    }

    const request: SaveCourseRequest = {
      ...this.newCourse,
      courseName: this.newCourse.courseName.trim(),
      duration: this.newCourse.duration.trim(),
    };

    this.isSaving.set(true);
    this.errorMessage.set('');

    const courseId = this.editingCourseId();

    const operation = courseId === null
      ? this.courseService.createCourse(request)
      : this.courseService.updateCourse(courseId, request);

    operation.subscribe({
      next: () => {
        this.isSaving.set(false);
        this.closeCreateForm();
        this.successMessage.set(
          courseId === null
            ? 'Course created successfully!'
            : 'Course updated successfully!',
        );
        this.loadCourses();
      },
      error: (error) => {
        console.error(error);
        this.errorMessage.set(
          error?.error?.message || 'Unable to save course. Please try again.',
        );
        this.isSaving.set(false);
      },
    });
  }

  deactivateCourse(course: CourseResponse): void {
    if (!confirm(`Are you sure you want to deactivate "${course.courseName}"?`)) {
      return;
    }

    this.errorMessage.set('');

    this.courseService.deactivateCourse(course.courseId).subscribe({
      next: () => {
        this.successMessage.set('Course deactivated successfully!');
        this.loadCourses();
      },
      error: (error) => {
        console.error(error);
        this.errorMessage.set(
          error?.error?.message || 'Unable to deactivate course.',
        );
      },
    });
  }

  nextPage(): void {
    if (this.pageNumber() < this.totalPages()) {
      this.pageNumber.update((page) => page + 1);
      this.loadCourses();
    }
  }

  previousPage(): void {
    if (this.pageNumber() > 1) {
      this.pageNumber.update((page) => page - 1);
      this.loadCourses();
    }
  }
}
