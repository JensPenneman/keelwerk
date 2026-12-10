import { usePage } from '@rspress/core/runtime';
import { Layout as BasicLayout } from '@rspress/core/theme-original';
import { RoadmapTimeline } from './roadmap-timeline.tsx';

/** The default layout, with the timeline above the content of the roadmap page. */
function Layout() {
  return (
    <BasicLayout
      beforeDocContent={
        usePage().page.routePath === '/docs/roadmap/README' ? <RoadmapTimeline /> : undefined
      }
    />
  );
}

export * from '@rspress/core/theme-original';
export { Layout };
