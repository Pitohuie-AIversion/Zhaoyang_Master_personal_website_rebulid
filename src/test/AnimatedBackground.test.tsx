import { render } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import AnimatedBackground from '../components/features/home/AnimatedBackground';

vi.mock('../components/common/DarkModeProvider', () => ({
  useTheme: () => ({ isDark: false }),
}));

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

test('draws a static background for reduced motion and pauses while hidden', () => {
  const media = Object.assign(new EventTarget(), { matches: true });
  vi.stubGlobal('matchMedia', () => media);
  const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
  const schedule = vi.fn().mockReturnValueOnce(0).mockReturnValueOnce(1);
  const cancel = vi.fn();
  vi.stubGlobal('requestAnimationFrame', schedule);
  vi.stubGlobal('cancelAnimationFrame', cancel);
  const ctx = {
    clearRect: vi.fn(), save: vi.fn(), restore: vi.fn(), beginPath: vi.fn(),
    arc: vi.fn(), fill: vi.fn(), moveTo: vi.fn(), lineTo: vi.fn(), stroke: vi.fn(),
    createRadialGradient: () => ({ addColorStop: vi.fn() }),
  };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext')
    .mockReturnValue(ctx as unknown as CanvasRenderingContext2D);

  const { unmount } = render(<AnimatedBackground />);
  expect(ctx.clearRect).toHaveBeenCalledTimes(1);
  window.dispatchEvent(new Event('resize'));
  expect(ctx.clearRect).toHaveBeenCalledTimes(2);
  expect(schedule).not.toHaveBeenCalled();

  media.matches = false;
  media.dispatchEvent(new Event('change'));
  expect(schedule).toHaveBeenCalledTimes(1);
  hidden.mockReturnValue(true);
  document.dispatchEvent(new Event('visibilitychange'));
  expect(cancel).toHaveBeenCalledWith(0);
  expect(schedule).toHaveBeenCalledTimes(1);

  hidden.mockReturnValue(false);
  document.dispatchEvent(new Event('visibilitychange'));
  expect(schedule).toHaveBeenCalledTimes(2);
  unmount();
  expect(cancel).toHaveBeenCalledWith(1);
  document.dispatchEvent(new Event('visibilitychange'));
  media.dispatchEvent(new Event('change'));
  expect(schedule).toHaveBeenCalledTimes(2);
});
