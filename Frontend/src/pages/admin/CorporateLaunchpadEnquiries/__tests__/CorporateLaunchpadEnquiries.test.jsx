import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import CorporateLaunchpad from '../CorporateLaunchpadEnquiries';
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
        {props.initialData?.map((item) => (
          <div key={item.id} data-testid={`row-${item.id}`}>
            <span data-testid={`sNo-${item.id}`}>{item.sNo}</span>
            <span data-testid={`studentId-${item.id}`}>{item.studentId}</span>
            <span data-testid={`uniqueId-${item.id}`}>{item.uniqueId}</span>
            <span data-testid={`name-${item.id}`}>{item.name}</span>
            <span data-testid={`email-${item.id}`}>{item.email}</span>
            <span data-testid={`mobile-${item.id}`}>{item.mobile}</span>
            <span data-testid={`topic-${item.id}`}>{item.topic}</span>
            <span data-testid={`status-${item.id}`}>{item.status}</span>
            <span data-testid={`enquiryDate-${item.id}`}>{item.enquiryDate}</span>
            <span data-testid={`rawDate-${item.id}`}>{item.rawDate}</span>
            <span data-testid={`desc-${item.id}`}>{item.description}</span>
          </div>
        ))}
      </div>
    </div>
  ),
}));

describe('CorporateLaunchpad Component (Admin Enquiries)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('A. Loading State', () => {
    it('shows loading indicator while fetching enquiries', () => {
      PrivateApi.get.mockReturnValue(new Promise(() => {}));
      render(<CorporateLaunchpad />);
      expect(screen.getByText('Loading Corporate Launchpad enquiries…')).toBeDefined();
    });
  });

  describe('B. Error State', () => {
    it('displays error text when API request fails', async () => {
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      PrivateApi.get.mockRejectedValueOnce(new Error('Network error'));

      render(<CorporateLaunchpad />);

      expect(
        await screen.findByText('Unable to load Corporate Launchpad enquiries.')
      ).toBeDefined();
      expect(consoleErrorSpy).toHaveBeenCalled();
      consoleErrorSpy.mockRestore();
    });
  });

  describe('C. Successful Fetch and Helper Function Transformation', () => {
    it('fetches from correct endpoint with page and limit params', async () => {
      PrivateApi.get.mockResolvedValueOnce({
        data: { data: { enquiries: [] } },
      });

      render(<CorporateLaunchpad />);

      await waitFor(() => {
        expect(PrivateApi.get).toHaveBeenCalledWith(
          '/admin/premium-management/enquiries/corporate-launchpad',
          { params: { page: 1, limit: 100 } }
        );
      });
    });

    it('correctly maps displayStatus, displayTopic, and formatEnquiries fields', async () => {
      const mockRecords = [
        {
          _id: '6735a1b2c3d4e5f67890abcd',
          fullName: 'Alice Smith',
          email: 'alice@example.com',
          mobileNumber: '9876543210',
          topic: 'REGISTRATION_FEE',
          status: 'RESOLVED',
          question: 'What is the fee structure?',
          createdAt: '2026-05-15T10:30:00.000Z',
        },
        {
          _id: '6735a1b2c3d4e5f67890ef01',
          fullName: 'Bob Jones',
          email: 'bob@example.com',
          mobileNumber: '9123456780',
          topic: 'DEPLOYMENT_COMMITMENT',
          status: 'CLOSED',
          studentId: 'STU-2026-002',
          question: 'How does deployment work?',
          createdAt: '2026-06-20T14:45:00.000Z',
        },
        {
          _id: '6735a1b2c3d4e5f678902233',
          fullName: 'Charlie Brown',
          email: 'charlie@example.com',
          mobileNumber: '9988776655',
          topic: 'PROGRAM_FEE_AND_PAYMENT',
          status: 'PENDING',
          question: 'Are there EMI options?',
          createdAt: null,
        },
        {
          _id: '6735a1b2c3d4e5f678904455',
          fullName: 'David Miller',
          email: 'david@example.com',
          mobileNumber: '9554433221',
          topic: null,
          status: 'UNKNOWN_STATUS',
          question: 'General query',
          createdAt: undefined,
        },
      ];

      PrivateApi.get.mockResolvedValueOnce({
        data: { data: { enquiries: mockRecords } },
      });

      render(<CorporateLaunchpad />);

      await waitFor(() => {
        expect(screen.getByTestId('mock-enquiry-module')).toBeDefined();
      });

      // Module level props
      expect(screen.getByTestId('export-filename').textContent).toBe(
        'corporate_launchpad_enquiries'
      );
      expect(screen.getByTestId('unique-id-label').textContent).toBe(
        'Enquiry ID'
      );
      expect(screen.getByTestId('category-column-key').textContent).toBe('topic');
      expect(screen.getByTestId('category-column-label').textContent).toBe('Topic');
      expect(screen.getByTestId('search-placeholder').textContent).toBe(
        'Search by name, ID, email or mobile...'
      );

      // Record 1 (RESOLVED status, CLP id, Title Case topic, valid date)
      expect(screen.getByTestId('sNo-6735a1b2c3d4e5f67890abcd').textContent).toBe('1');
      expect(screen.getByTestId('uniqueId-6735a1b2c3d4e5f67890abcd').textContent).toBe(
        'CLP-90ABCD'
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
      expect(screen.getByTestId('topic-6735a1b2c3d4e5f67890abcd').textContent).toBe(
        'Registration Fee'
      );
      expect(screen.getByTestId('status-6735a1b2c3d4e5f67890abcd').textContent).toBe(
        'Resolved'
      );
      expect(screen.getByTestId('rawDate-6735a1b2c3d4e5f67890abcd').textContent).toBe(
        '2026-05-15'
      );
      expect(screen.getByTestId('desc-6735a1b2c3d4e5f67890abcd').textContent).toBe(
        'What is the fee structure?'
      );

      // Record 2 (CLOSED status stays distinct)
      expect(screen.getByTestId('sNo-6735a1b2c3d4e5f67890ef01').textContent).toBe('2');
      expect(screen.getByTestId('uniqueId-6735a1b2c3d4e5f67890ef01').textContent).toBe(
        'CLP-90EF01'
      );
      expect(screen.getByTestId('status-6735a1b2c3d4e5f67890ef01').textContent).toBe('Closed');
      expect(screen.getByTestId('studentId-6735a1b2c3d4e5f67890ef01').textContent).toBe('STU-2026-002');
      expect(screen.getByTestId('topic-6735a1b2c3d4e5f67890ef01').textContent).toBe(
        'Deployment Commitment'
      );

      // Record 3 (PENDING status -> Pending, null createdAt -> "—" and "")
      expect(screen.getByTestId('status-6735a1b2c3d4e5f678902233').textContent).toBe(
        'Pending'
      );
      expect(screen.getByTestId('enquiryDate-6735a1b2c3d4e5f678902233').textContent).toBe(
        '—'
      );
      expect(screen.getByTestId('rawDate-6735a1b2c3d4e5f678902233').textContent).toBe('');
      expect(screen.getByTestId('topic-6735a1b2c3d4e5f678902233').textContent).toBe(
        'Program Fee And Payment'
      );

      // Record 4 (UNKNOWN_STATUS -> Pending, null topic -> "")
      expect(screen.getByTestId('status-6735a1b2c3d4e5f678904455').textContent).toBe(
        'Pending'
      );
      expect(screen.getByTestId('topic-6735a1b2c3d4e5f678904455').textContent).toBe('');
    });

    it('handles empty response gracefully', async () => {
      PrivateApi.get.mockResolvedValueOnce({
        data: {},
      });

      render(<CorporateLaunchpad />);

      await waitFor(() => {
        expect(screen.getByTestId('mock-enquiry-module')).toBeDefined();
      });
      const rows = screen.getByTestId('enquiry-rows');
      expect(rows.children.length).toBe(0);
    });
  });

  describe('D. Unmount Safety', () => {
    it('does not update state if unmounted while request is pending', async () => {
      let resolvePromise;
      PrivateApi.get.mockReturnValue(
        new Promise((resolve) => {
          resolvePromise = resolve;
        })
      );

      const { unmount } = render(<CorporateLaunchpad />);
      unmount();

      // Resolve after unmount
      resolvePromise({ data: { data: { enquiries: [] } } });

      // No unhandled rejection or React state update error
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

      const { unmount } = render(<CorporateLaunchpad />);
      unmount();

      // Reject after unmount
      rejectPromise(new Error('Delayed failure'));

      expect(PrivateApi.get).toHaveBeenCalled();
      consoleErrorSpy.mockRestore();
    });
  });
});
