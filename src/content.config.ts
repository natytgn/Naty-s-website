import { defineCollection } from 'astro:content';
import { glob, file } from 'astro/loaders';
import { parse } from 'yaml';
import { blogSchema, projectSchema, pageSchema, siteSchema, cvSchema } from './content/schemas';

// Each post / project lives in its own folder with its images:
//   src/content/blog/<slug>/index.md
// `generateId` turns ".../<slug>/index.md" into "<slug>".
const folderId = ({ entry }: { entry: string }) => entry.replace(/\/index\.md$/, '').replace(/\.md$/, '');

// Single-object YAML files (site settings, CV) become one entry with id "main".
const singleYaml = (text: string) => ({ main: parse(text) });

export const collections = {
  blog: defineCollection({
    loader: glob({ pattern: '**/*.md', base: './src/content/blog', generateId: folderId }),
    schema: ({ image }) => blogSchema(image),
  }),
  projects: defineCollection({
    loader: glob({ pattern: '**/*.md', base: './src/content/projects', generateId: folderId }),
    schema: ({ image }) => projectSchema(image),
  }),
  pages: defineCollection({
    loader: glob({ pattern: '*.md', base: './src/content/pages' }),
    schema: ({ image }) => pageSchema(image),
  }),
  site: defineCollection({
    loader: file('src/content/site.yml', { parser: singleYaml }),
    schema: siteSchema,
  }),
  cv: defineCollection({
    loader: file('src/content/cv.yml', { parser: singleYaml }),
    schema: cvSchema,
  }),
};
