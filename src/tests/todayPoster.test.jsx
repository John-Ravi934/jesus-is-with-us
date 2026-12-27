import { useState } from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import TodayPoster from '../components/rhema/TodayPoster';

vi.mock('../components/ImageWithBlurhash', () => ({
  default: ({ src, alt, className, style }) => (
    <img src={src} alt={alt} className={className} style={style} />
  )
}));

describe('TodayPoster Carousel Navigation', () => {
  it('moves from Tamil image to English image without snapping back during smooth scroll', () => {
    const parentClick = vi.fn();
    const posters = ['https://example.com/tamil.png', 'https://example.com/english.png'];

    function Wrapper() {
      const [index, setIndex] = useState(0);
      return (
        <div onClick={parentClick}>
          <span data-testid="active-index">{index}</span>
          <TodayPoster posters={posters} activeIndex={index} onChangeIndex={setIndex} />
        </div>
      );
    }

    const { container } = render(<Wrapper />);
    const scrollEl = container.querySelector('.hide-scrollbar');

    Object.defineProperty(scrollEl, 'clientWidth', { value: 500, configurable: true });
    let currentScrollLeft = 0;
    Object.defineProperty(scrollEl, 'scrollLeft', {
      get: () => currentScrollLeft,
      set: (val) => {
        currentScrollLeft = val;
      },
      configurable: true
    });

    scrollEl.scrollTo = vi.fn(({ left }) => {
      // Simulate intermediate smooth-scroll frame still near index 0
      currentScrollLeft = 20;
      fireEvent.scroll(scrollEl);
      // Simulate scroll arriving at target index 1
      currentScrollLeft = left;
      fireEvent.scroll(scrollEl);
    });

    fireEvent.click(screen.getByRole('button', { name: 'Next image' }));

    expect(parentClick).not.toHaveBeenCalled();
    expect(scrollEl.scrollTo).toHaveBeenCalledWith({ left: 500, behavior: 'smooth' });
    expect(screen.getByTestId('active-index')).toHaveTextContent('1');
    expect(screen.getByRole('button', { name: 'Previous image' })).toBeInTheDocument();
  });
});
