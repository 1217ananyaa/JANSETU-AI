import React from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { AppProvider } from '@/context/AppContext';
import { AppShell } from '@/components/layout/AppShell';
import { GlobalFilterBar } from '@/components/dashboard/GlobalFilterBar';
import { CitizenComplaintPage } from '@/pages/CitizenComplaintPage';
import { LoginPage } from '@/pages/LoginPage';

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

function renderWithProviders(ui: React.ReactElement) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={qc}>
      <AppProvider>
        <MemoryRouter>{ui}</MemoryRouter>
      </AppProvider>
    </QueryClientProvider>,
  );
}

describe('UI Shell, Bilingual Switcher, Complaint Desk, Login & Accessibility', () => {
  it('renders skip-to-content link, live region, and switches EN/HI language cleanly', () => {
    renderWithProviders(
      <AppShell>
        <GlobalFilterBar />
      </AppShell>,
    );

    expect(screen.getByText('Skip to main content')).toBeInTheDocument();
    expect(screen.getByText('JANSETU AI')).toBeInTheDocument();

    const hiBtn = screen.getByRole('button', { name: 'हिंदी' });
    fireEvent.click(hiBtn);

    expect(screen.getByText('जनसेतु AI')).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('hi');
  });

  it('updates district filter selection interactively', () => {
    renderWithProviders(<GlobalFilterBar />);
    const select = screen.getByLabelText('District') as HTMLSelectElement;
    fireEvent.change(select, { target: { value: 'Bhopal' } });
    expect(select.value).toBe('Bhopal');
  });

  it('cascades District -> Area zones and shows live PII masking warning on CitizenComplaintPage', () => {
    renderWithProviders(<CitizenComplaintPage />);
    const districtSelect = screen.getByLabelText(/Select District/i) as HTMLSelectElement;
    fireEvent.change(districtSelect, { target: { value: 'Indore' } });
    const areaSelect = screen.getByLabelText(/Select Area/i) as HTMLSelectElement;
    expect(areaSelect.value).toBe('Vijay Nagar Zone');

    const desc = screen.getByLabelText(/Describe Your Complaint/i);
    fireEvent.change(desc, {
      target: { value: 'No water in ward for 3 days, call 9876543210' },
    });
    expect(screen.getByText(/sensitive item\(s\) detected/i)).toBeInTheDocument();
  });

  it('renders login page with role switching and auto-fill citizen/admin examples', () => {
    renderWithProviders(<LoginPage />);
    expect(screen.getByRole('heading', { name: /Portal Sign In/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Auto-fill Citizen' }));
    expect((screen.getByLabelText(/Display Name/i) as HTMLInputElement).value).toBe(
      'Ananya Sharma',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Auto-fill Admin' }));
    expect((screen.getByLabelText(/Officer ID/i) as HTMLInputElement).value).toBe(
      'admin.cm181@mp.gov.in',
    );
  });
});
