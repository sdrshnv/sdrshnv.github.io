# sdrshnv.github.io

This site is built with Jekyll and published by GitHub Pages.

## Editing the homepage

Edit [`index.md`](index.md). The content below the front matter (`---`) is
standard Markdown. Commit changes to `main` to publish them.

Site-wide HTML lives in `_layouts/default.html`, and styles live in
`assets/css/style.css`.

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

## Adding a clothing review

Create `_reviews/<slug>.md` with `title`, `brand` and `date` front matter and
write the review in Markdown. It appears automatically on `/clothing/`.

## Wearlog data on review pages

Add `wearlog_id: <item id>` to a review's front matter to show that item's
comfort range from [WearLog](../wearlog) in a banner at the top of the page.
Refresh the numbers with:

```sh
node scripts/update-wearlog.mjs
```

then commit `_data/wearlog.json`. Only items referenced by a review are written,
and only their comfort range, wear count, and average feel by temperature,
activity and wind.

To chart those averages inside a review, put this on its own line in the body:

```liquid
{% include wearlog-chart.html %}
```

Temperature is drawn as a knitted swatch, one stitch per wear, when the data has
rating counts (`by_bucket[].ratings`). Without them, or without JavaScript, the
chart shows average rows for temperature instead.

The chart and banner fetch current numbers from WearLog when the page loads and
then show a green "Live" dot. The committed snapshot is the fallback, shown with
its date, if that request fails.

Reviews marked `published: false` can be previewed with
`bundle exec jekyll serve --unpublished`.
