import { getEntry, type CollectionEntry } from 'astro:content';

export async function loadGuideFragment(id: string) {
  const entry = await getEntry('guides', id);
  if (!entry) throw new Error(`Missing guide fragment: ${id}`);
  return entry;
}

export type GuideFragmentEntry = CollectionEntry<'guides'>;
