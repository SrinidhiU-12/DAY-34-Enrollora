
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { of, throwError } from 'rxjs';

import { CourseListComponent } from './course-list';
import { CourseService } from '../course.service';

describe('CourseListComponent', () => {

  let component: CourseListComponent;
  let fixture: ComponentFixture<CourseListComponent>;

  const courseServiceMock = {
    getCourses: vi.fn(),
    createCourse: vi.fn(),
    updateCourse: vi.fn(),
    deactivateCourse: vi.fn()
  };

  beforeEach(async () => {

    vi.clearAllMocks();

    courseServiceMock.getCourses.mockReturnValue(
      of({
        items: [],
        totalRecords: 0,
        totalPages: 0,
        pageNumber: 1,
        pageSize: 10
      })
    );

    await TestBed.configureTestingModule({
      imports: [CourseListComponent],
      providers: [
        {
          provide: CourseService,
          useValue: courseServiceMock
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(CourseListComponent);
    component = fixture.componentInstance;

    fixture.detectChanges();
  });

  it('should create component', () => {
    expect(component).toBeTruthy();
  });

  it('should load courses during initialization', () => {
    expect(courseServiceMock.getCourses).toHaveBeenCalled();
  });

  it('should display an empty course list', () => {
    expect(component.courses()).toEqual([]);
  });

  it('should open create course form', () => {
    component.openCreateForm();

    expect(component.showCreateForm()).toBe(true);
  });

  it('should close create course form', () => {
    component.openCreateForm();
    component.closeCreateForm();

    expect(component.showCreateForm()).toBe(false);
  });

  it('should show error for invalid course details', () => {
    component.newCourse.courseName = '';

    component.saveCourse();

    expect(component.errorMessage()).toBe(
      'Please enter valid course details.'
    );

    expect(courseServiceMock.createCourse).not.toHaveBeenCalled();
  });

  it('should display error when courses fail to load', () => {
    courseServiceMock.getCourses.mockReturnValue(
      throwError(() => new Error('Server error'))
    );

    component.loadCourses();

    expect(component.errorMessage()).toBe(
      'Unable to load courses.'
    );

    expect(component.isLoading()).toBe(false);
  });

});
