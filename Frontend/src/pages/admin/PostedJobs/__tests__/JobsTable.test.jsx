import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import JobsTable from '../components/JobsTable';
import { REVIEW_STATUS_TABS } from '../../../../components/admin/common/opportunityStatusTabs';
import { tokenStorage } from '../../../../utils/helper/tokenStorage';

const job = {
  id: 'j1',
  job_id: 'j1',
  jobTitle: 'Backend Engineer',
  company: 'Acme',
  package: '12 LPA',
  openings: 4,
  mode: 'remote',
  status: 'Under Review',
  postedDate: '2026-11-18',
  recruiter: { name: 'Asha Rao', email: 'asha@acme.com' },
};

const captureCsvExport = (jobs) => {
  const createSpy = vi.fn(() => 'blob:mock');
  const revokeSpy = vi.fn();
  Object.defineProperty(URL, 'createObjectURL', { value: createSpy, configurable: true });
  Object.defineProperty(URL, 'revokeObjectURL', { value: revokeSpy, configurable: true });
  const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  const origBlob = globalThis.Blob;
  let csvContent = '';
  globalThis.Blob = class MockBlob extends origBlob {
    constructor(parts, opts) {
      super(parts, opts);
      csvContent = parts.join('');
    }
  };

  try {
    render(<JobsTable jobs={jobs} />);
    fireEvent.click(screen.getByRole('button', { name: /export data/i }));
    return csvContent;
  } finally {
    globalThis.Blob = origBlob;
    clickSpy.mockRestore();
  }
};

describe('JobsTable data source', () => {
  beforeEach(() => {
    tokenStorage.setVerifiedUser({ role: 'admin', canExportCsv: true });
  });

  it('shows a loading message while jobs are being fetched', () => {
    render(<JobsTable jobs={[]} isLoading />);

    expect(screen.getByText('Loading job posts...')).toBeTruthy();
  });

  it('shows the empty state instead of mock jobs when there are no jobs', () => {
    render(<JobsTable jobs={[]} />);

    expect(
      screen.getByText('No job posts found matching your search and filter criteria.')
    ).toBeTruthy();
    expect(screen.queryByText('Senior ML Engineer')).toBeNull();
  });

  it('renders the jobs it is given with No. of Openings between Package and Work Mode', () => {
    render(
      <JobsTable
        jobs={[
          job,
          {
            ...job,
            id: 'j2',
            job_id: 'j2',
            jobTitle: 'QA Engineer',
            recruiter: { name: 'Rohan Mehta', email: 'rohan@acme.com' },
            openings: null,
          },
        ]}
      />
    );

    expect(screen.getByText('Backend Engineer')).toBeTruthy();
    expect(screen.getByText('Asha Rao')).toBeTruthy();

    const headers = screen.getAllByRole('columnheader').map((th) => th.textContent);
    const pkgIdx = headers.indexOf('Package');
    const openingsIdx = headers.indexOf('No. of Openings');
    const modeIdx = headers.indexOf('Work Mode');
    expect(pkgIdx).toBeGreaterThan(-1);
    expect(openingsIdx).toBe(pkgIdx + 1);
    expect(modeIdx).toBe(openingsIdx + 1);

    const rows = screen.getAllByRole('row').slice(1);
    expect(rows[0].querySelectorAll('td')[openingsIdx].textContent).toBe('4');
    expect(rows[1].querySelectorAll('td')[openingsIdx].textContent).toBe('-');
  });

  it('renders Post Type between Job ID and Recruiter Name for Under Review and Posted Jobs', () => {
    render(
      <JobsTable
        jobs={[
          { ...job, id: 'j1', job_id: 'j1', uniqueId: 'HSJ01', postType: 'Paid' },
          { ...job, id: 'j2', job_id: 'j2', uniqueId: 'HSJ02', postType: 'Free' },
        ]}
      />
    );

    const headers = screen.getAllByRole('columnheader').map((th) => th.textContent);
    const jobIdIdx = headers.indexOf('Job ID');
    const postTypeIdx = headers.indexOf('Post Type');
    const recruiterIdx = headers.indexOf('Recruiter Name');
    expect(jobIdIdx).toBeGreaterThan(-1);
    expect(postTypeIdx).toBe(jobIdIdx + 1);
    expect(recruiterIdx).toBe(postTypeIdx + 1);

    const rows = screen.getAllByRole('row').slice(1);
    expect(rows[0].querySelectorAll('td')[postTypeIdx].textContent).toBe('Paid');
    expect(rows[1].querySelectorAll('td')[postTypeIdx].textContent).toBe('Free');
  });

  it('defaults to an empty list when no jobs prop is passed', () => {
    render(<JobsTable />);

    expect(
      screen.getByText('No job posts found matching your search and filter criteria.')
    ).toBeTruthy();
  });

  it('includes NO. OF OPENINGS between PACKAGE and WORK MODE in CSV export', () => {
    const csvContent = captureCsvExport([job]);
    expect(csvContent).toContain('"PACKAGE","NO. OF OPENINGS","WORK MODE"');
    expect(csvContent).toContain('"12 LPA","4","Remote"');
    expect(csvContent).not.toContain('"4","14","8"');
  });

  it('exports real activity counts in CSV instead of hardcoded 4/14/8', () => {
    const csvContent = captureCsvExport([
      {
        ...job,
        application: 3,
        activity: { totalApplications: 3, selected: 1, rejected: 1, pendingInterview: 1 },
      },
    ]);
    expect(csvContent).toContain('"3","1","1","1"');
  });

  it('filters jobs by complete recruiter mobile number including formatted numbers while preserving name and email search', () => {
    const jobsList = [
      {
        ...job,
        id: 'j1',
        job_id: 'j1',
        jobTitle: 'Backend Engineer',
        recruiter: { name: 'Asha Rao', email: 'asha@acme.com', phone: '9876543210' },
      },
      {
        ...job,
        id: 'j2',
        job_id: 'j2',
        jobTitle: 'QA Engineer',
        recruiter: { name: 'Rohan Mehta', email: 'rohan@acme.com', phone: '+91 91234 56789' },
      },
    ];

    render(<JobsTable jobs={jobsList} />);
    const searchInput = screen.getByRole('textbox');

    // Complete mobile number match
    fireEvent.change(searchInput, { target: { value: '9876543210' } });
    expect(screen.getByText('Backend Engineer')).toBeTruthy();
    expect(screen.queryByText('QA Engineer')).toBeNull();

    // Formatted mobile number with country code & spaces
    fireEvent.change(searchInput, { target: { value: '+91 98765 43210' } });
    expect(screen.getByText('Backend Engineer')).toBeTruthy();
    expect(screen.queryByText('QA Engineer')).toBeNull();

    // Stored formatted number matched by plain digits
    fireEvent.change(searchInput, { target: { value: '9123456789' } });
    expect(screen.getByText('QA Engineer')).toBeTruthy();
    expect(screen.queryByText('Backend Engineer')).toBeNull();

    // Existing recruiter name & email search preserved
    fireEvent.change(searchInput, { target: { value: 'asha@acme.com' } });
    expect(screen.getByText('Backend Engineer')).toBeTruthy();
    expect(screen.queryByText('QA Engineer')).toBeNull();
  });

  it('filters cleanly between Under Review, Rejected, and Recheck tabs', () => {
    const reviewJobs = [
      { ...job, id: 'j1', job_id: 'j1', jobTitle: 'Pending Role', status: 'Under Review' },
      { ...job, id: 'j2', job_id: 'j2', jobTitle: 'Rejected Role', status: 'Rejected' },
      { ...job, id: 'j3', job_id: 'j3', jobTitle: 'Recheck Role', status: 'Recheck' },
    ];

    render(<JobsTable jobs={reviewJobs} statusTabs={REVIEW_STATUS_TABS} />);

    fireEvent.click(screen.getByRole('button', { name: /^Rejected/i }));
    expect(screen.getByText('Rejected Role')).toBeTruthy();
    expect(screen.queryByText('Pending Role')).toBeNull();
    expect(screen.queryByText('Recheck Role')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /^Recheck/i }));
    expect(screen.getByText('Recheck Role')).toBeTruthy();
    expect(screen.queryByText('Pending Role')).toBeNull();
    expect(screen.queryByText('Rejected Role')).toBeNull();
  });
});
