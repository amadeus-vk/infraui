import { describe, it, expect } from 'vitest';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import AutoScrollText from '../src/components/AutoScrollText';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

describe('AutoScrollText', () => {
  it('clips overflow instead of rendering a scrollable container', () => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = createRoot(host);

    act(() => {
      root.render(
        <AutoScrollText className="text-xs max-w-[180px]" title="http://localhost:8080/long/path">
          long-url-value
        </AutoScrollText>
      );
    });

    const wrapper = host.querySelector('.infraui-auto-scroll');
    expect(wrapper).not.toBeNull();
    expect(wrapper.className).toContain('overflow-hidden');
    expect(wrapper.className).not.toContain('overflow-x-auto');
    expect(wrapper.getAttribute('title')).toBe('http://localhost:8080/long/path');
    expect(host.textContent).toContain('long-url-value');

    act(() => root.unmount());
    host.remove();
  });
});
