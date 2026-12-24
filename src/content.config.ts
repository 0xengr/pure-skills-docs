import { defineCollection } from 'astro:content';
import type { Loader } from 'astro/loaders';
import { z } from 'astro/zod';
import { loadGuideEntries } from './lib/guides.ts';

const guidesLoader: Loader = {
  name: 'upstream-guides',
  load: async ({ store, parseData, renderMarkdown, logger }) => {
    const entries = loadGuideEntries();
    store.clear();
    for (const item of entries) {
      const data = await parseData({
        id: item.id,
        data: { title: item.title, sourceUrl: item.sourceUrl },
      });
      const rendered = await renderMarkdown(item.markdown);
      store.set({ id: item.id, data, rendered });
    }
    logger.info(`Loaded ${entries.length} upstream guide fragments`);
  },
};

const guides = defineCollection({
  loader: guidesLoader,
  schema: z.object({
    title: z.string(),
    sourceUrl: z.string(),
  }),
});

export const collections = { guides };
