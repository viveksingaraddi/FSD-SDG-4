import { describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { VisualPanel } from './VisualPanel';

describe('VisualPanel role scenes', () => {
  it('renders the active scene description, role caption and decorative SVG accessibly', async () => {
    const { rerender } = render(<VisualPanel selectedRole="SCHOOL_ADMIN" />);

    expect(
      screen.getByRole('complementary', { name: /edvarq connected learning preview/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/campus setup, staff & student provisioning/i)).toBeInTheDocument();
    expect(
      screen.getByText(/flat illustration of three school administrators beside a dashboard/i),
    ).toBeInTheDocument();
    expect(screen.getByText('UN SDG 4')).toBeInTheDocument();

    await waitFor(() => {
      expect(document.querySelector('svg.edv-scene-svg')).toHaveAttribute('aria-hidden', 'true');
    });

    rerender(<VisualPanel selectedRole="STUDENT" />);

    expect(
      screen.getByText(/flat illustration of a student with a backpack working at a laptop/i),
    ).toBeInTheDocument();
    expect(
      await screen.findByText(/courses, assignments, timetable & progress/i),
    ).toBeInTheDocument();
  });
});
