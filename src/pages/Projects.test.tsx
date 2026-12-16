import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { installBrowserStubs } from '../test/browserStubs.ts';
import Projects from './Projects.tsx';

beforeEach(() => {
  installBrowserStubs();
  window.localStorage.clear();
});

function renderAllWork() {
  return render(
    <MemoryRouter initialEntries={['/projects']}>
      <Projects />
    </MemoryRouter>,
  );
}

describe('All work', () => {
  // A poster attribute downloads at once, for every cover on the page. useLazyVideo sets it when the video
  // nears the viewport instead; with no observer firing, no video should carry one yet.
  it('fetches no video poster before the video nears the viewport', () => {
    const { container } = renderAllWork();
    const videos = [...container.querySelectorAll('video')];
    expect(videos.length).toBeGreaterThan(0);
    for (const v of videos) expect(v.getAttribute('poster')).toBeNull();
  });

  // Filtering swaps the grid silently; a polite live region tells screen reader users what changed.
  it('announces the number of projects shown when the field filter changes', async () => {
    renderAllWork();
    const status = screen.getByRole('status');
    const all = Number(status.textContent?.match(/\d+/)?.[0]);
    expect(status).toHaveTextContent(`Showing ${all} projects`);

    const fields = screen.getByRole('group', { name: 'Field' });
    const option = within(fields).getAllByRole('button')[1];
    await act(async () => fireEvent.click(option));
    const shown = document.querySelectorAll('.pw-gallery > li').length;
    expect(shown).toBeLessThan(all);
    expect(status).toHaveTextContent(new RegExp(`^Showing ${shown} projects? in `));
  });
});
