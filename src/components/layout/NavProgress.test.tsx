import { act, render, screen } from '@testing-library/react';
import { createMemoryRouter, Outlet, RouterProvider } from 'react-router';
import { describe, expect, it } from 'vitest';
import { NAV_PROGRESS_DELAY_MS, NavProgress } from './NavProgress';

function setup() {
  let release: () => void = () => undefined;
  const router = createMemoryRouter([
    {
      element: (
        <>
          <NavProgress />
          <Outlet />
        </>
      ),
      children: [
        { path: '/', element: <p>Início</p> },
        {
          path: '/lento',
          loader: () => new Promise<null>((resolve) => (release = () => resolve(null))),
          element: <p>Lento</p>,
        },
      ],
    },
  ]);
  const { container } = render(<RouterProvider router={router} />);
  return { router, container, release: () => release() };
}

const bar = (container: HTMLElement) => container.querySelector('[data-nav-progress]');

describe('NavProgress', () => {
  it('shows the bar only when a navigation takes longer than the delay', async () => {
    const { router, container, release } = setup();
    expect(bar(container)).toBeNull();
    act(() => {
      void router.navigate('/lento');
    });
    expect(bar(container)).toBeNull();
    await act(() => new Promise((resolve) => setTimeout(resolve, NAV_PROGRESS_DELAY_MS + 20)));
    expect(bar(container)).not.toBeNull();
    act(() => release());
    expect(await screen.findByText('Lento')).toBeInTheDocument();
    expect(bar(container)).toBeNull();
  });
});
