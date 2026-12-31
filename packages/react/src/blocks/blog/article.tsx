'use client';

import type { ReactNode } from 'react';
import { ArrowLeftIcon } from 'lucide-react';
import { Avatar } from '@snitt-ui/react/avatar';
import { Button } from '@snitt-ui/react/button';
import { useLocale } from '@snitt-ui/react/locale-provider';
import { Prose } from '@snitt-ui/react/prose';
import { ScrollProgress, ScrollProgressLabel, ScrollProgressTrack } from '@snitt-ui/react/scroll-progress';
import { TableOfContents } from '@snitt-ui/react/table-of-contents';
import { formatDay } from '@snitt-ui/react/lib/dates';
import type { Post, Section } from './posts.ts';

export const readingMinutes = (post: Post): number => {
  const words = post.sections
    .flatMap((section) => [section.title, ...section.paragraphs, ...(section.steps ?? []), ...(section.table?.flat() ?? [])])
    .join(' ')
    .split(/\s+/).length;
  return Math.max(1, Math.ceil(words / 180));
};

export function Byline({ post, withRole = false }: { post: Post; withRole?: boolean }) {
  const locale = useLocale();
  return (
    <span className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
      <span className="font-medium text-foreground">{post.author.name}</span>
      {withRole ? <span className="max-sm:hidden">{post.author.role}</span> : null}
      {/* Each dot stays with what follows it, so a line never ends on one. */}
      <span className="flex gap-x-2">
        <span aria-hidden="true">·</span>
        <time dateTime={post.date}>{formatDay(post.date, locale, { day: 'numeric', month: 'long' })}</time>
      </span>
      <span className="flex gap-x-2">
        <span aria-hidden="true">·</span>
        <span>{readingMinutes(post)} min read</span>
      </span>
    </span>
  );
}

function Body({ section }: { section: Section }) {
  const [head, ...rows] = section.table ?? [];
  return (
    <section id={section.id} aria-labelledby={`${section.id}-title`}>
      <Prose size="lg">
        <h2 id={`${section.id}-title`} className="scroll-mt-0">
          {section.title}
        </h2>
        {section.paragraphs.map((text) => (
          <p key={text}>{text}</p>
        ))}
        {section.steps ? (
          <ol>
            {section.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        ) : null}
        {head ? (
          <table>
            <thead>
              <tr>
                {head.map((cell) => (
                  <th key={cell} scope="col">
                    {cell}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(([name, ...cells]) => (
                <tr key={name}>
                  <th scope="row">{name}</th>
                  {cells.map((cell, index) => (
                    <td key={head[index + 1]}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        ) : null}
      </Prose>
    </section>
  );
}

export interface ArticleProps {
  post: Post;
  onBack: () => void;
  /** What follows the text: the subscribe box and more notes. */
  children: ReactNode;
}

export function Article({ post, onBack, children }: ArticleProps) {
  const sections = post.sections.map(({ id, title }) => ({ id, title }));
  return (
    // The bar at the top covers part of the page, so jumps stop below it.
    <div className="[html:has(&)]:scroll-pt-24">
      <ScrollProgress sections={sections} className="sticky top-0 z-10 bg-background">
        <div className="mx-auto flex w-full max-w-5xl items-center gap-3 px-4 pt-2 sm:px-6">
          <Button variant="ghost" size="sm" className="-ms-2.5 shrink-0" onClick={onBack}>
            <ArrowLeftIcon aria-hidden="true" className="rtl:-scale-x-100" />
            All notes
          </Button>
          <ScrollProgressLabel className="ms-auto" />
        </div>
        <div className="mx-auto w-full max-w-5xl px-4 pb-2 sm:px-6">
          <ScrollProgressTrack />
        </div>
      </ScrollProgress>

      <main className="mx-auto grid w-full max-w-5xl gap-x-12 px-4 pb-16 sm:px-6 lg:grid-cols-[13rem_minmax(0,40rem)] lg:justify-center">
        <header className="mx-auto w-full max-w-[40rem] pt-8 pb-8 sm:pt-14 sm:pb-10 lg:col-start-2">
          <p data-fade className="text-sm font-medium text-muted-foreground">
            {post.topic}
          </p>
          <h1
            data-title
            tabIndex={-1}
            className="sn-focus mt-2 text-[2rem] leading-[1.1] font-semibold tracking-tight text-balance sm:text-5xl sm:leading-[1.05]"
          >
            {post.title}
          </h1>
          <p data-fade className="mt-4 text-lg leading-8 text-pretty text-muted-foreground">
            {post.excerpt}
          </p>
          <div data-fade className="mt-6 flex items-center gap-3">
            <Avatar name={post.author.name} size="sm" aria-hidden="true" />
            <Byline post={post} withRole />
          </div>
        </header>

        <div data-fade className="hidden lg:col-start-1 lg:row-start-2 lg:block">
          <TableOfContents headings={sections} className="sticky top-24" />
        </div>
        <div data-fade className="mx-auto w-full max-w-[40rem] min-w-0 lg:col-start-2 lg:row-start-2">
          <article aria-label={post.title} className="grid gap-12">
            {post.sections.map((section) => (
              <Body key={section.id} section={section} />
            ))}
          </article>
          <div className="mt-16 grid gap-12">{children}</div>
        </div>
      </main>
    </div>
  );
}
