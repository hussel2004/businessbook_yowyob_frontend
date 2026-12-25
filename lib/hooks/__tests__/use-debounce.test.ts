import { act, renderHook } from '@testing-library/react';
import { useDebounce } from '../use-debounce';

const start = () => renderHook(({ value }) => useDebounce(value, 500), { initialProps: { value: 'a' } });
const wait = (ms: number) => act(() => { jest.advanceTimersByTime(ms); });

describe('useDebounce', () => {
    beforeEach(() => { jest.useFakeTimers(); });
    afterEach(() => { jest.useRealTimers(); });

    it('rend la première valeur tout de suite, puis attend le délai', () => {
        const { result, rerender } = start();
        expect(result.current).toBe('a');
        rerender({ value: 'ab' });
        wait(499);
        expect(result.current).toBe('a');
        wait(1);
        expect(result.current).toBe('ab');
    });

    it('repart de zéro à chaque frappe', () => {
        const { result, rerender } = start();
        rerender({ value: 'ab' });
        wait(300);
        rerender({ value: 'abc' });
        wait(300);
        expect(result.current).toBe('a');
        wait(200);
        expect(result.current).toBe('abc');
    });
});
