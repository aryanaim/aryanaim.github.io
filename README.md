# aryanaim.me

Source for [aryanaim.me](https://aryanaim.me), my portfolio: my security research papers and a couple of software projects. It's plain HTML, CSS and JavaScript with no build step, served by GitHub Pages from `main`.

## Layout

```
index.html          home page
caracal.html        project pages
grabbit.html
nids.html           paper pages
qkd_scada.html
rhaap.html
wip.html            placeholder for papers still under review
404.html            not-found page
fonts/              Satoshi, self-hosted
dist/               shader-background.js (prebuilt bundle of the background shader)
                    and warp-text.js (the glass warp on the home page headline)
hi-cat.webp         the cat in the contact section
resume.pdf, cv.pdf, publickey.asc
CNAME, robots.txt, sitemap.xml, favicon.ico
```

## Notes

- With graphics acceleration off, nothing animates. Each page checks WebGL at the top of its `<head>` and sets `window.__NO_GPU`, which every animated piece checks first.
- To preview it locally, serve the repo root with any static file server and open the home page.
