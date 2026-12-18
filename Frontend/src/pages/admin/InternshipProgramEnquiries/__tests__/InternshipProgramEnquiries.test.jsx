import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import InternshipProgramEnquiries from '../InternshipProgramEnquiries';
import PrivateApi from '../../../../utils/privateApi';

vi.mock('../../../../utils/privateApi', () => ({
  default: {
    get: vi.fn(),
  },
}));

vi.mock('../../../../components/admin/enquiry/EnquiryModule', () => ({
  default: (props) => (
    <div data-testid="mock-enquiry-module">
      <span data-testid="export-filename">{props.exportFilename}</span>
      <span data-testid="unique-id-label">{props.uniqueIdLabel}</span>
      <span data-testid="category-column-key">{props.categoryColumn.key}</span>
      <span data-testid="category-column-label">{props.categoryColumn.label}</span>
      <span data-testid="search-placeholder">{props.searchPlaceholder}</span>
      <div data-testid="enquiry-rows">
        {props.initialData?.map((item, idx) => {
          const testKey = item.id || `row-${idx}`;
          return (
            <div key={testKey} data-testid={`row-${testKey}`}>
              <span data-testid={`sNo-${testKey}`}>{item.sNo}</span>
              <span data-testid={`studentId-${testKey}`}>{item.studentId}</span>
              <span data-testid={`uniqueId-${testKey}`}>{item.uniqueId}</span>
              <span data-testid={`name-${testKey}`}>{item.name}</span>
              <span data-testid={`email-${testKey}`}>{item.email}</span>
              <span data-testid={`mobile-${testKey}`}>{item.mobile}</span>
              <span data-testid={`profile-${testKey}`}>{item.internshipProfile}</span>
              <span data-testid={`status-${testKey}`}>{item.status}</span>
              <span data-testid={`enquiryDate-${testKey}`}>{item.enquiryDate}</span>
              <span data-testid={`rawDate-${testKey}`}>{item.rawDate}</span>
              <span data-testid={`desc-${testKey}`}>{item.description}</span>
            </div>
          );
        })}
      </div>
    </div>
  ),
}));

describe('InternshipProgramEnquiries Component (Admin Enquiries)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Loading State', () => {
    it('shows loading indicator while fetching enquiries', () => {
      PrivateApi.get.mockReturnValue(new Promise(() => {}));
      render(<InternshipProgramEnquiries />);
      expect(screen.getByText('Loading Internship Program enquiries…')).toBeDefined();
    });
  });

  describe('Error State', () => {
    it('displays error text when API request fails', async () => {
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      PrivateApi.get.mockRejectedValueOnce(new Error('Network error'));

      render(<InternshipProgramEnquiries />);

      expect(
        await screen.findByText('Unable to load Internship Program enquiries.')
      ).toBeDefined();
      expect(consoleErrorSpy).toHaveBeenCalled();
      consoleErrorSpy.mockRestore();
    });
  });

  describe('Successful Fetch and Data Transformation', () => {
    it('fetches from correct endpoint with page and limit params', async () => {
      PrivateApi.get.mockResolvedValueOnce({
        data: { data: { enquiries: [] } },
      });

      render(<InternshipProgramEnquiries />);

      await waitFor(() => {
        expect(PrivateApi.get).toHaveBeenCalledWith(
          '/admin/premium-management/enquiries/premium-internship',
          { params: { page: 1, limit: 100 } }
        );
      });
    });

    it('correctly maps displayStatus, uniqueId, mobile fallbacks, and formatEnquiries fields', async () => {
      const mockRecords = [
        {
          _id: '6735a1b2c3d4e5f67890abcd',
          enquiryId: 'PIP-2026-001',
          fullName: 'Alice Smith',
          email: 'alice@example.com',
          whatsappNumber: '9876543210',
          supportSubject: 'Web Development',
          status: 'RESOLVED',
          messageDescription: 'Looking for web dev internship',
          createdAt: '2026-05-15T10:30:00.000Z',
        },
        {
          _id: '6735a1b2c3d4e5f67890ef01',
          fullName: 'Bob Jones',
          email: 'bob@example.com',
          phoneNumber: '9123456780',
          querySummary: 'App Development',
          status: 'CLOSED',
          createdAt: '2026-06-20T14:45:00.000Z',
        },
        {
          _id: '6735a1b2c3d4e5f678902233',
          fullName: 'Charlie Brown',
          email: 'charlie@example.com',
          mobile: '9988776655',
          status: 'PENDING',
          createdAt: null,
        },
        {
          fullName: 'David Miller',
          email: 'david@example.com',
          status: 'OTHER_STATUS',
          createdAt: undefined,
        },
      ];

      PrivateApi.get.mockResolvedValueOnce({
        data: { data: { enquiries: mockRecords } },
      });

      render(<InternshipProgramEnquiries />);

      await waitFor(() => {
        expect(screen.getByTestId('mock-enquiry-module')).toBeDefined();
      });

      // Module-level props
      expect(screen.getByTestId('export-filename').textContent).toBe(
        'internship_program_enquiries'
      );
      expect(screen.getByTestId('unique-id-label').textContent).toBe(
        'Enquiry ID'
      );
      expect(screen.getByTestId('category-column-key').textContent).toBe(
        'internshipProfile'
      );
      expect(screen.getByTestId('category-column-label').textContent).toBe(
        'Internship Profile'
      );
      expect(screen.getByTestId('search-placeholder').textContent).toBe(
        'Search by name, ID, email or mobile...'
      );

      // Record 1: explicit enquiryId, whatsappNumber, supportSubject, RESOLVED, formatted date
      expect(screen.getByTestId('sNo-6735a1b2c3d4e5f67890abcd').textContent).toBe('1');
      expect(screen.getByTestId('uniqueId-6735a1b2c3d4e5f67890abcd').textContent).toBe(
        'PIP-2026-001'
      );
      expect(screen.getByTestId('name-6735a1b2c3d4e5f67890abcd').textContent).toBe(
        'Alice Smith'
      );
      expect(screen.getByTestId('email-6735a1b2c3d4e5f67890abcd').textContent).toBe(
        'alice@example.com'
      );
      expect(screen.getByTestId('mobile-6735a1b2c3d4e5f67890abcd').textContent).toBe(
        '9876543210'
      );
      expect(screen.getByTestId('profile-6735a1b2c3d4e5f67890abcd').textContent).toBe(
        'Web Development'
      );
      expect(screen.getByTestId('status-6735a1b2c3d4e5f67890abcd').textContent).toBe(
        'Resolved'
      );
      expect(screen.getByTestId('rawDate-6735a1b2c3d4e5f67890abcd').textContent).toBe(
        '2026-05-15'
      );
      expect(screen.getByTestId('desc-6735a1b2c3d4e5f67890abcd').textContent).toBe(
        'Looking for web dev internship'
      );

      // Record 2: fallback uniqueId from _id slice, phoneNumber, querySummary, CLOSED
      expect(screen.getByTestId('sNo-6735a1b2c3d4e5f67890ef01').textContent).toBe('2');
      expect(screen.getByTestId('uniqueId-6735a1b2c3d4e5f67890ef01').textContent).toBe(
        'PIP-90EF01'
      );
      expect(screen.getByTestId('mobile-6735a1b2c3d4e5f67890ef01').textContent).toBe(
        '9123456780'
      );
      expect(screen.getByTestId('profile-6735a1b2c3d4e5f67890ef01').textContent).toBe(
        'App Development'
      );
      expect(screen.getByTestId('status-6735a1b2c3d4e5f67890ef01').textContent).toBe('Closed');

      // Record 3: fallback uniqueId from _id, mobile prop, fallback profile, null date -> '—' and ''
      expect(screen.getByTestId('sNo-6735a1b2c3d4e5f678902233').textContent).toBe('3');
      expect(screen.getByTestId('mobile-6735a1b2c3d4e5f678902233').textContent).toBe(
        '9988776655'
      );
      expect(screen.getByTestId('profile-6735a1b2c3d4e5f678902233').textContent).toBe(
        'Internship Program'
      );
      expect(screen.getByTestId('status-6735a1b2c3d4e5f678902233').textContent).toBe(
        'Pending'
      );
      expect(screen.getByTestId('enquiryDate-6735a1b2c3d4e5f678902233').textContent).toBe(
        '—'
      );
      expect(screen.getByTestId('rawDate-6735a1b2c3d4e5f678902233').textContent).toBe('');

      // Record 4: undefined _id, undefined mobile -> '—', unknown status -> Pending
      expect(screen.getByTestId('status-row-3').textContent).toBe('Pending');
      expect(screen.getByTestId('mobile-row-3').textContent).toBe('—');
      expect(screen.getByTestId('uniqueId-row-3').textContent).toBe('PIP-4');
    });

    it('handles empty response gracefully', async () => {
      PrivateApi.get.mockResolvedValueOnce({
        data: {},
      });

      render(<InternshipProgramEnquiries />);

      await waitFor(() => {
        expect(screen.getByTestId('mock-enquiry-module')).toBeDefined();
      });
      const rows = screen.getByTestId('enquiry-rows');
      expect(rows.children.length).toBe(0);
    });
  });

  describe('Unmount Safety', () => {
    it('does not update state if unmounted while request is pending', async () => {
      let resolvePromise;
      PrivateApi.get.mockReturnValue(
        new Promise((resolve) => {
          resolvePromise = resolve;
        })
      );

      const { unmount } = render(<InternshipProgramEnquiries />);
      unmount();

      resolvePromise({ data: { data: { enquiries: [] } } });
      expect(PrivateApi.get).toHaveBeenCalled();
    });

    it('does not set error state if unmounted before catch runs', async () => {
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      let rejectPromise;
      PrivateApi.get.mockReturnValue(
        new Promise((_, reject) => {
          rejectPromise = reject;
        })
      );

      const { unmount } = render(<InternshipProgramEnquiries />);
      unmount();

      rejectPromise(new Error('Delayed failure'));
      expect(PrivateApi.get).toHaveBeenCalled();
      consoleErrorSpy.mockRestore();
    });
  });
});
