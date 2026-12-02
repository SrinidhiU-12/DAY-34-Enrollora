
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { of } from 'rxjs';

import { EnrollmentListComponent } from './enrollment-list';
import { EnrollmentService } from '../../enrollment.service';

describe('EnrollmentListComponent', () => {

  let component: EnrollmentListComponent;
  let fixture: ComponentFixture<EnrollmentListComponent>;

  const enrollmentServiceMock = {
    getEnrollments: vi.fn()
  };

  beforeEach(async () => {

    vi.clearAllMocks();

    enrollmentServiceMock.getEnrollments.mockReturnValue(
      of({
        items: [],
        totalRecords: 0,
        totalPages: 0,
        pageNumber: 1,
        pageSize: 10
      })
    );

    await TestBed.configureTestingModule({
      imports: [EnrollmentListComponent],
      providers: [
        {
          provide: EnrollmentService,
          useValue: enrollmentServiceMock
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(EnrollmentListComponent);
    component = fixture.componentInstance;

    fixture.detectChanges();
  });

  it('should create component', () => {
    expect(component).toBeTruthy();
  });

  it('should load enrollments during initialization', () => {
    expect(enrollmentServiceMock.getEnrollments)
      .toHaveBeenCalled();
  });

  it('should display an empty enrollment list', () => {
    expect(component.enrollments()).toEqual([]);
  });

  it('should call enrollment service when loading enrollments', () => {
    component.loadEnrollments();

    expect(enrollmentServiceMock.getEnrollments)
      .toHaveBeenCalledTimes(2);
  });

});
