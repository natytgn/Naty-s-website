// Content schemas, shared by Astro (src/content.config.ts) and by
// scripts/check-cms-schema.ts, which checks that the CMS config in
// public/admin/config.yml has the same fields. If you add a field here,
// add it to the CMS config too (the check fails otherwise).
//
// Fields are deliberately loose (mostly optional with defaults) so that
// half-finished CMS drafts still build on their preview branch.
import { z } from 'astro/zod';

// Anything that turns a relative image path into an optimised image.
// Astro passes its own `image()` helper; the schema check passes a stub.
type ImageFn = () => z.ZodType;

export const PROJECT_TAGS = ['AppSec', 'DevSecOps', 'Full-stack', 'Infrastructure', 'AI evals'] as const;
export const PROJECT_STATUSES = ['todo', 'in-progress', 'shipped', 'archived'] as const;

const todo = '[TODO]';

export const blogSchema = (image: ImageFn) =>
  z.object({
    title: z.string(),
    description: z.string().max(200).default(todo),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    tags: z.array(z.string()).default([]),
    cover: image().optional(),
    coverAlt: z.string().optional(),
  });

export const projectSchema = (image: ImageFn) =>
  z.object({
    title: z.string(),
    summary: z.string().default(todo),
    // Only show "Shipped" once Natnael has confirmed it.
    status: z.enum(PROJECT_STATUSES).default('todo'),
    featured: z.boolean().default(false),
    order: z.number().default(100),
    tags: z.array(z.enum(PROJECT_TAGS)).default([]),
    // Public, anonymous description of who it was for, e.g. "A non-profit".
    clientLabel: z.string().default(todo),
    // The real client name renders ONLY when clientPermission is true.
    clientName: z.string().optional(),
    clientPermission: z.boolean().default(false),
    role: z.string().default(todo),
    problem: z.string().default(todo),
    approach: z.string().default(todo),
    security: z.string().default(todo),
    result: z.string().default(todo),
    stack: z.array(z.string()).default([]),
    period: z.string().default(todo),
    links: z
      .array(z.object({ label: z.string(), url: z.url() }))
      .default([]),
    cover: image().optional(),
    coverAlt: z.string().optional(),
  });

export const pageSchema = (image: ImageFn) =>
  z.object({
    title: z.string(),
    intro: z.string().default(todo),
    photo: image().optional(),
    photoAlt: z.string().optional(),
  });

const accent = z.enum(['yellow', 'blue', 'pink', 'teal']);

export const siteSchema = z.object({
  name: z.string(),
  role: z.string(),
  headline: z.string(),
  intro: z.string(),
  credentials: z.array(z.string()).default([]),
  services: z
    .array(z.object({ title: z.string(), text: z.string(), accent: accent }))
    .default([]),
  contact: z.object({
    blurb: z.string(),
    email: z.string(),
    github: z.string(),
    linkedin: z.string(),
    telegram: z.string(),
  }),
});

export const cvSchema = z.object({
  headline: z.string(),
  summary: z.string(),
  pdf: z.string().default('/cv.pdf'),
  experience: z
    .array(
      z.object({
        role: z.string(),
        organisation: z.string(),
        period: z.string(),
        points: z.array(z.string()).default([]),
      }),
    )
    .default([]),
  education: z
    .array(z.object({ title: z.string(), school: z.string(), period: z.string() }))
    .default([]),
  certifications: z
    .array(
      z.object({
        name: z.string(),
        issuer: z.string(),
        year: z.string(),
        url: z.string().optional(),
      }),
    )
    .default([]),
  skills: z
    .array(z.object({ group: z.string(), items: z.array(z.string()) }))
    .default([]),
});
