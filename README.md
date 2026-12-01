# nathaliegribinski.art

Plain HTML and CSS. Nothing to install.

- `src/pages/` — one file per page. The top lines set the page title, Google description and which menu item is highlighted.
- `src/layout/` — header (menu), footer and `<head>`, shared by every page.
- `src/assets/css/style.css` — all colors, fonts and spacing (colors are at the top).
- `src/assets/img/` — images.
- `src/_redirects` — sends old Squarespace addresses to the new ones.
- `site/` — the finished website, made by the build. Don't edit it by hand.

Build: `./build.sh`
Preview: `ruby -run -e httpd site -p 8080`, then open http://localhost:8080

Inquiry button for a painting:

```html
<a class="inquire" data-title="Flying Souls" href="mailto:ngribinski@gmail.com">Inquire about this piece</a>
```
