"""Minimal allow-list HTML sanitiser for public content.

Blog bodies are authored in the existing admin editor and stored as HTML. The
React SPA renders the sanitised string, so the server — not the browser — decides
which tags and attributes survive. Anything not on the allow-list is dropped,
and ``script``/``style``/``iframe``/``object`` blocks are removed with their
contents.
"""

from html import escape
from html.parser import HTMLParser

ALLOWED_TAGS = {
    'p', 'br', 'hr', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
    'ul', 'ol', 'li', 'strong', 'b', 'em', 'i', 'u', 's',
    'blockquote', 'pre', 'code', 'a', 'img', 'figure', 'figcaption',
    'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td', 'span', 'div',
}

VOID_TAGS = {'br', 'hr', 'img'}

# Tags removed together with everything inside them.
DROP_WITH_CONTENT = {'script', 'style', 'iframe', 'object', 'embed', 'noscript', 'template'}

ALLOWED_ATTRS = {
    'a': {'href', 'title'},
    'img': {'src', 'alt', 'title'},
    'span': {'class'},
    'div': {'class'},
    'td': {'colspan', 'rowspan'},
    'th': {'colspan', 'rowspan'},
}

URL_ATTRS = {'href', 'src'}


def _safe_url(value):
    value = (value or '').strip()
    lowered = value.lower()
    if lowered.startswith(('http://', 'https://', 'mailto:', '/')):
        return value
    return None


class _Sanitizer(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.parts = []
        self._drop_depth = 0

    def handle_starttag(self, tag, attrs):
        tag = tag.lower()
        if tag in DROP_WITH_CONTENT:
            self._drop_depth += 1
            return
        if self._drop_depth or tag not in ALLOWED_TAGS:
            return
        rendered = []
        allowed = ALLOWED_ATTRS.get(tag, set())
        for name, value in attrs:
            name = name.lower()
            if name not in allowed:
                continue
            if name in URL_ATTRS:
                value = _safe_url(value)
                if value is None:
                    continue
            rendered.append(f'{name}="{escape(value or "", quote=True)}"')
        suffix = (' ' + ' '.join(rendered)) if rendered else ''
        self.parts.append(f'<{tag}{suffix}>')

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)

    def handle_endtag(self, tag):
        tag = tag.lower()
        if tag in DROP_WITH_CONTENT:
            if self._drop_depth:
                self._drop_depth -= 1
            return
        if self._drop_depth or tag not in ALLOWED_TAGS or tag in VOID_TAGS:
            return
        self.parts.append(f'</{tag}>')

    def handle_data(self, data):
        if not self._drop_depth:
            self.parts.append(escape(data, quote=False))

    def handle_entityref(self, name):
        if not self._drop_depth:
            self.parts.append(f'&{name};')

    def handle_charref(self, name):
        if not self._drop_depth:
            self.parts.append(f'&#{name};')


def sanitize_html(value):
    """Return ``value`` with only allow-listed markup, or ``''`` for empty input."""
    if not value:
        return ''
    parser = _Sanitizer()
    parser.feed(str(value))
    parser.close()
    return ''.join(parser.parts).strip()


def plain_text(value, limit=None):
    """Strip markup for a summary/excerpt field."""
    if not value:
        return ''
    parser = _Sanitizer()
    parser.feed(str(value))
    parser.close()
    text = ' '.join(''.join(parser.parts).split())
    if limit and len(text) > limit:
        return text[: limit - 1].rstrip() + '…'
    return text
