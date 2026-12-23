#!/usr/bin/env python3
"""Rewrite the site's prose in a plain-text file instead of in the HTML.

    python3 tools/copy-deck.py extract   # index.html -> copy/copy-deck.md (+ lock)
    python3 tools/copy-deck.py apply     # copy/copy-deck.md -> index.html
    python3 tools/copy-deck.py todo      # list the blocks that still hold a placeholder

Every editable piece of text in index.html carries a data-copy="id" attribute. extract
writes each one into copy-deck.md under a `## [id]` heading, with a note saying what it is
and how long it is now, and records the text in copy-deck.lock.json.

Rewrite the text under each heading. Leave the ids alone and keep the blocks in any order.
Inline markup (<code>, <a>, <span class="todo">) is part of the text: keep it if you want it.
Delete a placeholder <span class="todo">...</span> once you've written the real thing.

apply only replaces a block if index.html still holds the text the lock recorded, so an edit
made straight in the HTML is never silently overwritten: it reports the conflict instead.
Run extract again after resolving it. Nothing outside data-copy elements is touched.
"""
import html
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HTML = os.path.join(ROOT, 'index.html')
DECK = os.path.join(ROOT, 'copy', 'copy-deck.md')
LOCK = os.path.join(ROOT, 'copy', 'copy-deck.lock.json')

# an element carrying data-copy, and everything up to its own closing tag
# (copy elements never nest an element of their own tag name, so non-greedy is exact)
ELEM = re.compile(r'<(\w+)\b([^>]*?)\sdata-copy="([^"]+)"([^>]*)>(.*?)</\1>', re.S)
META = re.compile(r'<meta data-copy="([^"]+)" name="description" content="([^"]*)">')
BLOCK = re.compile(r'^## \[([^\]]+)\]\n(?:<!--.*?-->\n)?\n?(.*?)(?=^## \[|\Z)', re.S | re.M)

ROLE = [
    ('meta.description', 'search-result summary, not shown on the page (keep under ~155 characters)'),
    ('hero.role', 'one line under your name'),
    ('hero.bio', 'opening paragraph: who you are and what this site is'),
    ('case.heading', 'heading for the case page'),
    ('case.intro', 'intro to the case, above the numbered parts'),
    ('.name', 'part name, matches the number on the model'),
    ('.spec', 'short spec line under the part name'),
    ('case.part', 'what this part is and anything you learned building it'),
    ('build.printing', 'printing: printer, material, settings, what failed'),
    ('build.ssd.figure', 'caption under a live number'),
    ('build.ssd.footnote', 'small print under the table'),
    ('build.ssd', 'why the SSD: the microSD story, in your words'),
    ('projects.heading', 'heading for the projects page'),
    ('projects.intro', 'line under the projects heading'),
    ('.sub', 'project subtitle: stack and status'),
    ('.tags', 'project tool list'),
    ('projects.', 'project description'),
]


def role(key):
    for prefix, what in ROLE:
        if prefix.startswith('.') and key.endswith(prefix):
            return what
        if key.startswith(prefix) and not prefix.startswith('.'):
            return what
    return 'text'


def words(text):
    return len(re.sub(r'<[^>]+>', ' ', text).split())


def read_html():
    src = open(HTML, encoding='utf-8').read()
    found = {m.group(3): m for m in ELEM.finditer(src)}
    meta = {m.group(1): m for m in META.finditer(src)}
    return src, found, meta


def extract():
    src, found, meta = read_html()
    order = sorted(list(found.items()) + list(meta.items()), key=lambda kv: kv[1].start())
    lock, out = {}, [
        '# Copy deck', '',
        'Rewrite the text under each `## [id]` heading, in your own voice.',
        'Leave the ids alone. Inline markup is part of the text; keep it if you want it.',
        'Blocks marked PLACEHOLDER still hold a dashed-underline note for you: replace the whole',
        '<span class="todo">...</span> with the real text.', '',
        'Then run:  `python3 tools/copy-deck.py apply`', '', '---', '']
    for key, m in order:
        text = html.unescape(m.group(2)) if key in meta else m.group(5).strip()
        lock[key] = text
        note = f'{role(key)} | currently {words(text)} words'
        if 'class="todo"' in text:
            note += ' | PLACEHOLDER'
        out += [f'## [{key}]', f'<!-- {note} -->', '', text, '']
    os.makedirs(os.path.dirname(DECK), exist_ok=True)
    open(DECK, 'w', encoding='utf-8').write('\n'.join(out))
    json.dump(lock, open(LOCK, 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    print(f'wrote {len(lock)} blocks to {os.path.relpath(DECK, ROOT)}')


def apply():
    if not (os.path.exists(DECK) and os.path.exists(LOCK)):
        sys.exit('no deck yet: run extract first')
    lock = json.load(open(LOCK, encoding='utf-8'))
    deck = {k: v.strip() for k, v in BLOCK.findall(open(DECK, encoding='utf-8').read())}
    src, found, meta = read_html()
    changed, conflicts, rejected, unknown = [], [], [], [k for k in deck if k not in lock]
    edits = []
    for key, new in deck.items():
        if key not in lock or new == lock[key]:
            continue
        if key in meta:
            m = meta[key]; cur = html.unescape(m.group(2))
            if cur != lock[key]:
                conflicts.append(key); continue
            edits.append((m.start(2), m.end(2), html.escape(new, quote=True)))
        elif key in found:
            m = found[key]
            if m.group(5).strip() != lock[key]:
                conflicts.append(key); continue
            if re.search(r'</?(p|div|section|h[1-6]|li|ul|ol|table)\b', new):
                rejected.append(key + ': has a block-level tag (p, div, li...); keep blocks to inline markup'); continue
            edits.append((m.start(5), m.end(5), new))
        else:
            rejected.append(key + ': no longer in index.html'); continue
        lock[key] = new; changed.append(key)
    for a, b, text in sorted(edits, reverse=True):
        src = src[:a] + text + src[b:]
    if changed:
        tmp = HTML + '.new'
        open(tmp, 'w', encoding='utf-8').write(src)
        os.replace(tmp, HTML)
        json.dump(lock, open(LOCK, 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    print(f'applied {len(changed)} block(s)' + (': ' + ', '.join(changed) if changed else ''))
    for c in conflicts:
        print('  skipped', c, '- index.html changed since extract; re-run extract after checking it')
    for r in rejected:
        print('  skipped', r)
    for u in unknown:
        print('  ignored unknown id', u)
    todo(quiet=True)


def todo(quiet=False):
    src, found, meta = read_html()
    left = [k for k, m in found.items() if 'class="todo"' in m.group(5)]
    if left:
        print(f'{len(left)} placeholder(s) left: ' + ', '.join(left))
    elif not quiet:
        print('no placeholders left')


if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else ''
    {'extract': extract, 'apply': apply, 'todo': todo}.get(cmd, lambda: sys.exit(__doc__))()
