# Client image filenames

Drop client-supplied photos into these paths. `.jpg`, `.webp`, and `.png` are
accepted; update the matching `image` value in `src/data/therapies.ts` or
`src/data/packages.ts` when a filename changes. Missing photos fall back to
the existing treatment-room image.

## Site images

- `editorial/membership.webp` — homepage hero photo
- `featured-video-poster.jpg` — homepage video poster
- `editorial/reviews.webp` — reviews page banner
- `editorial/journal.webp` — default article cover

## Therapy images

Place therapy photos in `therapies/`:

The catalog points at the `*-hd.webp` files. Keep portrait framing and use
responsive images sized for the detail page. Run `npm run test:assets` after
replacing images.

## Package images

The package cards use `package1.jpg`, `package2.jpg`, and `package3.jpg` in the
same order as the package records in `src/data/packages.ts`.
