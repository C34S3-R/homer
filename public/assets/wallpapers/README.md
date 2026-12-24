# Background images

Drop your own images here. The theme reads these two filenames:

| File         | Where it shows                                |
| ------------ | --------------------------------------------- |
| `home-bg.jpg` | Dashboard page + the boot intro screen         |
| `ctf-bg.jpg`  | CTF Arena page (`/#ctf`)                       |

Any image works; the page darkens and slightly desaturates it, so busy photos
still read as a background. Keep the filename exactly `home-bg.jpg` /
`ctf-bg.jpg` (convert PNG/WebP to JPG first), overwrite the existing file, and
reload with `Ctrl+Shift+R`.

- **Live site:** copy the new image straight into
  `homepage/homer/dist/assets/wallpapers/` — no rebuild needed.
- **Permanent:** put it in this folder and rebuild (`pnpm build` in `homer/`),
  so the next build does not overwrite it.

A wide crop (roughly 16:9, 1600px or larger) looks best. The dashboard shows the
area around 74% / 42% of the image; the CTF page centres its crop.
