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
[ -f src/favicon.ico ] && cp src/favicon.ico "$OUT/favicon.ico"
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
<script>try { if (document.referrer) sessionStorage.setItem("came-from", document.referrer) } catch (e) {}
location.replace("$to" + location.hash)</script>
</head><body><p>This page has moved to <a href="$to">$to</a>.</p></body></html>
EOF
done

HEAD=$(cat src/layout/head.html)
# Version tags: change whenever the file changes, so browsers fetch the new one right away.
CSS_V=$(cksum < src/assets/css/style.css | cut -d' ' -f1)
JS_V=$(cksum < src/assets/js/main.js | cut -d' ' -f1)
VISITS_V=$(cksum < src/assets/js/visits.js | cut -d' ' -f1)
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
  # Link previews (Messages, WhatsApp, Facebook...) show this page's own painting.
  ogimage=/assets/img/share/$name.jpg
  [ -f "src$ogimage" ] || ogimage=/assets/img/share/index.jpg
  head=${head//\{\{ogimage\}\}/$ogimage}
  [ "$name" != "404" ] && echo "$path" >> "$OUT/.paths"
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
    echo "<script src=\"/assets/js/visits.js?v=$VISITS_V\" defer></script>"
    echo "<script src=\"/assets/js/main.js?v=$JS_V\" defer></script>"
    echo '</body>'
    echo '</html>'
  } > "$target"
  echo "built $path"
done

# Sitemap and robots.txt, so search engines find every page.
{
  echo '<?xml version="1.0" encoding="UTF-8"?>'
  echo '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
  today=$(date +%Y-%m-%d)
  while read -r p; do echo "  <url><loc>https://www.nathaliegribinski.art$p</loc><lastmod>$today</lastmod></url>"; done < "$OUT/.paths"
  echo '</urlset>'
} > "$OUT/sitemap.xml"
rm "$OUT/.paths"
printf 'User-agent: *\nAllow: /\n\nSitemap: https://www.nathaliegribinski.art/sitemap.xml\n' > "$OUT/robots.txt"

# Painting details in a form Google understands (title, medium, size, year, picture),
# added to every page that shows paintings.
ruby -rjson -e '
  out = ARGV[0]; site = "https://www.nathaliegribinski.art"
  artist = { "@type" => "Person", "name" => "Nathalie Gribinski", "url" => site + "/" }
  Dir[File.join(out, "**", "index.html")].each do |page|
    s = File.read(page, encoding: "UTF-8")
    items = s.scan(%r{<figure class="artwork[^"]*">(.*?)</figure>}m).map do |(f)|
      title = f[%r{<span class="artwork-title">([^<]+)</span>}, 1] or next
      src = f[/<img src="([^"]+)"/, 1] or next
      a = { "@type" => "VisualArtwork", "name" => title.strip, "image" => site + src, "creator" => artist }
      f.scan(%r{<span class="artwork-meta">([^<]+)</span>}).flatten.map(&:strip).each do |m|
        if m =~ /\A(?:19|20)\d\d\z/ then a["dateCreated"] = m
        elsif m =~ /\A([\d.]+)\s*[x\u00d7]\s*([\d.]+)(?:\s*[x\u00d7]\s*([\d.]+))?\s*in/
          a["height"] = { "@type" => "Distance", "name" => "#{$2} in" }
          a["width"] = { "@type" => "Distance", "name" => "#{$1} in" }
        elsif m =~ /\b(canvas|paper|board|panel|wood)\b/i
          a["artMedium"] = m
          a["artworkSurface"] = $1.downcase
        end
      end
      if (pr = f[%r{<span class="artwork-price">\$([\d,]+)</span>}, 1])
        a["offers"] = { "@type" => "Offer", "price" => pr.delete(","), "priceCurrency" => "USD",
                        "availability" => "https://schema.org/InStock", "url" => site + page.sub(out, "").sub(/index\.html\z/, "") }
      end
      d = f[%r{<div class="artwork-description"[^>]*>(.*?)</div>}m, 1]
      a["description"] = d.gsub(/<[^>]+>/, "").gsub(/\s+/, " ").strip if d && !d.strip.empty?
      a
    end.compact
    next if items.empty?
    data = { "@context" => "https://schema.org", "@type" => "ItemList",
             "itemListElement" => items.each_with_index.map { |a, i| { "@type" => "ListItem", "position" => i + 1, "item" => a } } }
    json = JSON.generate(data).gsub("</", "<\\/")
    File.write(page, s.sub("</head>", %(<script type="application/ld+json">#{json}</script>\n</head>)))
  end' "$OUT"

# Who the artist is (home and About) and where each page sits (all pages), for Google.
ruby -rjson -e '
  out = ARGV[0]; site = "https://www.nathaliegribinski.art"
  person = { "@type" => "Person", "@id" => site + "/#artist", "name" => "Nathalie Gribinski",
    "url" => site + "/", "image" => site + "/assets/img/nathalie-portrait.webp",
    "jobTitle" => "Artist", "description" => "French-American contemporary abstract painter based in Chicago, creator of the Tourlicoulis universe.",
    "address" => { "@type" => "PostalAddress", "addressLocality" => "Chicago", "addressRegion" => "IL", "addressCountry" => "US" },
    "sameAs" => ["https://www.instagram.com/gribinskinathalie", "https://www.youtube.com/@Ngribinski", "https://www.tiktok.com/@gribinskinathalie"] }
  add = lambda do |page, data|
    s = File.read(page, encoding: "UTF-8")
    json = JSON.generate(data).gsub("</", "<\\/")
    File.write(page, s.sub("</head>", %(<script type="application/ld+json">#{json}</script>\n</head>)))
  end
  Dir[File.join(out, "**", "index.html")].each do |page|
    s = File.read(page, encoding: "UTF-8")
    next if s.include?(%(name="robots" content="noindex"))
    path = page.sub(out, "").sub(/index\.html\z/, "")
    if path == "/"
      add.(page, { "@context" => "https://schema.org", "@graph" => [person,
        { "@type" => "WebSite", "@id" => site + "/#website", "url" => site + "/", "name" => "Nathalie Gribinski", "publisher" => { "@id" => site + "/#artist" } }] })
      next
    end
    add.(page, { "@context" => "https://schema.org" }.merge(person)) if path == "/about/"
    h1 = s[%r{<h1[^>]*>(.*?)</h1>}m, 1].to_s.gsub(/<[^>]+>/, "").gsub(/\s+/, " ").strip
    next if h1.empty?
    crumbs = [["Home", "/"]]
    crumbs << ["Paintings", "/paintings/"] if path.start_with?("/paintings/") && path != "/paintings/"
    crumbs << [h1, path]
    add.(page, { "@context" => "https://schema.org", "@type" => "BreadcrumbList",
      "itemListElement" => crumbs.each_with_index.map { |(n, u), i| { "@type" => "ListItem", "position" => i + 1, "name" => n, "item" => site + u } } })
  end' "$OUT"

# Painting search (Paintings page): give every painting on the series pages an anchor
# (/paintings/dots/#beethoven) and list them all in assets/search.json.
ruby -rjson -e '
  out = ARGV[0]; list = []
  slug = ->(t) { t.downcase.gsub("&#39;", "").gsub(/&[a-z]+;/, " ").unicode_normalize(:nfd).gsub(/[^a-z0-9]+/, "-").gsub(/\A-|-\z/, "") }
  Dir[File.join(out, "paintings", "*", "index.html")].sort.each do |page|
    s = File.read(page, encoding: "UTF-8")
    series = s[%r{<h1>([^<]+)</h1>}, 1].to_s.strip
    url = page.sub(out, "").sub(/index\.html\z/, "")
    used = s.scan(/<figure class="artwork" id="([^"]+)"/).flatten
    n = s.gsub(%r{<figure class="artwork"( id="([^"]+)")?>(.*?)</figure>}m) do
      whole, had, inner = $&, $2, $3
      title = inner[%r{<span class="artwork-title">([^<]+)</span>}, 1]
      next whole unless title
      id = had
      unless id
        base = slug.(title); id = base; k = 2
        while used.include?(id) do id = "#{base}-#{k}"; k += 1 end
        used << id
      end
      img = inner[/<img src="([^"]+)"/, 1].to_s
      sm = img.sub("/assets/img/", "/assets/img/sm/")
      thumb = File.exist?(File.join(out, sm)) ? sm : img
      name = title.gsub("&#39;", [0x2019].pack("U")).gsub("&amp;", "&").strip
      list << { "t" => name, "s" => series, "u" => "#{url}##{id}", "i" => thumb }
      had ? whole : whole.sub(%(<figure class="artwork">), %(<figure class="artwork" id="#{id}">))
    end
    File.write(page, n) if n != s
  end
  File.write(File.join(out, "assets", "search.json"), JSON.generate(list))
  puts "search: #{list.size} paintings"
' "$OUT"

# Shop by Price page (/paintings/by-price/): every painting with a price, taken from the
# series pages, grouped into price ranges and sorted from lowest to highest.
ruby -e '
  out = ARGV[0]; target = File.join(out, "paintings", "by-price", "index.html"); d = [0x2013].pack("U")
  ranges = [[0, 250, "Under $250"], [250, 500, "$250#{" " + d + " "}$500"], [500, 1000, "$500#{" " + d + " "}$1,000"],
            [1000, 2000, "$1,000#{" " + d + " "}$2,000"], [2000, 3000, "$2,000#{" " + d + " "}$3,000"],
            [3000, 5000, "$3,000#{" " + d + " "}$5,000"], [5000, Float::INFINITY, "$5,000 and up"]]
  works = []
  Dir[File.join(out, "paintings", "*", "index.html")].sort.each do |page|
    next if page == target || page.include?("/by-year/") || page.include?("/by-color/")
    s = File.read(page, encoding: "UTF-8")
    series = s[%r{<h1>([^<]+)</h1>}, 1].to_s.strip
    url = page.sub(out, "").sub(/index\.html\z/, "")
    s.scan(%r{<figure class="artwork"(?: id="([^"]+)")?>(.*?)</figure>}m).each do |id, inner|
      price = inner[%r{<span class="artwork-price">\$([\d,]+)</span>}, 1] or next
      link = %(<span class="artwork-meta artwork-series">From <a href="#{url}##{id}">#{series}</a></span>)
      inner = inner.sub(%r{(<span class="artwork-price">)}, "#{link}\n          \\1")
      works << [price.delete(",").to_i, %(<figure class="artwork">#{inner}</figure>)]
    end
  end
  nav = []; groups = []
  ranges.each_with_index do |(lo, hi, label), i|
    list = works.select { |p, _| p >= lo && p < hi }.sort_by { |p, _| p }
    next if list.empty?
    id = "price-#{i + 1}"
    nav << %(<a class="price-chip" href="##{id}">#{label}</a>)
    groups << %(<section class="section series-section price-group" id="#{id}">\n  <div class="container">\n    <h2>#{label} <span class="price-count">#{list.size} #{list.size == 1 ? "painting" : "paintings"}</span></h2>\n    <div class="art-grid">\n      #{list.map(&:last).join("\n      ")}\n    </div>\n  </div>\n</section>)
  end
  up = %(\n    <p class="section-top-wrap"><a class="section-top" href="#top" aria-label="Back to top of page"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg></a></p>)
  groups = groups.each_with_index.map { |g, i| i < groups.size - 1 ? g.sub("\n    </div>\n  </div>\n</section>", "\n    </div>#{up}\n  </div>\n</section>") : g }
  s = File.read(target, encoding: "UTF-8")
  s = s.sub("<!--PRICE-NAV-->", %(<nav class="price-nav" aria-label="Price ranges">#{nav.join}</nav>)).sub("<!--PRICE-GROUPS-->", groups.join("\n"))
  File.write(target, s)
  puts "by price: #{works.size} paintings"
' "$OUT"

# Browse by Year page (/paintings/by-year/): every painting from the series pages,
# grouped by the year it was made, newest first.
ruby -e '
  out = ARGV[0]; target = File.join(out, "paintings", "by-year", "index.html")
  works = Hash.new { |h, k| h[k] = [] }
  Dir[File.join(out, "paintings", "*", "index.html")].sort.each do |page|
    next if page == target || page.include?("/by-price/") || page.include?("/by-color/")
    s = File.read(page, encoding: "UTF-8")
    series = s[%r{<h1>([^<]+)</h1>}, 1].to_s.strip
    url = page.sub(out, "").sub(/index\.html\z/, "")
    s.scan(%r{<figure class="artwork"(?: id="([^"]+)")?>(.*?)</figure>}m).each do |id, inner|
      year = inner.scan(%r{<span class="artwork-meta">\s*((?:19|20)\d\d)\s*</span>}).flatten.first or next
      link = %(<span class="artwork-meta artwork-series">From <a href="#{url}##{id}">#{series}</a></span>)
      inner = inner =~ %r{<span class="artwork-(?:price|sold)">} ? inner.sub(%r{(<span class="artwork-(?:price|sold)">)}, "#{link}\n          \\1") : inner.sub("</figcaption>", "#{link}\n        </figcaption>")
      works[year] << %(<figure class="artwork">#{inner}</figure>)
    end
  end
  years = works.keys.sort.reverse
  up = %(\n    <p class="section-top-wrap"><a class="section-top" href="#top" aria-label="Back to top of page"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg></a></p>)
  nav = years.map { |y| %(<a class="price-chip" href="#year-#{y}">#{y}</a>) }
  groups = years.each_with_index.map do |y, i|
    list = works[y]
    %(<section class="section series-section price-group" id="year-#{y}">\n  <div class="container">\n    <h2>#{y} <span class="price-count">#{list.size} #{list.size == 1 ? "painting" : "paintings"}</span></h2>\n    <div class="art-grid">\n      #{list.join("\n      ")}\n    </div>#{i < years.size - 1 ? up : ""}\n  </div>\n</section>)
  end
  s = File.read(target, encoding: "UTF-8")
  s = s.sub("<!--YEAR-NAV-->", %(<nav class="price-nav" aria-label="Years">#{nav.join}</nav>)).sub("<!--YEAR-GROUPS-->", groups.join("\n"))
  File.write(target, s)
  puts "by year: #{works.values.sum(&:size)} paintings"
' "$OUT"

# Browse by Color page (/paintings/by-color/): every painting grouped by its main colors.
# The colors come from src/assets/data/painting-colors.json (made by tools/painting-colors.py);
# a painting not in that list yet shows under Multicolor.
ruby -rjson -e '
  out = ARGV[0]; target = File.join(out, "paintings", "by-color", "index.html")
  colors = JSON.parse(File.read(ARGV[1]))
  groups_def = [["blues", "Blues &amp; Greens", %w[blue green purple], "#2f7fd1"],
                ["reds", "Reds &amp; Pinks", %w[red pink], "#d6342b"],
                ["warm", "Oranges &amp; Yellows", %w[orange yellow], "#f0a020"],
                ["multicolor", "Multicolor", %w[multicolor], nil],
                ["black-white", "Black &amp; White", %w[black-white], "#f5f3ef"]]
  works = Hash.new { |h, k| h[k] = [] }
  Dir[File.join(out, "paintings", "*", "index.html")].sort.each do |page|
    next if page == target || page.include?("/by-price/") || page.include?("/by-year/")
    s = File.read(page, encoding: "UTF-8")
    series = s[%r{<h1>([^<]+)</h1>}, 1].to_s.strip
    url = page.sub(out, "").sub(/index\.html\z/, "")
    s.scan(%r{<figure class="artwork"(?: id="([^"]+)")?>(.*?)</figure>}m).each do |id, inner|
      src = inner[/<img src="([^"?]+)/, 1] or next
      fam = colors[src] || "multicolor"
      key = groups_def.find { |g| g[2].include?(fam) }[0]
      link = %(<span class="artwork-meta artwork-series">From <a href="#{url}##{id}">#{series}</a></span>)
      inner = inner =~ %r{<span class="artwork-(?:price|sold)">} ? inner.sub(%r{(<span class="artwork-(?:price|sold)">)}, "#{link}\n          \\1") : inner.sub("</figcaption>", "#{link}\n        </figcaption>")
      works[key] << %(<figure class="artwork">#{inner}</figure>)
    end
  end
  used = groups_def.select { |g| works[g[0]].any? }
  up = %(\n    <p class="section-top-wrap"><a class="section-top" href="#top" aria-label="Back to top of page"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg></a></p>)
  nav = used.map { |k, label, _, c| %(<a class="price-chip color-chip" href="#color-#{k}"><span class="color-dot color-dot--#{k}"#{c ? %( style="background:#{c}") : ""}></span>#{label}</a>) }
  groups = used.each_with_index.map do |(k, label), i|
    list = works[k]
    %(<section class="section series-section price-group" id="color-#{k}">\n  <div class="container">\n    <h2>#{label} <span class="price-count">#{list.size} #{list.size == 1 ? "painting" : "paintings"}</span></h2>\n    <div class="art-grid">\n      #{list.join("\n      ")}\n    </div>#{i < used.size - 1 ? up : ""}\n  </div>\n</section>)
  end
  s = File.read(target, encoding: "UTF-8")
  s = s.sub("<!--COLOR-NAV-->", %(<nav class="price-nav" aria-label="Colors">#{nav.join}</nav>)).sub("<!--COLOR-GROUPS-->", groups.join("\n"))
  File.write(target, s)
  puts "by color: #{works.values.sum(&:size)} paintings"
' "$OUT" src/assets/data/painting-colors.json

# Browse by Size page (/paintings/by-size/): every painting grouped by its longest side,
# smallest first; works with no size listed go at the end of Small.
ruby -e '
  out = ARGV[0]; target = File.join(out, "paintings", "by-size", "index.html")
  defs = [["small", 12, "Small", "up to 12 in, for a shelf, a desk or a gift"],
          ["medium", 24, "Medium", "over 12, up to 24 in, for a small wall or a hallway"],
          ["large", 36, "Large", "over 24, up to 36 in, for a bedroom or an office"],
          ["extra-large", 48, "Extra Large", "over 36, up to 48 in, for above a sofa"],
          ["monumental", Float::INFINITY, "Monumental", "over 48 in, for a big wall or a lobby"]]
  works = Hash.new { |h, k| h[k] = [] }
  Dir[File.join(out, "paintings", "*", "index.html")].sort.each do |page|
    next if page.include?("/paintings/by-")
    s = File.read(page, encoding: "UTF-8")
    series = s[%r{<h1>([^<]+)</h1>}, 1].to_s.strip
    url = page.sub(out, "").sub(/index\.html\z/, "")
    s.scan(%r{<figure class="artwork"(?: id="([^"]+)")?>(.*?)</figure>}m).each do |id, inner|
      dims = inner.scan(%r{<span class="artwork-meta">([^<]*)</span>}).flatten.map { |m| m.tr([0xd7].pack("U"), "x").match(/(\d+(?:\.\d+)?)[^\dx]{0,12}x\s*(\d+(?:\.\d+)?)/i) }.compact.first
      long = dims ? [dims[1].to_f, dims[2].to_f].max : nil
      area = dims ? dims[1].to_f * dims[2].to_f : 0
      key = long ? defs.find { |d| d[1] && long <= d[1] }[0] : "small"
      link = %(<span class="artwork-meta artwork-series">From <a href="#{url}##{id}">#{series}</a></span>)
      inner = inner =~ %r{<span class="artwork-(?:price|sold)">} ? inner.sub(%r{(<span class="artwork-(?:price|sold)">)}, "#{link}\n          \\1") : inner.sub("</figcaption>", "#{link}\n        </figcaption>")
      works[key] << [long || 13, area, works[key].size, %(<figure class="artwork">#{inner}</figure>)]
    end
  end
  used = defs.select { |d| works[d[0]].any? }
  up = %(\n    <p class="section-top-wrap"><a class="section-top" href="#top" aria-label="Back to top of page"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg></a></p>)
  nav = used.map { |k, _, label, _| %(<a class="price-chip" href="#size-#{k}">#{label}</a>) }
  groups = used.each_with_index.map do |(k, _, label, hint), i|
    list = works[k].sort_by { |w| w[0, 3] }.map(&:last)
    %(<section class="section series-section price-group" id="size-#{k}">\n  <div class="container">\n    <h2>#{label} <span class="price-count">#{hint} (#{list.size} #{list.size == 1 ? "painting" : "paintings"})</span></h2>\n    <div class="art-grid">\n      #{list.join("\n      ")}\n    </div>#{i < used.size - 1 ? up : ""}\n  </div>\n</section>)
  end
  s = File.read(target, encoding: "UTF-8")
  s = s.sub("<!--SIZE-NAV-->") { %(<nav class="price-nav" aria-label="Sizes">#{nav.join}</nav>) }.sub("<!--SIZE-GROUPS-->") { groups.join("\n") }
  File.write(target, s)
  puts "by size: " + used.map { |d| "#{d[0]} #{works[d[0]].size}" }.join(", ")
' "$OUT"

# Browse by Format page (/paintings/by-format/): every painting grouped by its shape, from
# its size (width x height), or from its picture when no size is listed.
ruby -e '
  out = ARGV[0]; target = File.join(out, "paintings", "by-format", "index.html")
  defs = [["square", "Square"], ["horizontal", "Horizontal"], ["vertical", "Vertical"]]
  # Square in every photo, although the listed size is not.
  fixed = { "in-the-myst-of-fire" => "square", "locked-down" => "square" }
  works = Hash.new { |h, k| h[k] = [] }
  Dir[File.join(out, "paintings", "*", "index.html")].sort.each do |page|
    next if page.include?("/paintings/by-")
    s = File.read(page, encoding: "UTF-8")
    series = s[%r{<h1>([^<]+)</h1>}, 1].to_s.strip
    url = page.sub(out, "").sub(/index\.html\z/, "")
    s.scan(%r{<figure class="artwork"(?: id="([^"]+)")?>(.*?)</figure>}m).each do |id, inner|
      dims = inner.scan(%r{<span class="artwork-meta">([^<]*)</span>}).flatten.map { |m| m.tr([0xd7].pack("U"), "x").match(/(\d+(?:\.\d+)?)[^\dx]{0,12}x\s*(\d+(?:\.\d+)?)/i) }.compact.first
      w, h = dims ? [dims[1].to_f, dims[2].to_f] : [inner[/ width="(\d+)"/, 1].to_f, inner[/ height="(\d+)"/, 1].to_f]
      abort "by format: no size and no picture size for #{id}" unless w > 0 && h > 0
      key = fixed[id] || (w / h > 1.06 ? "horizontal" : h / w > 1.06 ? "vertical" : "square")
      link = %(<span class="artwork-meta artwork-series">From <a href="#{url}##{id}">#{series}</a></span>)
      inner = inner =~ %r{<span class="artwork-(?:price|sold)">} ? inner.sub(%r{(<span class="artwork-(?:price|sold)">)}, "#{link}\n          \\1") : inner.sub("</figcaption>", "#{link}\n        </figcaption>")
      works[key] << %(<figure class="artwork">#{inner}</figure>)
    end
  end
  used = defs.select { |d| works[d[0]].any? }
  up = %(\n    <p class="section-top-wrap"><a class="section-top" href="#top" aria-label="Back to top of page"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg></a></p>)
  nav = used.map { |k, label| %(<a class="price-chip format-chip" href="#format-#{k}"><span class="format-shape format-shape--#{k}"></span>#{label}</a>) }
  groups = used.each_with_index.map do |(k, label), i|
    list = works[k]
    %(<section class="section series-section price-group" id="format-#{k}">\n  <div class="container">\n    <h2>#{label} <span class="price-count">#{list.size} #{list.size == 1 ? "painting" : "paintings"}</span></h2>\n    <div class="art-grid">\n      #{list.join("\n      ")}\n    </div>#{i < used.size - 1 ? up : ""}\n  </div>\n</section>)
  end
  s = File.read(target, encoding: "UTF-8")
  s = s.sub("<!--FORMAT-NAV-->") { %(<nav class="price-nav" aria-label="Formats">#{nav.join}</nav>) }.sub("<!--FORMAT-GROUPS-->") { groups.join("\n") }
  File.write(target, s)
  puts "by format: " + used.map { |d| "#{d[0]} #{works[d[0]].size}" }.join(", ")
' "$OUT"

# The first row of paintings on each page loads right away (the rest loads while scrolling).
ruby -e '
  Dir[File.join(ARGV[0], "**", "index.html")].each do |page|
    s = File.read(page, encoding: "UTF-8"); k = 0
    n = s.gsub(%r{(<figure class="artwork"[^>]*>\s*<img [^>]*?)loading="lazy"}) { k += 1; k <= 4 ? %(#{$1}loading="eager" fetchpriority="high") : $& }
    File.write(page, n) if n != s
  end' "$OUT"

# Warn when a light copy was made from an older version of its picture (fix: tools/small-copies.py).
ruby -rjson -rdigest -e '
  note = JSON.parse(File.read("src/assets/data/small-copies.json"))
  old = Dir["src/assets/img/{commissions,corporate,digital,paintings}/**/*.webp"].reject { |p| note[p.sub("src/", "")] == Digest::MD5.file(p).hexdigest }
  puts "WARNING: #{old.size} light copies out of date, run tools/small-copies.py: #{old.first(5).join(" ")}" if old.any?'

# Grids show light copies (assets/img/sm/, shortest side 600px); the enlarged
# view still opens the full-quality original (data-full / data-gallery).
ruby -e '
  out = ARGV[0]
  sm = ->(u) { File.exist?(File.join(out, u.sub("/assets/img/", "/assets/img/sm/"))) }
  Dir[File.join(out, "**", "*.html")].each do |page|
    s = File.read(page, encoding: "UTF-8")
    n = s.gsub(/<img src="(\/assets\/img\/[^"]+)"([^>]*)>/) do
      whole, src, rest = $&, $1, $2   # keep copies: String#sub below resets $& and $1
      if sm.(src) && !rest.include?("data-full")
        g = rest[/data-gallery="([^"]*)"/, 1]
        gsm = g ? %( data-gallery-sm="#{g.split.map { |u| sm.(u) ? u.sub("/assets/img/", "/assets/img/sm/") : u }.join(" ")}") : ""
        %(<img src="#{src.sub("/assets/img/", "/assets/img/sm/")}" data-full="#{src}"#{gsm}#{rest}>)
      else
        whole
      end
    end
    File.write(page, n) if n != s
  end' "$OUT"

# Version tags on every picture and PDF (from its content), so a changed picture is
# fetched fresh instead of an old copy saved in visitors' browsers.
ruby -rdigest -e '
  out = ARGV[0]; tags = {}
  tag = ->(u) { tags[u] ||= (f = File.join(out, u); File.exist?(f) ? Digest::MD5.file(f).hexdigest[0, 8] : nil) }
  Dir[File.join(out, "**", "*.html")].each do |page|
    s = File.read(page, encoding: "UTF-8")
    n = s.gsub(%r{(/assets/(?:img/[^"\s?]+\.(?:webp|jpg|gif|png)|files/[^"\s?#]+\.pdf))(?=["\s#])}) { (t = tag.($1)) ? "#{$1}?v=#{t}" : $1 }
    File.write(page, n) if n != s
  end' "$OUT"
