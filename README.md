# sdrshnv.github.io

This site is built with Jekyll and published by GitHub Pages.

## Editing the homepage

Edit [`index.md`](index.md). The content below the front matter (`---`) is
standard Markdown. Commit changes to `main` to publish them.

Site-wide HTML lives in `_layouts/default.html`, and styles live in
`assets/css/style.css`.

## Writing a blog post

Add a Markdown file named `_posts/YYYY-MM-DD-my-post.md`:

```markdown
---
title: My post
---

Post content goes here.
```

It appears at `/blog/my-post/` and is listed on `/blog/` automatically.
Posts dated in the future are skipped until the site is built on or after that
date.

To work on an unfinished post, put it in `_drafts/my-post.md` (no date needed)
and preview it with `bundle exec jekyll serve --drafts`. Drafts are left out of
the published site, but are still visible in the repository if committed.

## Building locally

Install the dependencies once:

```sh
bundle install
```

Build the site:

```sh
bundle exec jekyll build
```

Or start a local server with automatic rebuilding:

```sh
bundle exec jekyll serve --livereload
```

Then open <http://localhost:4000>.
