#!/usr/bin/env python3
"""Renders services/<slug>/index.html for the eight services (content in content.py), 2026-12-20.

    python3 tools/service-pages/gen.py          # writes the eight pages into services/

Not part of the site and not needed to serve it: the pages are plain HTML. Change the words in content.py (or the
shared template below) and run this again; an edit made by hand in a page is overwritten the next time it runs.
Shared parts are taken from the site's own files so they stay identical: the logo sprite and the service pictures
(index.html), the sky backdrop and decoration (contact/index.html), the footer (index.html, paths re-rooted)."""
import json
import textwrap
import os
import re
import sys
from urllib.parse import quote

HERE = os.path.dirname(os.path.abspath(__file__))
sys.dont_write_bytecode = True  # no __pycache__ left in the site's folder
sys.path.insert(0, HERE)
from content import SERVICES  # noqa: E402

SITE = os.path.abspath(os.path.join(HERE, "..", "..", "docs"))  # the site root (this file is in tools/service-pages/, the site in docs/)
R = "../../"
ORIGIN = "https://0x48lab.com/"

index = open(f"{SITE}/index.html", encoding="utf-8").read()
contact = open(f"{SITE}/contact/index.html", encoding="utf-8").read()


def one(pattern, text, flags=re.S):
    m = re.findall(pattern, text, flags)
    assert len(m) == 1, (pattern, len(m))
    return m[0]


LOGO = one(r'(<svg width="0" height="0" style="position:absolute" aria-hidden="true"><symbol id="hl-logo".*?</svg>)', index)
SVC_DEFS = one(r'<section class="services section" id="services">.*?(<defs>.*?</defs>)', index)
BACKDROP = one(r'(  <!-- ============ Sky backdrop.*?</div>\n  </div>\n)', contact)
BACKDROP = BACKDROP.replace('"../assets/', '"../../assets/')
assert '"../assets' not in BACKDROP and BACKDROP.count("../../assets/") == 2
FLOW = one(r'(    <!-- ============ Sky decoration.*?\n    </div>\n)', contact)
FOOTER = one(r'(  <!-- ============ Footer ============ -->\n  <footer class="tf">.*?</footer>)', index)


def reroot(m):
    attr, url = m.group(1), m.group(2)
    if url == "#top":
        return f'{attr}="{R}"'
    if re.match(r"^(https?:|mailto:|tel:|/|\.\./)", url):
        return m.group(0)
    return f'{attr}="{R}{url}"'


# links only (<a href>); the logo's <use href="#hl-logo"/> points into this page and stays as it is
FOOTER = re.sub(r'(<a\b[^>]*?\shref)="([^"]*)"', reroot, FOOTER)
assert not re.search(r'<a\b[^>]*\shref="#', FOOTER) and FOOTER.count('<use href="#hl-logo"/>') == 1


def symbol(icon):
    return one(rf'(<symbol id="{icon}" .*?</symbol>)', index)


ARROW = '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M1.5 8h13M10 3.5 14.5 8 10 12.5"/></svg>'
CHEV = '<svg class="svp-faq__chev" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="m3.5 6 4.5 4.5L12.5 6"/></svg>'
MAIL = ('<svg class="btn__icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" '
        'stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7"><rect x="2.5" y="4.5" width="19" height="15" rx="2"/>'
        '<path d="m21.5 7-8.5 5.6a1.9 1.9 0 0 1-2 0L2.5 7"/></svg>')

TOC_FOCUS = {
    "mobile-app": "選び方",
    "generative-ai": "最初に決めること",
    "kintone": "選び方",
    "maintenance": "サポートの期限",
    "security": "いまの脆弱性",
    "legacy": "三つの進め方",
    "infrastructure": "Cloudflare",
}

TM_DEFAULT = "その他記載の会社名・製品名は各社の商標または登録商標です。"
TM = {
    "mobile-app": "Flutter・Dart・Android・Google Play は Google LLC の商標です。iOS・Xcode・App Store は Apple Inc. の商標です。",
    "kintone": "kintone はサイボウズ株式会社の登録商標です。",
    "maintenance": "WordPress は WordPress Foundation の商標です。Flutter は Google LLC の商標です。",
    "security": "WordPress は WordPress Foundation の商標です。Flutter は Google LLC の商標です。",
    "infrastructure": "Cloudflare は Cloudflare, Inc. の商標です。",
}


# Line breaks. The pages break between phrases (word-break: auto-phrase, as across the site); the breaks that this
# gets wrong are prevented here, in the text between tags:
# - names of more than one Latin word (Google Play, Apple Inc.) and a name with its version number (Xcode 27,
#   PHP 8.2) are joined by a no-break space;
# - a Latin word (with the kanji or katakana written onto its front, as in 生成AI) and the hiragana after it
#   (its particle: OS で…, Cloudflare による…), or a short （…） or 「…」 and the hiragana after it, stay on one line;
# - a few words the phrase breaker splits (もっと/もらしい, 下/書き, いつ/ごろ, 方/法) never break;
# - a date (2026年11月10日), a range with its unit (2〜3日) and a version with 以前/以降 (8.1 以前) never break.
NBSP = "\u00a0"
LATIN_NAMES = ["Google Play", "App Store", "Google LLC", "Apple Inc.", "Cloudflare, Inc.", "WordPress Foundation",
               "Ray Kids school"]
NAME_VERSION = re.compile(r"(?<![\w.])([A-Za-z][A-Za-z0-9+\-]*) ([0-9][0-9.]*)(?![\w.])")
NB_WORDS = ["もっともらしい", "下書き", "お問い合わせ", "バージョンアップ", "バージョン", "いつごろ", "部分", "一度",
            "管理画面", "わからなく", "方法", "として"]
NUM_PHRASE = re.compile(r"\d{4}年\d{1,2}月(?:\d{1,2}日)?|\d+〜\d+[日週ヶ月年]*|\d[\d.]*[ \u00a0]?(?:以前|以降)")
LATIN_PARTICLE = re.compile(
    r"((?:[一-龯ァ-ヴー]{1,4})?[A-Za-z0-9][A-Za-z0-9.,+\-\u00a0]*|[（「][^（）「」<>]{1,10}[）」]) ?([ぁ-ん]{1,6})")


def nb_text(t):
    for name in LATIN_NAMES:
        t = t.replace(name, name.replace(" ", NBSP))
    t = NAME_VERSION.sub(lambda m: m.group(1) + NBSP + m.group(2), t)
    for w in NB_WORDS:
        # バージョン inside バージョンアップ is wrapped twice; harmless
        t = t.replace(w, f'<span class="svp-nb">{w}</span>')
    t = NUM_PHRASE.sub(lambda m: f'<span class="svp-nb">{m.group(0)}</span>', t)
    # (cannot match inside the tags just written: none has a Latin word followed by hiragana)
    return LATIN_PARTICLE.sub(lambda m: f'<span class="svp-nb">{m.group(0)}</span>', t)


def keep_together(html):
    parts = re.split(r"(<[^>]+>)", html)
    depth_nb = 0
    out = []
    for part in parts:
        if part.startswith("<"):
            if part.startswith('<span class="svp-nb"'):
                depth_nb += 1
            elif part == "</span>" and depth_nb:
                depth_nb -= 1
            out.append(part)
        else:
            out.append(part if depth_nb else nb_text(part))
    return "".join(out)


def r(text):
    """Content strings are trusted HTML with {R} for the site root."""
    if text is None:
        return None
    out = text.replace("{R}", R)
    # a short link and the particle after it (…</a>をご覧ください) stay on one line
    out = re.sub(r'(<a href="[^"]*">[^<]{1,12}</a>[ぁ-ん])', r'<span class="svp-nb">\1</span>', out)
    out = keep_together(out)
    # every & must be an entity; every < must open a known tag
    assert not re.search(r"&(?![a-z]+;|#\d+;)", out), out
    for tag in re.findall(r"</?([a-zA-Z0-9]+)", out):
        assert tag in ("a", "br", "b", "span", "wbr"), (tag, out)
    return out


def wb(title):
    """A service's name where it may wrap (heading, path, neighbours, related links): it breaks after ・ and after
    the の before a noun (モバイルアプリの|開発), never inside a word."""
    return re.sub(r"(・|の)(?=[^ぁ-ん<])", r"\1<wbr>", title)


def u(href):
    return href.replace("{R}", R)


def esc_attr(text):
    return text.replace("&", "&amp;").replace('"', "&quot;").replace("<", "&lt;").replace(">", "&gt;")


def contact_url(s):
    return f"{R}contact/?topic={quote(s['topic'], safe='')}&amp;service={quote(s['title'], safe='')}"


def sec_head(no, sid, title):
    return (f'          <h2 class="svp-h" id="{sid}-h"><span class="svp-h__no">{no}</span>'
            f'<span class="svp-h__ja">{title}</span></h2>\n')


def render_panels(f):
    cols = f.get("cols", len(f["panels"]))
    out = [f'          <ul class="svp-panels" style="--n:{cols}">\n']
    for p in f["panels"]:
        out.append('            <li class="svp-panel">\n')
        out.append(f'              <p class="svp-panel__tag">{r(p["tag"])}</p>\n')
        out.append(f'              <h3>{r(p["title"])}</h3>\n')
        if p.get("text"):
            out.append(f'              <p class="svp-panel__text">{r(p["text"])}</p>\n')
        if p.get("items"):
            out.append("              <ul>\n")
            for it in p["items"]:
                out.append(f"                <li>{r(it)}</li>\n")
            out.append("              </ul>\n")
        if p.get("dl"):
            out.append("              <dl>\n")
            for dt, dd in p["dl"]:
                out.append(f"                <div><dt>{r(dt)}</dt><dd>{r(dd)}</dd></div>\n")
            out.append("              </dl>\n")
        if p.get("fit"):
            out.append(f'              <p class="svp-panel__fit"><b>向いているとき</b>{r(p["fit"])}</p>\n')
        if p.get("link"):
            href, label = p["link"]
            out.append(f'              <p class="svp-panel__link"><a href="{u(href)}">{r(label)}</a></p>\n')
        out.append("            </li>\n")
    out.append("          </ul>\n")
    return "".join(out)


def build_sections(s):
    """Returns [(id, toc label, heading, body html)] in reading order."""
    secs = []
    needs = ['          <ul class="svp-checks">\n']
    needs += [f"            <li>{r(x)}</li>\n" for x in s["needs"]]
    needs.append("          </ul>\n")
    secs.append(("needs", "こんなときに", "こんなときに、ご相談ください", "".join(needs)))

    pts = ['          <ol class="svp-points">\n']
    for i, (h, t) in enumerate(s["points"], 1):
        pts.append(f'            <li class="svp-point"><span class="svp-point__no">{i:02d}</span><h3>{r(h)}</h3><p>{r(t)}</p></li>\n')
    pts.append("          </ol>\n")
    secs.append(("points", "特長", "ハックラボの特長", "".join(pts)))

    rows = ['          <dl class="svp-rows">\n']
    for dt, dd, small in s["rows"]:
        sm = f"<small>{r(small)}</small>" if small else ""
        rows.append(f"            <div><dt>{r(dt)}</dt><dd>{r(dd)}{sm}</dd></div>\n")
    rows.append("          </dl>\n")
    secs.append(("scope", "対応内容", "対応内容", "".join(rows)))

    f = s.get("focus")
    if f:
        body = ""
        if f.get("intro"):
            body += f'          <p class="svp-intro">{r(f["intro"])}</p>\n'
        body += render_panels(f)
        if f.get("note"):
            body += f'          <p class="svp-note">{r(f["note"])}</p>\n'
        after = [x[0] for x in secs].index(f["after"])
        secs.insert(after + 1, (f["id"], TOC_FOCUS[s["slug"]], r(f["title"]), body))

    st = ['          <ol class="svp-steps">\n']
    for i, (h, t) in enumerate(s["steps"], 1):
        st.append(f'            <li class="svp-step"><span class="svp-step__no">{i:02d}</span><div><h3>{r(h)}</h3><p>{r(t)}</p></div></li>\n')
    st.append("          </ol>\n")
    secs.append(("flow", "進め方", "ご相談からの進め方", "".join(st)))

    if s.get("cases"):
        cs = ['          <ul class="svp-cases">\n']
        for c in s["cases"]:
            link = ""
            if c.get("link"):
                href, label = c["link"]
                link = f'<p class="svp-case__link"><a href="{u(href)}">{r(label)}</a></p>'
            cs.append('            <li class="svp-case">'
                      f'<div class="svp-case__fig"><span class="svp-case__stat">{r(c["stat"])}</span>'
                      f'<span class="svp-case__label">{r(c["label"])}</span></div>'
                      f'<div class="svp-case__body"><p class="svp-case__tag">{r(c["tag"])}</p><h3>{r(c["title"])}</h3>'
                      f'<p class="svp-case__text">{r(c["text"])}</p>{link}</div></li>\n')
        cs.append("          </ul>\n")
        secs.append(("works", "実績", "これまでの実績", "".join(cs)))

    fq = ['          <div class="svp-faq">\n']
    for q, a in s["faq"]:
        fq.append("            <details>\n"
                  f'              <summary><span class="svp-faq__mark" aria-hidden="true">Q</span><span>{r(q)}</span>{CHEV}</summary>\n'
                  f'              <div class="svp-faq__a"><span class="svp-faq__mark" aria-hidden="true">A</span><p>{r(a)}</p></div>\n'
                  "            </details>\n")
    fq.append("          </div>\n")
    secs.append(("faq", "よくある質問", "よくある質問", "".join(fq)))

    ln = ['          <ul class="svp-links">\n']
    for href, b, small in s["related"]:
        ln.append(f'            <li><a href="{u(href)}"><span><b>{r(wb(b))}</b><small>{r(small)}</small></span>{ARROW}</a></li>\n')
    ln.append("          </ul>\n")
    secs.append(("related", "関連するページ", "関連するページ", "".join(ln)))
    return secs


def page(i, s):
    slug, title = s["slug"], s["title"]
    url = f"{ORIGIN}services/{slug}/"
    cu = contact_url(s)
    prev_s = SERVICES[i - 1] if i > 0 else None
    next_s = SERVICES[i + 1] if i + 1 < len(SERVICES) else None
    secs = build_sections(s)

    ld = {
        "@context": "https://schema.org",
        "@graph": [
            {"@type": "Service", "name": title, "serviceType": title, "description": s["desc"], "url": url,
             "provider": {"@type": "Organization", "name": "株式会社ハックラボ", "url": ORIGIN}},
            {"@type": "BreadcrumbList", "itemListElement": [
                {"@type": "ListItem", "position": 1, "name": "ホーム", "item": ORIGIN},
                {"@type": "ListItem", "position": 2, "name": "開発・保守", "item": f"{ORIGIN}#services"},
                {"@type": "ListItem", "position": 3, "name": title, "item": url}]},
        ],
    }
    ld_txt = json.dumps(ld, ensure_ascii=False, indent=2).replace("\n", "\n  ")

    badge = '<span class="svp-badge">緊急</span>' if s.get("urgent") else ""
    scope = " / ".join(f'<span class="svp-nb">{x}</span>' for x in s["scope"])

    toc = "".join(
        f'              <li><a href="#{sid}"><span class="svp-toc__no">{n:02d}</span><span>{lab}</span></a></li>\n'
        for n, (sid, lab, _, _) in enumerate(secs, 1))
    body = ""
    for n, (sid, _, head, html) in enumerate(secs, 1):
        body += f'        <section class="svp-sec" id="{sid}" aria-labelledby="{sid}-h">\n'
        body += sec_head(f"{n:02d}", sid, head) + html
        body += "        </section>\n"

    prep = "".join(f"            <li>{r(x)}</li>\n" for x in s["prepare"])
    pw = ('          <p class="svp-note">サーバーやアカウントのパスワードは、フォームに書かないでください。'
          '作業に必要な情報は、ご依頼が決まってから安全な方法で伺います。</p>\n') if s.get("pw_note") else ""

    def pager_link(o, kind):
        if not o:
            return '        <span aria-hidden="true"></span>\n'
        d = f'← SERVICE {o["no"]}' if kind == "prev" else f'SERVICE {o["no"]} →'
        rel = "prev" if kind == "prev" else "next"
        return (f'        <a class="svp-pager__link svp-pager__link--{kind}" href="../{o["slug"]}/" rel="{rel}">'
                f'<span class="svp-pager__dir">{d}</span><span class="svp-pager__name">{r(wb(o["title"]))}</span></a>\n')

    tm = (TM.get(slug, "") + TM_DEFAULT) if slug in TM else TM_DEFAULT.replace("その他記載の", "記載の")

    return f'''<!DOCTYPE html>
<html lang="ja" class="sky svp">
<head>
  <meta charset="UTF-8">
  <script>
    // flags JS before first paint
    document.documentElement.classList.add("js");
  </script>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{title} | 株式会社ハックラボ</title>
  <meta name="description" content="{esc_attr(s["desc"])}">
  <meta property="og:title" content="{title} | 株式会社ハックラボ">
  <meta property="og:description" content="{esc_attr(s["desc"])}">
  <meta property="og:type" content="website">
  <link rel="canonical" href="{url}">
  <meta name="theme-color" content="#d3e7fb">
  <link rel="icon" href="{R}assets/favicon.svg" type="image/svg+xml">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="preload" as="style" href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@300;400;500;600;700;800;900&family=Shippori+Mincho+B1:wght@500;800&family=Montserrat:wght@400;500;600&display=swap">
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@300;400;500;600;700;800;900&family=Shippori+Mincho+B1:wght@500;800&family=Montserrat:wght@400;500;600&display=swap" media="print" onload="this.media='all'">
  <noscript><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@300;400;500;600;700;800;900&family=Shippori+Mincho+B1:wght@500;800&family=Montserrat:wght@400;500;600&display=swap"></noscript>
  <!-- the top page's base styles (same versions), then this page's own (css/service-page.css) -->
  <link rel="stylesheet" href="{R}css/style.css?v=ed4b1fbc-mv1-svc-1221">
  <link rel="stylesheet" href="{R}css/section-grounds.css?v=2">
  <link rel="stylesheet" href="{R}css/typography.css?v=5">
  <link rel="stylesheet" href="{R}css/section-titles.css?v=4">
  <link rel="stylesheet" href="{R}css/layout-scale.css?v=6">
  <link rel="stylesheet" href="{R}css/section-bg.css?v=6">
  <link rel="stylesheet" href="{R}css/header-cta.css?v=1">
  <link rel="stylesheet" href="{R}css/footer.css?v=4">
  <link rel="stylesheet" href="{R}css/sky.css?v=14">
  <link rel="stylesheet" href="{R}css/motion.css?v=1">
  <link rel="stylesheet" href="{R}css/service-page.css?v=1">
  <link rel="stylesheet" href="{R}css/pagetop.css?v=1">
  <script type="application/ld+json">
  {ld_txt}
  </script>
</head>
<body>
  <!-- ============ Service detail page, SERVICE {s["no"]} ({title}), 2026-12-20 ============
       Generated with the seven others from one template (the same parts, in the same order); the top page's
       service card leads here, and the inquiry buttons open the form with this service chosen. -->

  <!-- official logo, monochrome (header / footer) -->
  {LOGO}

  <!-- ============ Progress ============ -->
  <div class="scroll-progress" aria-hidden="true"><span id="scrollProgress"></span></div>
  <div class="noise" aria-hidden="true"></div>

{BACKDROP}

  <!-- ============ Header ============ -->
  <header class="header is-scrolled" id="header">
    <div class="header__inner">
      <a href="{R}" class="brand" aria-label="HackLab トップへ">
        <svg class="brand__logo" viewBox="0 0 167 48" role="img" aria-label="0x48 HackLab"><use href="#hl-logo"/></svg>
        <span class="brand__name">株式会社ハックラボ</span>
      </a>
      <nav class="nav" id="nav" aria-label="メインナビゲーション">
        <ul>
          <li><a href="{R}#strengths"><span>強み</span><em>Strengths</em></a></li>
          <li><a href="{R}#services"><span>開発・保守</span><em>Dev & Support</em></a></li>
          <li><a href="{R}#products"><span>プロダクト</span><em>Products</em></a></li>
          <li><a href="{R}#works"><span>実績</span><em>Works</em></a></li>
          <li><a href="{R}#company"><span>会社情報</span><em>Company</em></a></li>
        </ul>
        <a href="{cu}" class="btn btn--glow btn--sm magnetic">{MAIL}<span>無料で相談する</span></a>
      </nav>
      <button class="menu-toggle" id="menuToggle" aria-label="メニューを開く" aria-expanded="false" aria-controls="nav">
        <span></span><span></span><span></span>
      </button>
    </div>
  </header>

  <main id="top">

{FLOW}
    <!-- the service's picture (as on the top page's card) -->
    <svg width="0" height="0" style="position:absolute" aria-hidden="true">
      {SVC_DEFS}
      {symbol(s["icon"])}
    </svg>

    <!-- ============ Heading ============ -->
    <section class="svp-hero" aria-labelledby="svp-title">
      <div class="svp-wrap">
        <nav class="svp-crumbs" aria-label="現在地">
          <ol>
            <li><a href="{R}">ホーム</a></li>
            <li><a href="{R}#services">開発・保守</a></li>
            <li><span aria-current="page">{r(wb(title))}</span></li>
          </ol>
        </nav>
        <div class="svp-hero__grid" data-anim="rise">
          <div class="svp-hero__text">
            <p class="svp-hero__no"><b>SERVICE {s["no"]}</b><span class="svp-hero__group">{s["group"]}</span>{badge}</p>
            <h1 class="svp-hero__title" id="svp-title">{r(wb(title))}</h1>
            <p class="svp-hero__lead">{r(s["lead"])}</p>
            <p class="svp-hero__scope"><b>対応範囲</b><span>{scope}</span></p>
            <div class="svp-hero__actions">
              <a href="{cu}" class="btn svp-btn magnetic"><span>このサービスを相談する</span>{ARROW}</a>
              <span class="svp-hero__free">ご相談・お見積りは無料です</span>
            </div>
          </div>
          <div class="svp-hero__art" aria-hidden="true"><svg viewBox="0 0 120 90" focusable="false"><use href="#{s["icon"]}"/></svg></div>
        </div>
      </div>
    </section>

    <!-- ============ The reading: contents, then the parts ============ -->
    <div class="svp-wrap">
      <article class="svp-sheet" aria-labelledby="svp-title">
        <nav class="svp-toc" aria-label="このページの目次">
          <p class="svp-toc__title">目次</p>
          <ol>
{toc}          </ol>
          <div class="svp-toc__cta">
            <p>ご相談・お見積りは無料です。</p>
            <a class="svp-toc__btn" href="{cu}">このサービスを相談する{ARROW}</a>
          </div>
        </nav>
        <div class="svp-main">
{textwrap.indent(body, "  ")}        </div>
      </article>

      <!-- ============ Inquiry ============ -->
      <section class="svp-cta" id="inquiry" aria-labelledby="svp-cta-title" data-anim="rise">
        <div class="svp-cta__main">
          <p class="svp-cta__label">お問い合わせ</p>
          <h2 class="svp-cta__title" id="svp-cta-title">{r(s["cta_title"])}</h2>
          <p class="svp-cta__text">ご相談・お見積りは無料です。何をつくるか決まっていない段階でも、お気軽にご相談ください。<span class="svp-nb">お問い合わせフォーム</span>は、このサービスを選んだ状態で開きます。</p>
          <div class="svp-cta__actions">
            <a href="{cu}" class="btn svp-btn magnetic"><span>お問い合わせフォームへ</span>{ARROW}</a>
          </div>
        </div>
        <div class="svp-cta__side">
          <h3>ご相談のときに、わかる範囲でお知らせください</h3>
          <ol>
{prep}          </ol>
{pw}        </div>
      </section>

      <!-- ============ The neighbouring services ============ -->
      <nav class="svp-pager" aria-label="ほかのサービス">
{pager_link(prev_s, "prev")}        <a class="svp-pager__all" href="{R}#services">サービス一覧へ</a>
{pager_link(next_s, "next")}      </nav>
      <p class="svp-tm">{r(tm)}</p>
    </div>
  </main>

{FOOTER}

  <!-- page top button (css/pagetop.css, js/pagetop.js; 2026-12-21) -->
  <div class="pagetop-mark" aria-hidden="true"></div>
  <div class="pagetop">
    <button type="button" class="pagetop__btn" aria-label="ページの先頭へ戻る"><span class="pagetop__ring" aria-hidden="true"><svg viewBox="0 0 58 58" focusable="false"><circle class="pagetop__track" cx="29" cy="29" r="27"/><circle class="pagetop__bar" cx="29" cy="29" r="27" transform="rotate(-90 29 29)"/></svg></span><svg class="pagetop__icon" viewBox="0 0 19 19" aria-hidden="true" focusable="false"><path d="M4.42 11.58 9.5 6.5M9.5 6.5625 14.58 11.6425"/></svg></button>
  </div>

  <script src="{R}js/service-page.js?v=1" defer></script>
  <script src="{R}js/footer-backdrop.js?v=3" defer></script>
  <script src="{R}js/pagetop.js?v=1" defer></script>
  <!-- Cloudflare Web Analytics --><script type='module' src='https://static.cloudflareinsights.com/beacon.min.js' data-cf-beacon='{{"token": "0feaf78a96ca48649fdc2263f9fbb37c"}}'></script><!-- End Cloudflare Web Analytics -->
</body>
</html>
'''


def main():
    out_root = sys.argv[1] if len(sys.argv) > 1 else SITE
    for i, s in enumerate(SERVICES):
        d = os.path.join(out_root, "services", s["slug"])
        os.makedirs(d, exist_ok=True)
        with open(os.path.join(d, "index.html"), "w", encoding="utf-8") as fh:
            fh.write(page(i, s))
        print("wrote", os.path.join(d, "index.html"))


if __name__ == "__main__":
    main()
