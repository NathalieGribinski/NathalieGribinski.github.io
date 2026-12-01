# nathaliegribinski.art

Plain HTML and CSS. Hosted free on GitHub Pages.

- Live preview: https://nathaliegribinski.github.io/
- Repository: https://github.com/NathalieGribinski/NathalieGribinski.github.io

## Files

- `src/pages/` — one file per page. The top lines set the page title, Google description and which menu item is highlighted.
- `src/layout/` — header (menu), footer and `<head>`, shared by every page.
- `src/assets/css/style.css` — all colors, fonts and spacing (colors are at the top).
- `src/assets/img/` — images.
- `src/_redirects` — old Squarespace addresses and where they now go. The build turns each into a forwarding page.
- `site/` — the finished website, made by the build. Don't edit it by hand.

## Everyday use

- Preview locally: `./build.sh`, then `ruby -run -e httpd site -p 8080` and open http://localhost:8080
- Publish changes: commit them, then `./publish.sh` (builds and uploads to the `gh-pages` branch; live in about a minute)

Inquiry button for a painting:

```html
<a class="inquire" data-title="Flying Souls" href="mailto:ngribinski@gmail.com">Inquire about this piece</a>
```

## Moving nathaliegribinski.art from Squarespace to GitHub (launch day)

The domain is registered with **Squarespace Domains**. Keep it registered there — only the website moves.

1. **Squarespace → Settings → Domains → nathaliegribinski.art → DNS.**
2. Delete the **Squarespace Defaults** records: the four `A` records (198.185.159.144, 198.185.159.145, 198.49.23.144, 198.49.23.145) and the `www` CNAME pointing to `ext-sq.squarespace.com`. Leave any email records (MX/TXT) alone.
3. Add these records:

   | Host | Type | Value |
   |---|---|---|
   | @ | A | 185.199.108.153 |
   | @ | A | 185.199.109.153 |
   | @ | A | 185.199.110.153 |
   | @ | A | 185.199.111.153 |
   | www | CNAME | nathaliegribinski.github.io |

4. Rename `src/CNAME.on-launch` to `src/CNAME`, commit, run `./publish.sh`, and set the custom domain to `www.nathaliegribinski.art` in the repository's **Settings → Pages**. Tick **Enforce HTTPS** once GitHub offers it (can take up to 24 hours).
5. Wait a few days and check everything works. Then cancel the Squarespace **website** plan — choose to **keep the domain**. Download order history or customer lists first if you need them.
