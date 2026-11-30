import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { AppProvider } from '@/context/AppContext';
import { AppShell } from '@/components/layout/AppShell';
import { GlobalFilterBar } from '@/components/dashboard/GlobalFilterBar';

beforeEach(() => {
  localStorage.clear();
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

describe('UI Shell, Bilingual Switcher & Filters', () => {
  it('renders skip-to-content link and switches EN/HI language cleanly', () => {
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
});
