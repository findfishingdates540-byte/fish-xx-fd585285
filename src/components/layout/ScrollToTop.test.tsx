import { act, fireEvent, render, cleanup } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom';
import { ScrollToTop } from './ScrollToTop';

let height = 8000;
let offset = 0;
const scrollTo = vi.fn((options: ScrollToOptions) => { offset = options.top ?? 0; });

function Pages() {
  const navigate = useNavigate();
  return <Routes>
    <Route path="/feed" element={<button onClick={() => {
      // Model the browser clamping the offset when the tall feed disappears.
      height = 900;
      offset = 0;
      navigate('/profile');
    }}>Open profile</button>} />
    <Route path="/profile" element={<button onClick={() => navigate(-1)}>Back</button>} />
  </Routes>;
}

function openProfile() {
  const screen = render(<MemoryRouter initialEntries={['/feed']}>
    <ScrollToTop /><Pages />
  </MemoryRouter>);
  offset = 2640;
  // No scroll event: the capture listener must save the latest offset.
  fireEvent.click(screen.getByText('Open profile'));
  return screen;
}

beforeEach(() => {
  vi.useFakeTimers();
  height = 8000;
  offset = 0;
  vi.spyOn(window, 'scrollY', 'get').mockImplementation(() => offset);
  vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(800);
  vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockImplementation(() => height);
  vi.stubGlobal('scrollTo', scrollTo);
  scrollTo.mockClear();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('feed profile round trip', () => {
  it('opens the profile at the top and restores the clicked feed position on Back', () => {
    const screen = openProfile();
    expect(offset).toBe(0);
    fireEvent.click(screen.getByText('Back'));
    height = 8000;
    act(() => { vi.advanceTimersByTime(300); });
    expect(offset).toBe(2640);
  });

  it('waits for a slow feed instead of losing the saved position after two seconds', () => {
    const screen = openProfile();
    fireEvent.click(screen.getByText('Back'));
    act(() => { vi.advanceTimersByTime(3000); });
    expect(offset).toBe(0);
    height = 8000;
    act(() => { vi.advanceTimersByTime(100); });
    expect(offset).toBe(2640);
  });

  it('does not pull the user back after they start scrolling while the feed loads', () => {
    const screen = openProfile();
    fireEvent.click(screen.getByText('Back'));
    fireEvent.wheel(window);
    height = 8000;
    offset = 400;
    act(() => { vi.advanceTimersByTime(3000); });
    expect(offset).toBe(400);
  });
});