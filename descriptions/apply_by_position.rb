# encoding: utf-8
# Like apply.rb, but matches the Nth description to the Nth painting (for pages with repeated titles).
require 'cgi'
md, page = ARGV
lines = File.read(md, encoding: 'UTF-8').scan(/^\d+\.\s+\*\*(.+?)\*\*\s+—\s+(.+)$/)
s = File.read(page, encoding: 'UTF-8'); i = 0; bad = []
s = s.gsub(%r{(<figure class="artwork">.*?<span class="artwork-title">(.*?)</span>.*?)(\s*<a class="inquire"|\s*<span class="artwork-sold"|\s*</figcaption>)}m) do
  head, raw, tail = $1, $2, $3
  t, d = lines[i]; i += 1
  title = CGI.unescapeHTML(raw).strip
  bad << "#{i}: page '#{title}' vs list '#{t}'" unless t && title.gsub(/[‘’']/, "'").casecmp?(t.gsub(/[‘’']/, "'"))
  next $& if head.include?('artwork-description') || d.nil?
  "#{head}\n          <div class=\"artwork-description\" hidden><p>#{CGI.escapeHTML(d)}</p></div>#{tail}"
end
abort "titles out of order:\n#{bad.join("\n")}" unless bad.empty?
File.write(page, s); puts "added #{i} of #{lines.size}"
