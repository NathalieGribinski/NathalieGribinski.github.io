# encoding: utf-8
# Adds approved descriptions to a page.
# Usage: ruby descriptions/apply.rb descriptions/dots.md src/pages/paintings--dots.html
require 'cgi'
md, page = ARGV
desc = {}
File.read(md, encoding: 'UTF-8').scan(/^\d+\.\s+\*\*(.+?)\*\*\s+—\s+(.+)$/) { |t, d| desc[t.strip] = d.strip }
s = File.read(page, encoding: 'UTF-8')
done = []
s = s.gsub(%r{(<figure class="artwork">.*?<span class="artwork-title">(.*?)</span>.*?)(\s*<a class="inquire"|\s*<span class="artwork-sold"|\s*</figcaption>)}m) do
  head, raw_title, tail = $1, $2, $3
  title = CGI.unescapeHTML(raw_title).strip
  d = desc[title]
  if d && !head.include?('artwork-description')
    done << title
    "#{head}\n          <div class=\"artwork-description\" hidden><p>#{CGI.escapeHTML(d)}</p></div>#{tail}"
  else
    $&
  end
end
File.write(page, s)
missing = desc.keys - done
puts "added #{done.size} of #{desc.size}#{missing.empty? ? '' : " — not found: #{missing.join(', ')}"}"
