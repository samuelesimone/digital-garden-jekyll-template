# frozen_string_literal: true

# Interactive math annotations (see assets/js/interactive-math.js).
#
# For notes/pages with `interactive_math: true` in front matter:
#   * turns `\annottext{id}{text}` into
#     `<span class="annot-text" data-annot="id">text</span>` before Markdown
#     conversion (fenced code blocks are left untouched);
#   * warns at build time about ids used in `\annot{id}{...}` / `\annottext`
#     that have no entry under `annotations:`, unused definitions and
#     invalid ids.
module InteractiveMath
  ID = /[A-Za-z][\w-]*/.freeze
  VALID_ID = /\A#{ID}\z/.freeze
  # text may contain one level of braces, e.g. \annottext{d}{$$d_{ij}$$}
  ANNOTTEXT = /\\annottext\{(#{ID})\}\{((?:[^{}]|\{[^{}]*\})*)\}/.freeze
  ANNOT = /\\annot\{(#{ID})\}/.freeze
  FENCED_CODE = /(^ {0,3}(?:```|~~~).*?^ {0,3}(?:```|~~~)[^\n]*$)/m.freeze

  def self.process(doc)
    return unless doc.data['interactive_math']

    where = doc.respond_to?(:relative_path) ? doc.relative_path : doc.path
    defs = doc.data['annotations']
    unless defs.nil? || defs.is_a?(Hash)
      Jekyll.logger.warn 'InteractiveMath:', "#{where}: `annotations` must be a map of id => definition"
      defs = nil
    end
    defs ||= {}

    used = []
    parts = doc.content.split(FENCED_CODE)
    parts.each_with_index do |part, i|
      next if i.odd? # captured fenced code block

      part.scan(ANNOT) { used << Regexp.last_match(1) }
      parts[i] = part.gsub(ANNOTTEXT) do
        id = Regexp.last_match(1)
        used << id
        %(<span class="annot-text" data-annot="#{id}">#{Regexp.last_match(2)}</span>)
      end
    end
    doc.content = parts.join

    defs.each_key do |id|
      next if id.to_s.match?(VALID_ID)

      Jekyll.logger.warn 'InteractiveMath:', "#{where}: invalid annotation id #{id.inspect} " \
                                             '(use letters, digits, - and _, starting with a letter)'
    end
    (used.uniq - defs.keys.map(&:to_s)).each do |id|
      Jekyll.logger.warn 'InteractiveMath:', "#{where}: annotation \"#{id}\" is used but not defined"
    end
    (defs.keys.map(&:to_s) - used).each do |id|
      Jekyll.logger.warn 'InteractiveMath:', "#{where}: annotation \"#{id}\" is defined but never used"
    end
  end
end

Jekyll::Hooks.register [:documents, :pages], :pre_render do |doc|
  InteractiveMath.process(doc)
end
