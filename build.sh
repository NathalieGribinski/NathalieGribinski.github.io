#!/bin/bash
# Builds the website from src/ into site/.
#
# Each file in src/pages/ starts with a few settings lines, then a line "---",
# then the page's own content:
#
#   title: About Nathalie Gribinski
#   description: One sentence for Google results.
#   nav: about
#   ---
#   <section>...</section>
#
# File names become addresses:
#   index.html            -> /
#   about.html            -> /about/
#   paintings--dots.html  -> /paintings/dots/
#
# Run:  ./build.sh
set -euo pipefail
cd "$(dirname "$0")"

OUT=site
rm -rf "$OUT"
mkdir -p "$OUT"
cp -R src/assets "$OUT/assets"
rm -rf "$OUT/assets/img/_sheets"   # contact sheets used only while building the site, never shown
cp src/_redirects "$OUT/_redirects"
[ -f src/favicon.svg ] && cp src/favicon.svg "$OUT/favicon.svg"
[ -f src/CNAME ] && cp src/CNAME "$OUT/CNAME"
touch "$OUT/.nojekyll"   # tells GitHub Pages to serve files as-is

# Old Squarespace addresses: GitHub Pages can't read _redirects, so make a
# small page at each old address that forwards visitors (and Google) on.
grep -v '^#' src/_redirects | while read -r from to _code; do
  [ -z "$from" ] && continue
  mkdir -p "$OUT$from"
  cat > "$OUT$from/index.html" <<EOF
<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<title>Moved</title>
<link rel="canonical" href="https://www.nathaliegribinski.art$to">
<meta name="robots" content="noindex">
<meta http-equiv="refresh" content="0; url=$to">
<script>location.replace("$to" + location.hash)</script>
</head><body><p>This page has moved to <a href="$to">$to</a>.</p></body></html>
EOF
done

HEAD=$(cat src/layout/head.html)
# Version tags: change whenever the file changes, so browsers fetch the new one right away.
CSS_V=$(cksum < src/assets/css/style.css | cut -d' ' -f1)
JS_V=$(cksum < src/assets/js/main.js | cut -d' ' -f1)
HEAD=${HEAD//\/assets\/css\/style.css/\/assets\/css\/style.css?v=$CSS_V}
HEADER=$(cat src/layout/header.html)
FOOTER=$(cat src/layout/footer.html)
YEAR=$(date +%Y)

for page in src/pages/*.html; do
  name=$(basename "$page" .html)
  title=$(sed -n 's/^title: //p' "$page" | head -1)
  description=$(sed -n 's/^description: //p' "$page" | head -1)
  nav=$(sed -n 's/^nav: //p' "$page" | head -1)
  body=$(sed '1,/^---$/d' "$page")

  if [ "$name" = "index" ]; then
    dir="$OUT"; path="/"; target="$OUT/index.html"
  elif [ "$name" = "404" ]; then
    dir="$OUT"; path="/404.html"; target="$OUT/404.html"   # GitHub Pages looks for /404.html
  else
    rel=${name//--//}
    dir="$OUT/$rel"; path="/$rel/"; target="$dir/index.html"
  fi
  mkdir -p "$dir"

  # Mark the current section in the menu.
  header=$HEADER
  if [ -n "$nav" ]; then
    header=${header//data-nav=\"$nav\"/data-nav=\"$nav\" aria-current=\"page\"}
  fi

  head=${HEAD//\{\{title\}\}/$title}
  head=${head//\{\{description\}\}/$description}
  head=${head//\{\{path\}\}/$path}
  footer=${FOOTER//\{\{year\}\}/$YEAR}

  {
    echo '<!doctype html>'
    echo '<html lang="en" class="no-js">'
    echo "$head"
    echo '<body>'
    echo '<a class="skip-link" href="#main">Skip to content</a>'
    echo "$header"
    echo '<main id="main">'
    echo "$body"
    echo '</main>'
    echo "$footer"
    echo "<script src=\"/assets/js/main.js?v=$JS_V\" defer></script>"
    echo '</body>'
    echo '</html>'
  } > "$target"
  echo "built $path"
done

# Grids show light copies (assets/img/sm/, shortest side 600px); the enlarged
# view still opens the full-quality original (data-full / data-gallery).
ruby -e '
  out = ARGV[0]
  sm = ->(u) { File.exist?(File.join(out, u.sub("/assets/img/", "/assets/img/sm/"))) }
  Dir[File.join(out, "**", "*.html")].each do |page|
    s = File.read(page, encoding: "UTF-8")
    n = s.gsub(/<img src="(\/assets\/img\/[^"]+)"([^>]*)>/) do
      src, rest = $1, $2
      if sm.(src) && !rest.include?("data-full")
        g = rest[/data-gallery="([^"]*)"/, 1]
        gsm = g ? %( data-gallery-sm="#{g.split.map { |u| sm.(u) ? u.sub("/assets/img/", "/assets/img/sm/") : u }.join(" ")}") : ""
        %(<img src="#{src.sub("/assets/img/", "/assets/img/sm/")}" data-full="#{src}"#{gsm}#{rest}>)
      else
        $&
      end
    end
    File.write(page, n) if n != s
  end' "$OUT"

# Version tags on every picture (from its content), so a changed picture is
# fetched fresh instead of an old copy saved in visitors' browsers.
ruby -rdigest -e '
  out = ARGV[0]; tags = {}
  tag = ->(u) { tags[u] ||= (f = File.join(out, u); File.exist?(f) ? Digest::MD5.file(f).hexdigest[0, 8] : nil) }
  Dir[File.join(out, "**", "*.html")].each do |page|
    s = File.read(page, encoding: "UTF-8")
    n = s.gsub(%r{(/assets/img/[^"\s?]+\.(?:webp|jpg|gif|png))(?=["\s])}) { (t = tag.($1)) ? "#{$1}?v=#{t}" : $1 }
    File.write(page, n) if n != s
  end' "$OUT"
