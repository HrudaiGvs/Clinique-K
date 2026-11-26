"""
Clinique K — static site builder (run locally; nothing in _build/ is needed on the server).

  py build.py      -> refreshes shared head/header/footer on every page, rebuilds the
                      treatment-page heroes, and writes a subset icon font + icons.css
Then compile CSS (see README.md).
"""
import html as htmllib
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BUILD = os.path.dirname(os.path.abspath(__file__))
os.chdir(ROOT)

VERSION = "25"
PHONE = "+918374623067"
PHONE_2 = "+918328269920"
PHONE_LABEL = "+91 83746 23067"
PHONE_2_LABEL = "+91 83282 69920"
WHATSAPP = "https://wa.me/918374623067"
EMAIL = "cliniquekwellness@gmail.com"
ADDRESS = "4th Floor, Siri Sampada Hitech, Kavuri Hills, Madhapur, Hyderabad 500033"
HOURS = "Open daily, 10 AM – 7 PM"
INSTAGRAM = "https://www.instagram.com/cliniquek_aesthetics"
FACEBOOK = "https://www.facebook.com/p/Clinique-K-61576429806316/"

CATEGORIES = [
    {
        "key": "aesthetics", "label": "Face & Skin", "title": "Facial Aesthetics & Skin Health", "img": "assets/img/s-2.webp",
        "desc": "Physician-led non-surgical cosmetic treatments designed to enhance your natural features, restore youthful contours, and promote radiant skin vitality.",
        "items": [
            ("Anti-Aging Treatments", "anti-aging-treatments.html", "Fine line softening and youthful expression preservation."),
            ("Acne Scar Treatment", "acne-scar-treatment.html", "Targeted resurfacing and collagen stimulation."),
            ("Pigmentation & Tone Correction", "pigmentation-tone-correction.html", "Even complexion and blemish reduction."),
            ("Face Rejuvenation", "face-rejuvenation.html", "Hydrating glow and micro-needling therapies."),
            ("Facial Contouring", "facial-contouring.html", "Subtle jawline and cheek volume enhancement."),
            ("Lip Enhancement", "lip-enhancement.html", "Natural lip definition, hydration, and symmetry."),
        ],
    },
    {
        "key": "hair", "label": "Hair", "title": "Hair Restoration & Scalp Health", "img": "assets/img/s-3.webp",
        "desc": "Advanced surgical and non-surgical hair restoration methods to combat thinning, restore natural density, and nourish follicle vitality.",
        "items": [
            ("Hair Transplant (FUE)", "hair-transplant-fue.html", "Precision graft placement for natural hairline restoration."),
            ("Hair Regrowth Therapies", "hair-regrowth-therapies.html", "Growth factor and regenerative therapies for root health."),
            ("Scalp & Follicle Assessment", "scalp-follicle-assessment.html", "Trichoscopic diagnostics to uncover root causes of hair loss."),
            ("Guided Post-Care & Maintenance", "hair-post-care-maintenance.html", "Personalized regimens to preserve graft survival and native density."),
        ],
    },
    {
        "key": "dental", "label": "Smile", "title": "Dental Care & Smile Design", "img": "images/smile/smile-designing.webp", "pos": "object-[62%_50%]",
        "desc": "Expert restorative and cosmetic dental treatments to optimize bite function, replace missing teeth, and craft confident smiles.",
        "items": [
            ("Smile Designing", "smile-designing.html", "Digital aesthetic planning, veneers, and symmetry correction."),
            ("Dental Implants", "dental-implants.html", "Long-term tooth replacement restoring strong bite function."),
            ("Restorative Care & Alignment", "restorative-care-alignment.html", "Crowns, bridges, bonding, and bite alignment."),
            ("Oral Health Foundation", "oral-health-foundation.html", "Deep cleaning, gum care, and preventive oral wellness."),
        ],
    },
    {
        "key": "surgery", "label": "Surgery", "title": "Cosmetic & Maxillofacial Surgery", "img": "assets/img/s-1.webp",
        "desc": "Expert oral and maxillofacial surgical solutions performed with surgical precision for structural, reconstructive, and aesthetic facial needs.",
        "items": [
            ("Maxillofacial Surgery", "maxillofacial-surgery.html", "Specialized jaw and facial structural procedures."),
            ("Facial Trauma Care & Reconstruction", "facial-trauma-reconstruction.html", "Post-traumatic assessment and reconstructive treatment planning."),
            ("Facial & Neck Procedures", "facial-neck-procedures.html", "Surgical contour refinement for neck and jawline definition."),
            ("Minor Surgical Procedures", "minor-surgical-procedures.html", "In-clinic removal of skin tags, mole evaluation, and cyst care."),
        ],
    },
]
PAGE_CATEGORY = {h: c for c in CATEGORIES for (_, h, _) in c["items"]}
ICON_FIXES = {"ph-lips": "ph-smiley", "ph-blur": "ph-drop-half", "ph-spa": "ph-flower-lotus",
              "ph-straighten": "ph-ruler", "ph-facebook": "ph-facebook-logo"}


def esc(s):
    return s.replace("&", "&amp;")


# ---------------------------------------------------------------- inline icons (stroke, 24px grid)
ICONS = {
    "arrow": '<path d="M5 12h14M13 6l6 6-6 6"/>',
    "arrow-ur": '<path d="M7 17 17 7M8 7h9v9"/>',
    "phone": '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z"/>',
    "wa": '<path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21"/><path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1"/>',
    "pin": '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
    "clock": '<circle cx="12" cy="12" r="9.5"/><path d="M12 7v5l3 2"/>',
    "mail": '<rect x="2.5" y="4.5" width="19" height="15" rx="2"/><path d="m22 7-10 6L2 7"/>',
    "search": '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    "menu": '<path d="M3 8h18M3 16h18"/>',
    "x": '<path d="M18 6 6 18M6 6l12 12"/>',
    "plus": '<path d="M12 5v14M5 12h14"/>',
    "chev": '<path d="m6 9 6 6 6-6"/>',
    "ig": '<rect x="2.5" y="2.5" width="19" height="19" rx="5"/><circle cx="12" cy="12" r="4.2"/><path d="M17.5 6.5h.01"/>',
    "fb": '<path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3Z"/>',
    "check": '<path d="M20 6 9 17l-5-5"/>',
    "cal": '<rect x="3" y="4.5" width="18" height="17" rx="2"/><path d="M16 2.5v4M8 2.5v4M3 10h18"/>',
    "lock": '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    "drag": '<path d="M5 9l-3 3 3 3M19 9l3 3-3 3M2 12h20"/>',
    "left": '<path d="M19 12H5M11 18l-6-6 6-6"/>',
}


def icon(name, cls="", label=None):
    aria = f' role="img" aria-label="{label}"' if label else ' aria-hidden="true"'
    return f'<svg class="i {cls}" viewBox="0 0 24 24"{aria}>{ICONS[name]}</svg>'


# ---------------------------------------------------------------- logo
def load_logo():
    """Logo paths live in _build/logo-paths.txt (first pulled from the original site)."""
    cache = os.path.join(BUILD, "logo-paths.txt")
    if os.path.exists(cache):
        return open(cache, encoding="utf-8").read().strip()
    for src in [os.path.join(os.path.dirname(ROOT), "Clinique K Modifications 2 - ORIGINAL BACKUP", "index.html"), "index-old.html"]:
        if os.path.exists(src):
            m = re.search(r'<svg fill="currentColor"[^>]*viewBox="0 0 784\.63 127\.82">(.*?)</svg>', open(src, encoding="utf-8").read(), re.S)
            if m:
                paths = re.sub(r"\s+", " ", m.group(1)).strip()
                open(cache, "w", encoding="utf-8").write(paths)
                return paths
    raise SystemExit("logo not found")


LOGO_PATHS = load_logo()


def logo(cls):
    return f'<svg fill="currentColor" class="{cls}" viewBox="0 0 784.63 127.82" role="img" aria-label="Clinique K">{LOGO_PATHS}</svg>'


def logo_ref(cls):
    """Same logo from the shared, cached assets/img/logo.svg — used below the fold to keep pages small."""
    return f'<svg fill="currentColor" class="{cls}" viewBox="0 0 784.63 127.82" role="img" aria-label="Clinique K"><use href="assets/img/logo.svg?v={VERSION}#logo"/></svg>'


def write_logo_sprite():
    with open("assets/img/logo.svg", "w", encoding="utf-8", newline="\n") as fh:
        fh.write(f'<svg xmlns="http://www.w3.org/2000/svg"><symbol id="logo" viewBox="0 0 784.63 127.82">{LOGO_PATHS}</symbol></svg>\n')


# ---------------------------------------------------------------- partials
def head_block():
    return f"""<!-- @head:start -->
    <script>document.documentElement.classList.add("js");setTimeout(function(){{if(!window.__ck)document.documentElement.classList.remove("js")}},2500);addEventListener("pagereveal",function(e){{if(e.viewTransition)document.documentElement.classList.add("vt")}});</script>
    <meta name="theme-color" content="#f8f8f4" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600&amp;family=Figtree:wght@400;500;600;700&amp;display=swap" rel="stylesheet" />
    <link rel="stylesheet" href="assets/css/site.css?v={VERSION}" />
    <!-- @head:end -->"""


def header_block(current, book):
    is_home = current == "index.html"
    home = "index.html"
    anchor = "" if is_home else "index.html"

    nav = []
    megas = []
    for c in CATEGORIES:
        active = current in [h for (_, h, _) in c["items"]]
        nav.append(f'<button type="button" class="nav-link mega-trigger{" is-active" if active else ""} flex items-center gap-1.5 py-2" data-mega="{c["key"]}" aria-expanded="false" aria-controls="mega-{c["key"]}">{esc(c["label"])}{icon("chev", "text-[13px] opacity-60")}</button>')
        rows = "".join(
            f'<li><a href="{h}" class="group grid grid-cols-[2rem_1fr] gap-3 border-t border-ink/10 py-3.5 transition-colors hover:text-moss{" text-moss" if h == current else ""}">'
            f'<span class="label-num pt-1">{i + 1:02d}</span>'
            f'<span><span class="flex items-center justify-between gap-3 text-[16px] font-semibold">{esc(n)}{icon("arrow-ur", "text-[15px] opacity-0 transition-opacity group-hover:opacity-100")}</span>'
            f'<span class="mt-0.5 block text-[15px] leading-snug text-muted">{d}</span></span></a></li>'
            for i, (n, h, d) in enumerate(c["items"]))
        megas.append(f"""
      <div id="mega-{c['key']}" class="mega absolute inset-x-0 top-full border-b border-ink/10 bg-ivory" data-mega-panel="{c['key']}">
        <div class="wrap grid grid-cols-12 gap-10 py-9">
          <div class="col-span-4 pr-6">
            <p class="label">{esc(c['label'])} · {len(c['items'])} treatments</p>
            <p class="mt-4 font-display text-[1.75rem] leading-[1.1]">{esc(c['title'])}</p>
            <p class="mt-5 max-w-sm text-[15px] leading-relaxed text-muted">{c['desc']}</p>
          </div>
          <ul class="col-span-5 border-b border-ink/10">{rows}</ul>
          <div class="col-span-3">
            <div class="aspect-[4/5] overflow-hidden rounded-[10px] bg-sage-100"><img data-src="{c['img']}" alt="" decoding="async" class="h-full w-full object-cover {c.get('pos', '')}" /></div>
          </div>
        </div>
      </div>""")

    mob = []
    for c in CATEGORIES:
        active = current in [h for (_, h, _) in c["items"]]
        links = "".join(
            f'<a href="{h}" class="flex items-center justify-between border-t border-ink/10 py-3 text-[16px] {"font-semibold text-moss" if h == current else "text-ink-2"}">{esc(n)}{icon("arrow-ur", "text-[15px] opacity-50")}</a>'
            for (n, h, _) in c["items"])
        mob.append(f"""
          <div class="border-b border-ink/10">
            <button type="button" class="mobile-accordion-toggle flex w-full items-center justify-between py-5 text-left font-display text-[1.6rem] leading-none" aria-expanded="{'true' if active else 'false'}">
              <span>{esc(c['label'])}</span><span class="text-[18px] text-moss transition-transform duration-500{' rotate-45' if active else ''}">{icon('plus')}</span>
            </button>
            <div class="mobile-submenu{'' if active else ' hidden'} pb-4">{links}</div>
          </div>""")

    return f"""<!-- @header:start -->
    <a href="#main" class="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[1001] focus:rounded-full focus:bg-white focus:px-4 focus:py-2">Skip to content</a>
    <header class="site-header sticky top-0 z-50" data-header>
      <div class="wrap relative z-10 flex h-[64px] items-center justify-between gap-6 lg:h-[70px]">
        <a href="{home}" class="flex items-center" aria-label="Clinique K Home">{logo("h-[22px] w-auto text-ink lg:h-[26px]")}</a>
        <nav class="hidden items-center gap-8 text-[15px] font-semibold lg:flex xl:gap-10" aria-label="Main">
          {"".join(nav)}
          <a href="{anchor}#results" class="nav-link py-2">Results</a>
          <a href="{anchor}#contact-us" class="nav-link py-2">Contact</a>
        </nav>
        <div class="flex items-center gap-2">
          <button type="button" class="header-search-toggle flex h-11 w-11 items-center justify-center rounded-full text-[19px] transition-colors hover:bg-ink/5" aria-label="Search treatments">{icon('search')}</button>
          <a href="{book}" class="btn-moss hidden !py-3 sm:inline-flex">Book consultation {icon('arrow', 'arr')}</a>
          <button id="openMobileMenu" type="button" class="flex h-11 w-11 items-center justify-center rounded-full text-[22px] transition-colors hover:bg-ink/5 lg:hidden" aria-label="Open menu" aria-controls="mobileMenu" aria-expanded="false">{icon('menu')}</button>
        </div>
      </div>
      <div class="hidden lg:block">{"".join(megas)}
      </div>
    </header>
    <div class="mega-scrim fixed inset-0 z-40 bg-ink/20" data-mega-scrim></div>

    <div id="mobileMenu" class="fixed inset-0 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
      <div class="drawer absolute inset-0 flex flex-col overflow-y-auto bg-ivory">
        <div class="wrap flex h-[72px] flex-shrink-0 items-center justify-between">
          <a href="{home}" aria-label="Clinique K Home">{logo_ref("h-[22px] w-auto text-ink")}</a>
          <button id="closeMobileMenu" type="button" class="flex h-11 w-11 items-center justify-center rounded-full text-[22px] hover:bg-ink/5" aria-label="Close menu">{icon('x')}</button>
        </div>
        <div class="wrap flex-1 pb-6 pt-4">{"".join(mob)}
          <a href="{anchor}#results" class="block border-b border-ink/10 py-5 font-display text-[1.6rem] leading-none" data-close-menu>Results</a>
          <a href="{anchor}#contact-us" class="block border-b border-ink/10 py-5 font-display text-[1.6rem] leading-none" data-close-menu>Contact</a>
        </div>
        <div class="wrap space-y-3 pb-8">
          <a href="{book}" class="btn-moss w-full" data-close-menu>Book a consultation {icon('arrow', 'arr')}</a>
          <div class="grid grid-cols-2 gap-3">
            <a href="tel:{PHONE}" class="btn-line">{icon('phone', 'text-[16px]')} Call</a>
            <a href="{WHATSAPP}" target="_blank" rel="noopener noreferrer" class="btn-line">{icon('wa', 'text-[17px]')} WhatsApp</a>
          </div>
          <p class="pt-2 text-center text-[13px] text-muted">{HOURS}</p>
        </div>
      </div>
    </div>

    <div id="searchOverlay" class="search-drawer fixed inset-0 z-[1000] hidden" role="dialog" aria-modal="true" aria-label="Search treatments">
      <div class="search-scrim absolute inset-0 bg-ink/30" data-close-search></div>
      <div class="search-panel relative max-h-full overflow-y-auto border-b border-ink/10 bg-ivory">
        <div class="wrap pb-8">
          <div class="flex h-[64px] items-center justify-between lg:h-[70px]">
            <span class="hidden sm:block">{logo_ref("h-[22px] w-auto text-ink lg:h-[26px]")}</span>
            <span class="label sm:hidden">Search</span>
            <button type="button" class="flex items-center gap-3 rounded-full py-2 pl-3 text-[15px] font-semibold text-ink-2 transition-colors hover:text-ink" data-close-search>Close <kbd class="hidden rounded border border-ink/20 px-1.5 py-0.5 text-[11px] font-semibold text-muted sm:inline">Esc</kbd><span class="flex h-10 w-10 items-center justify-center rounded-full border border-ink/15 text-[18px]">{icon('x')}</span></button>
          </div>
          <label class="search-field mt-4 flex items-center gap-4 border-b-2 border-ink pb-3 sm:mt-8">
            <span class="text-[26px] text-moss sm:text-[32px]">{icon('search')}</span>
            <input type="search" class="header-search-input w-full border-0 bg-transparent p-0 font-display text-[1.6rem] tracking-[-0.02em] text-ink placeholder-muted/50 focus:ring-0 sm:text-[2.4rem]" placeholder="Search treatments, concerns or questions" autocomplete="off" aria-label="Search treatments" aria-controls="searchResults" />
            <span class="search-count label hidden whitespace-nowrap sm:block" aria-live="polite"></span>
          </label>
          <div class="search-filters mt-5 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Filter by discipline"></div>
          <div id="searchResults" class="search-results mt-6" role="listbox"></div>
        </div>
      </div>
    </div>
    <!-- @header:end -->"""


def footer_block(book):
    cols = []
    for c in CATEGORIES:
        links = "".join(f'<li><a href="{h}" class="link-u">{esc(n)}</a></li>' for (n, h, _) in c["items"])
        cols.append(f"""
            <div>
              <p class="label !text-white/45">{esc(c['label'])}</p>
              <ul class="mt-4 space-y-2.5 text-[15px] text-white/75">{links}</ul>
            </div>""")
    return f"""<!-- @footer:start -->
    <footer class="bg-ink text-white">
      <div class="wrap pt-12 lg:pt-14">
        <div class="grid gap-10 lg:grid-cols-12 lg:gap-12">
          <div class="lg:col-span-4">
            <a href="index.html" class="inline-block" aria-label="Clinique K Home">{logo_ref("h-6 w-auto text-white")}</a>
            <p class="mt-5 max-w-sm text-[15px] leading-relaxed text-white/60">Doctor-led care for face, hair &amp; smile in Kavuri Hills, Madhapur. Led by Dr. G. Kavyaswetha, MDS.</p>
            <div class="mt-6 flex flex-wrap items-center gap-2.5">
              <a href="{book}" class="btn-light">Book a consultation {icon('arrow', 'arr')}</a>
            </div>
          </div>
          <div class="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-4 lg:col-span-8">{"".join(cols)}
          </div>
        </div>
        <div class="mt-10 grid gap-6 border-t border-white/10 py-7 text-[15px] text-white/65 sm:grid-cols-2 lg:grid-cols-4">
          <div><p class="label !text-white/40">Address</p><p class="mt-2 leading-relaxed">{ADDRESS}</p></div>
          <div><p class="label !text-white/40">Phone</p><p class="mt-2"><a href="tel:{PHONE}" class="link-u">{PHONE_LABEL}</a><br /><a href="tel:{PHONE_2}" class="link-u">{PHONE_2_LABEL}</a></p></div>
          <div><p class="label !text-white/40">Email &amp; hours</p><p class="mt-2"><a href="mailto:{EMAIL}" class="link-u">{EMAIL}</a><br />{HOURS}</p></div>
          <div><p class="label !text-white/40">Follow</p>
            <div class="mt-2 flex gap-2">
              <a href="{INSTAGRAM}" target="_blank" rel="noopener noreferrer" class="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 text-[16px] transition-colors hover:border-white" aria-label="Instagram">{icon('ig')}</a>
              <a href="{FACEBOOK}" target="_blank" rel="noopener noreferrer" class="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 text-[16px] transition-colors hover:border-white" aria-label="Facebook">{icon('fb')}</a>
              <a href="{WHATSAPP}" target="_blank" rel="noopener noreferrer" class="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 text-[16px] transition-colors hover:border-white" aria-label="WhatsApp">{icon('wa')}</a>
            </div>
          </div>
        </div>
      </div>
      <div class="border-t border-white/10">
        <div class="wrap flex flex-col items-center justify-between gap-2 pb-24 pt-5 text-[13px] text-white/45 sm:flex-row lg:pb-5">
          <p>&copy; <span data-year>2026</span> Clinique K. All rights reserved.</p>
          <a href="#top" class="link-u" data-to-top>Back to top</a>
        </div>
      </div>
    </footer>

    <nav class="mobile-cta fixed inset-x-3 bottom-3 z-40 grid grid-cols-3 gap-1 rounded-full border border-ink/10 bg-white/95 p-1.5 shadow-[0_18px_40px_-16px_rgba(36,41,43,.35)] backdrop-blur lg:hidden" aria-label="Quick actions">
      <a href="tel:{PHONE}" class="flex items-center justify-center gap-1.5 rounded-full py-3 text-[15px] font-semibold">{icon('phone', 'text-[15px] text-moss')} Call</a>
      <a href="{WHATSAPP}" target="_blank" rel="noopener noreferrer" class="flex items-center justify-center gap-1.5 rounded-full py-3 text-[15px] font-semibold">{icon('wa', 'text-[16px] text-moss')} WhatsApp</a>
      <a href="{book}" class="flex items-center justify-center gap-1.5 rounded-full bg-moss py-3 text-[15px] font-semibold text-white">{icon('cal', 'text-[15px]')} Book</a>
    </nav>
    <script src="assets/js/site.js?v={VERSION}" defer></script>
    <!-- @footer:end -->"""


# ---------------------------------------------------------------- treatment-page hero
def strip_tags(s):
    return re.sub(r"\s+", " ", htmllib.unescape(re.sub(r"<[^>]+>", " ", s))).strip()


def rebuild_service_hero(html, fname):
    m = re.search(r'<header class="svc-hero[^"]*">.*?</header>', html, re.S)
    if not m:
        return html
    h = m.group(0)
    badge = strip_tags(re.search(r'<div class="inline-flex[^"]*">(.*?)</div>', h, re.S).group(1))
    title = strip_tags(re.search(r"<h1[^>]*>(.*?)</h1>", h, re.S).group(1))
    lead = strip_tags(re.search(r"</h1>\s*<p[^>]*>(.*?)</p>", h, re.S).group(1))
    links = re.findall(r'<a href="([^"]+)"[^>]*>(.*?)</a>', h, re.S)
    img = re.search(r'<img src="([^"]+)" alt="([^"]*)"', h)
    caps = re.findall(r'<p class="text-(?:xs|\[11px\])[^"]*">(.*?)</p>', h, re.S)
    cat = PAGE_CATEGORY[fname]

    # breadcrumb lives just before the hero
    pre = html[:m.start()]
    bc = re.search(r'<div class="bg-slate-50[^"]*">\s*<div class="compact-container[^"]*">(.*?)</div>\s*</div>\s*$', pre, re.S)
    crumbs = []
    if bc:
        for href, txt in re.findall(r'<a href="([^"]+)"[^>]*>(.*?)</a>', bc.group(1), re.S):
            crumbs.append(f'<a href="{href}" class="link-u">{esc(strip_tags(txt))}</a>')
        last = re.findall(r'<span class="text-charcoal[^"]*">(.*?)</span>', bc.group(1), re.S)
        if last:
            crumbs.append(f'<span class="text-ink">{esc(strip_tags(last[0]))}</span>')
        pre = pre[:bc.start()]

    cta = ""
    if links:
        cta += f'<a href="{links[0][0]}" class="btn-moss">{esc(strip_tags(links[0][1]))} {icon("arrow", "arr")}</a>'
    if len(links) > 1:
        cta += f'<a href="{links[1][0]}" class="btn-line">{esc(strip_tags(links[1][1]))}</a>'
    cap = ""
    if caps:
        cap = f'<figcaption class="mt-4 grid grid-cols-[auto_1fr] gap-x-4 text-[15px] leading-snug"><span class="label-num pt-0.5">Fig.</span><span><span class="font-semibold text-ink">{esc(strip_tags(caps[0]))}</span>' + (f' <span class="text-muted">— {esc(strip_tags(caps[1]))}</span>' if len(caps) > 1 else "") + "</span></figcaption>"

    new = f"""<section class="svc-hero2 border-b border-ink/10" data-svc-hero>
      <div class="wrap pt-5 text-[14px] text-muted"><nav aria-label="Breadcrumb" class="flex flex-wrap items-center gap-2">{' <span class="text-ink/25">/</span> '.join(crumbs)}</nav></div>
      <div class="wrap grid items-center gap-10 pb-10 pt-6 lg:grid-cols-12 lg:gap-14 lg:pb-12 lg:pt-8">
        <div class="lg:col-span-7">
          <p class="label-num" data-reveal>{esc(cat['label'])} <span class="mx-2 text-ink/25">—</span> <span class="text-muted">{esc(badge)}</span></p>
          <h1 class="display-lg mt-5 max-w-3xl" data-reveal style="--d:80ms">{esc(title)}</h1>
          <p class="lede mt-5 max-w-2xl" data-reveal style="--d:160ms">{esc(lead)}</p>
          <div class="mt-7 flex flex-wrap gap-3" data-reveal style="--d:240ms">{cta}</div>
        </div>
        <figure class="lg:col-span-5">
          <div class="img-reveal overflow-hidden rounded-[10px] bg-sage-100"><img src="{img.group(1)}" alt="{img.group(2)}" class="aspect-[5/4] w-full object-cover lg:aspect-[4/3]" fetchpriority="high" /></div>
          {cap}
        </figure>
      </div>
    </section>"""
    return pre + new + html[m.end():]




NOTICES = {
    "facial-trauma-reconstruction.html": (
        '<div class="mt-8 flex max-w-2xl items-start gap-3 rounded-[10px] border border-champagne-300 bg-champagne-100/60 p-4 text-[15px] leading-relaxed text-ink-2" role="note" data-reveal style="--d:200ms">'
        '<i class="ph ph-info mt-0.5 flex-shrink-0 text-base text-moss"></i><div><strong class="block font-semibold text-ink">Clinical Care Notice:</strong>'
        '<span>Please note: Clinique K does not provide emergency trauma services. Acute, urgent, or life-threatening injuries require immediate evaluation at a hospital emergency facility. '
        'Consultations at Clinique K are by prior appointment for clinical assessment of previous facial injuries, post-traumatic healing, and secondary reconstruction options.</span></div></div>'
    ),
}

def migrate_service(html, fname=""):
    """Fix-ups for pages already converted: move the old breadcrumb into the hero, apply layout tweaks."""
    m = re.search(r'(?:<!-- Breadcrumb -->\s*)?<div class="bg-slate-50[^"]*">\s*<div class="compact-container[^"]*">(.*?)</div>\s*</div>\s*(?:<!-- Hero Section -->\s*)?(?=<section class="svc-hero2)', html, re.S)
    if m:
        crumbs = [f'<a href="{h}" class="link-u">{esc(strip_tags(t))}</a>' for h, t in re.findall(r'<a href="([^"]+)"[^>]*>(.*?)</a>', m.group(1), re.S)]
        last = re.findall(r'<span class="text-charcoal[^"]*">(.*?)</span>', m.group(1), re.S)
        if last:
            crumbs.append(f'<span class="text-ink">{esc(strip_tags(last[0]))}</span>')
        html = html[:m.start()] + html[m.end():]
        html = html.replace('<nav aria-label="Breadcrumb" class="flex flex-wrap items-center gap-2"></nav>',
                            '<nav aria-label="Breadcrumb" class="flex flex-wrap items-center gap-2">' + ' <span class="text-ink/25">/</span> '.join(crumbs) + '</nav>', 1)
    for a, b in [('wrap grid items-center gap-12 pb-14 pt-10 lg:grid-cols-12 lg:gap-16 lg:pb-20 lg:pt-12', 'wrap grid items-center gap-10 pb-10 pt-6 lg:grid-cols-12 lg:gap-14 lg:pb-12 lg:pt-8'), ('<div class="wrap pt-7 text-[14px] text-muted">', '<div class="wrap pt-5 text-[14px] text-muted">'), ('<h1 class="display-lg mt-7 max-w-3xl"', '<h1 class="display-lg mt-5 max-w-3xl"'), ('<p class="lede mt-7 max-w-2xl" data-reveal', '<p class="lede mt-5 max-w-2xl" data-reveal'), ('<div class="mt-10 flex flex-wrap gap-3" data-reveal', '<div class="mt-7 flex flex-wrap gap-3" data-reveal'), ('<div class="border-ink/10 py-6 pr-4', '<div class="border-ink/10 py-4 pr-4')]:
        html = html.replace(a, b)
    note = NOTICES.get(fname)
    if note and "Clinical Care Notice" not in html:
        html = re.sub(r'(<p class="lede mt-5 max-w-2xl"[^>]*>.*?</p>)', lambda m: m.group(1) + "\n          " + note, html, count=1, flags=re.S)
    html = html.replace("wrap grid items-end gap-12 pb-14 pt-12 lg:grid-cols-12 lg:gap-16 lg:pb-20 lg:pt-16", "wrap grid items-center gap-10 pb-10 pt-6 lg:grid-cols-12 lg:gap-14 lg:pb-12 lg:pt-8").replace("aspect-[5/4] w-full object-cover lg:aspect-[4/5]", "aspect-[5/4] w-full object-cover lg:aspect-[4/3]")
    return html

# ---------------------------------------------------------------- treatment-page compaction (v5)
SERVICE_NAMES = {h: n for c in CATEGORIES for (n, h, _) in c["items"]}


def booking_block(fname, title, intro, placeholder):
    opts = "".join(
        f'<option value="{htmllib.escape(n)}"{" selected" if h == fname else ""}>{esc(n)}</option>'
        for c in CATEGORIES for (n, h, _) in c["items"])
    return f"""<section class="border-t border-ink/10 py-12 lg:py-16" id="consultation" data-booking>
      <div class="wrap grid gap-10 lg:grid-cols-12 lg:gap-16">
        <div class="lg:col-span-5">
          <p class="label-num">Book a visit</p>
          <h2 class="display-lg mt-3">{title}</h2>
          <p class="mt-4 leading-relaxed text-muted">{intro}</p>
          <div class="mt-7 flex items-center gap-4 border-t border-ink/10 pt-5">
            <img src="assets/img/dr-kavyaswetha.webp" alt="" width="56" height="56" loading="lazy" decoding="async" class="h-14 w-14 rounded-full object-cover object-top" />
            <p class="text-[16px] leading-snug text-muted"><span class="font-semibold text-ink">With Dr. G. Kavyaswetha, MDS</span><br />Oral &amp; Maxillofacial Surgeon · 10+ years</p>
          </div>
          <dl class="mt-5 border-b border-ink/10 text-[16px]">
            <div class="grid grid-cols-[6rem_1fr] gap-4 border-t border-ink/10 py-3"><dt class="label pt-0.5">Phone</dt><dd><a href="tel:{PHONE}" class="link-u">{PHONE_LABEL}</a> <span class="text-ink/25">/</span> <a href="{WHATSAPP}" target="_blank" rel="noopener noreferrer" class="link-u">WhatsApp</a></dd></div>
            <div class="grid grid-cols-[6rem_1fr] gap-4 border-t border-ink/10 py-3"><dt class="label pt-0.5">Clinic</dt><dd class="leading-relaxed">{ADDRESS}</dd></div>
            <div class="grid grid-cols-[6rem_1fr] gap-4 border-t border-ink/10 py-3"><dt class="label pt-0.5">Hours</dt><dd>{HOURS}</dd></div>
          </dl>
        </div>
        <div class="lg:col-span-7">
          <div class="rounded-[14px] border border-ink/10 bg-paper p-6 sm:p-8">
            <div id="thankYouPanel" class="thank-you-panel hidden py-10 text-center">
              <span class="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-sage-100 text-[24px] text-moss">{icon('check')}</span>
              <h3 class="mt-5 text-[1.6rem]">Request received</h3>
              <p class="mx-auto mt-3 max-w-sm leading-relaxed text-muted">Thank you for reaching out. Our team will contact you shortly to arrange your consultation.</p>
              <button type="button" id="submitAnotherBtn" class="btn-line mt-7">Submit another request</button>
            </div>
            <form id="appointmentForm" class="space-y-5" novalidate>
              <div id="responseMessage" class="hidden rounded-lg p-4" role="status" aria-live="polite"></div>
              <div>
                <label for="full_name" class="field-label">Full name *</label>
                <input type="text" id="full_name" name="full_name" required autocomplete="name" class="field" placeholder="Your name" />
                <div id="error_full_name" class="mt-1.5 hidden text-[15px] text-red-600"></div>
              </div>
              <div class="grid gap-5 sm:grid-cols-2">
                <div>
                  <label for="phone_number" class="field-label">Phone number *</label>
                  <input type="tel" id="phone_number" name="phone_number" required autocomplete="tel" class="field" placeholder="+91 9XXXXXXXXX" />
                  <div id="error_phone_number" class="mt-1.5 hidden text-[15px] text-red-600"></div>
                </div>
                <div>
                  <label for="email" class="field-label">Email</label>
                  <input type="email" id="email" name="email" autocomplete="email" class="field" placeholder="your@email.com" />
                  <div id="error_email" class="mt-1.5 hidden text-[15px] text-red-600"></div>
                </div>
              </div>
              <div>
                <label for="service" class="field-label">Treatment *</label>
                <select id="service" name="service" required class="field">{opts}</select>
                <div id="error_service" class="mt-1.5 hidden text-[15px] text-red-600"></div>
              </div>
              <div>
                <label for="message" class="field-label">Message (optional)</label>
                <textarea id="message" name="message" rows="3" class="field" placeholder="{placeholder}"></textarea>
                <div id="error_message" class="mt-1.5 hidden text-[15px] text-red-600"></div>
              </div>
              <div class="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center">
                <button type="submit" id="submitBtn" class="btn-moss sm:min-w-[12rem]">Request consultation {icon('arrow', 'arr')}</button>
                <p class="flex items-center gap-2 text-[15px] text-muted">{icon('lock', 'text-[15px]')} Only used to arrange your visit.</p>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>"""


def compact_service(html, fname):
    """Strip sections that repeat across or within treatment pages and unify the booking form."""
    # hero stat strip (third item was always the clinic location)
    html = re.sub(r'\s*<div class="wrap"><dl class="grid grid-cols-3 border-t border-ink/10">.*?</dl></div>', "", html, count=1, flags=re.S)
    # "What to Expect" repeats the care-pathway phases above it; the spotlight moves into the booking card
    html = re.sub(r'\s*<!-- Experience & Process -->\s*<section.*?</section>', "", html, count=1, flags=re.S)
    html = re.sub(r'\s*<!-- Doctor Profile Spotlight -->\s*<section.*?</section>', "", html, count=1, flags=re.S)
    if "data-booking" not in html:
        m = re.search(r'(?:<!-- Consultation & Booking Section -->\s*)?<section[^>]*id="consultation".*?</section>', html, re.S)
        if m:
            sec = m.group(0)
            title = strip_tags(re.search(r"<h2[^>]*>(.*?)</h2>", sec, re.S).group(1))
            intro = strip_tags(re.search(r"</h2>\s*<p[^>]*>(.*?)</p>", sec, re.S).group(1))
            ph = re.search(r'<textarea[^>]*placeholder="([^"]*)"', sec)
            ph = ph.group(1) if ph else "Tell us what you'd like to discuss"
            html = html[:m.start()] + booking_block(fname, esc(title), esc(intro), ph) + html[m.end():]
    # body copy was set at 12px; lift it to the 14/16px steps (eyebrow labels keep their small caps style)
    def lift(m):
        cls = m.group(1)
        if "uppercase" not in cls:
            cls = re.sub(r"(?<![\w:-])text-xs md:text-sm(?![\w-])", "text-sm", cls)
            cls = re.sub(r"(?<![\w:-])text-xs(?![\w-])", "text-sm", cls)
            cls = re.sub(r"(?<![\w:-])text-\[11px\](?![\w-])", "text-xs", cls)
        return f'class="{cls}"'
    a, b = html.find('<main id="main">'), html.find("</main>")
    if a > -1 and b > -1:
        html = html[:a] + re.sub(r'class="([^"]*)"', lift, html[a:b]) + html[b:]
    return html


# ---------------------------------------------------------------- homepage face map (v8)
# six areas of the face; together they cover all 18 treatment pages exactly once
ZONES = [
    ("hair", "Hair & scalp", "Thinning, a receding hairline or more shedding than usual.", (42.5, 20.8),
     ["hair-transplant-fue.html", "hair-regrowth-therapies.html", "scalp-follicle-assessment.html", "hair-post-care-maintenance.html"]),
    ("forehead", "Forehead & eyes", "Lines that show when you frown, smile or raise your brows.", (51, 35.2),
     ["anti-aging-treatments.html"]),
    ("skin", "Skin & cheeks", "Acne scars, uneven tone, dullness and texture.", (37, 56.8),
     ["acne-scar-treatment.html", "pigmentation-tone-correction.html", "face-rejuvenation.html"]),
    ("smile", "Lips & smile", "Lip shape and volume, and the teeth behind your smile.", (63.5, 67.4),
     ["lip-enhancement.html", "smile-designing.html", "dental-implants.html", "restorative-care-alignment.html", "oral-health-foundation.html"]),
    ("jaw", "Jaw & oral surgery", "Bite and jaw function, earlier injuries and oral lesions.", (34.5, 71),
     ["maxillofacial-surgery.html", "facial-trauma-reconstruction.html", "minor-surgical-procedures.html"]),
    ("neck", "Jawline & neck", "Definition along the jaw, chin and neck.", (50, 88),
     ["facial-contouring.html", "facial-neck-procedures.html"]),
]
ITEM = {h: (n, d) for c in CATEGORIES for (n, h, d) in c["items"]}
assert sorted(h for z in ZONES for h in z[4]) == sorted(ITEM), "face map must cover every treatment once"

# v22: the portrait is a 3D plaster bust (assets/js/facemap3d.js, models in assets/models/, see README "3D face map").
# Until the 3D view loads (or where it can't run) a still render of the same scene shows instead.
BUST_BG = """<svg class="bust-bg" viewBox="0 0 400 500" aria-hidden="true">
                <defs><radialGradient id="fm-disc" cx="50%" cy="38%" r="62%"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#eef2ea"/><stop offset="1" stop-color="#e3eadf"/></radialGradient></defs>
                <g class="bg">
                  <circle class="orbit" cx="200" cy="250" r="196"/>
                  <circle class="orbit dash" cx="200" cy="250" r="176"/>
                  <circle cx="200" cy="250" r="168" fill="url(#fm-disc)"/>
                </g>
              </svg>"""
# where each numbered point sits on the still renders (percent of the stage), printed by the poster render
POSTER_SPOTS = {
    "her": {"hair": (40.76, 16.23), "forehead": (58.63, 31.82), "skin": (42.41, 51.1), "smile": (63.74, 58.39), "jaw": (36.15, 60.05), "neck": (52.93, 73.82)},
    "him": {"hair": (40.85, 15.11), "forehead": (59.02, 29.14), "skin": (40.28, 50.96), "smile": (65.19, 60.27), "jaw": (35.54, 60.55), "neck": (53.27, 71.11)},
}
# CC BY 4.0 requires credit and a note that the models were changed
BUST_CREDIT = ('3D sculptures adapted from <a href="https://sketchfab.com/3d-models/female-head-sculpt-ae24c33594a046519014fdc78758a8ec" target="_blank" rel="noopener">Female Head Sculpt</a> by Aconear and '
               '<a href="https://sketchfab.com/3d-models/male-head-5fe1db9b159049f18514860227a39cbe" target="_blank" rel="noopener">Male head</a> by C.J..Goldman, '
               '<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>')


def facemap_block():
    spots, tabs, panels = [], [], []
    for i, (key, title, line, _pos, pages) in enumerate(ZONES):
        sel = "true" if i == 0 else "false"
        hx, hy = POSTER_SPOTS["her"][key]; mx, my = POSTER_SPOTS["him"][key]
        spots.append(f'<button type="button" class="spot" data-zone-spot="{key}" style="--hx:{hx}%;--hy:{hy}%;--mx:{mx}%;--my:{my}%;--i:{i}" tabindex="-1" aria-hidden="true"><span>{i + 1}</span></button>')
        tabs.append(f'<button type="button" class="zone-tab" role="tab" id="zone-tab-{key}" aria-controls="zone-{key}" aria-selected="{sel}" data-zone-tab="{key}"><span class="label-num">{i + 1:02d}</span>{esc(title)}</button>')
        rows = "".join(
            f'<li><a href="{h}" class="group flex items-start justify-between gap-4 border-t border-ink/10 py-3"><span><span class="block text-[17px] font-semibold transition-colors group-hover:text-moss">{esc(ITEM[h][0])}</span><span class="mt-0.5 block text-[15px] text-muted">{ITEM[h][1]}</span></span>{icon("arrow-ur", "mt-1 text-[17px] text-moss transition-transform duration-500 group-hover:-translate-y-0.5 group-hover:translate-x-0.5")}</a></li>'
            for h in pages)
        panels.append(f"""
              <div class="zone-panel{' is-active' if i == 0 else ''}" id="zone-{key}" role="tabpanel" aria-labelledby="zone-tab-{key}" data-zone-panel="{key}">
                <p class="label-num">Area {i + 1:02d} · {len(pages)} treatment{'s' if len(pages) > 1 else ''}</p>
                <h3 class="mt-2 text-[1.6rem] leading-tight">{esc(title)}</h3>
                <p class="mt-2 text-muted">{line}</p>
                <ul class="mt-5 border-b border-ink/10">{rows}</ul>
              </div>""")
    return f"""<!-- @facemap:start -->
          <div class="facemap mt-8 grid items-center gap-8 lg:grid-cols-12 lg:gap-14" data-facemap data-view-panel="concern" data-zone="hair">
            <div class="lg:col-span-5">
              <div class="mb-4 flex justify-center">
                <div class="seg sex-seg" role="group" aria-label="Portrait" data-sex-seg>
                  <span class="pill" aria-hidden="true"></span>
                  <button type="button" data-sex="her" aria-pressed="true">Her</button>
                  <button type="button" data-sex="him" aria-pressed="false">Him</button>
                </div>
              </div>
              <div class="face relative mx-auto w-full max-w-[300px] sm:max-w-[380px]" data-sex="her" data-bust-src="assets/js/facemap3d.js?v={VERSION}" data-bust-models="assets/models/" data-bust-v="{VERSION}">
                {BUST_BG}
                <img class="bust-poster bust-her" src="assets/img/facemap/her.webp?v={VERSION}" alt="" width="760" height="950" loading="lazy" decoding="async" />
                <img class="bust-poster bust-him" src="assets/img/facemap/him.webp?v={VERSION}" alt="" width="760" height="950" loading="lazy" decoding="async" />
                {''.join(spots)}
              </div>
              <p class="mt-3 text-center text-[14px] text-muted">Tap a point, or drag to turn the head</p>
              <p class="bust-credit mt-1 text-center text-[11.5px] leading-snug text-muted/80">{BUST_CREDIT}</p>
            </div>
            <div class="lg:col-span-7">
              <p class="label">Where would you like to start?</p>
              <div class="zone-tabs mt-3 flex flex-wrap gap-2" role="tablist" aria-label="Areas of the face">{''.join(tabs)}</div>
              <div class="mt-6 min-h-[18rem]">{''.join(panels)}
              </div>
            </div>
          </div>
          <!-- @facemap:end -->"""


# ---------------------------------------------------------------- pen-line art bands (v14)
# Each band reserves room for one large one-line drawing (drawn by site.js "scroll line drawing")
# so the art is never squeezed or hidden behind cards. Caption sits on the other side.
ART_CAPTIONS = {
    "face": ("Face", "Balance, never a new face."),
    "hair": ("Hair", "Every strand, considered."),
    "smile": ("Smile", "A smile that still feels like you."),
    "tooth": ("Teeth", "Care from crown to root."),
}
HOME_BANDS = [  # (insert before this marker, art, art side)
    ("<!-- ================================================================ 02 TREATMENTS -->", "face", "left"),
    ("<!-- ================================================================ 04 RESULTS -->", "hair", "right"),
    ("<!-- ================================================================ 06 VISIT -->", "smile", "left"),
    ("<!-- ================================================================ 08 CONTACT -->", "tooth", "right"),
]
ART_BANDS = False  # off until the pen line returns; set True to bring the bands back
SERVICE_ART = {"aesthetics": ("face", "smile"), "hair": ("hair", "face"), "dental": ("smile", "tooth"), "surgery": ("face", "tooth")}


def art_band(art, side):
    label, line = ART_CAPTIONS[art]
    slot = f'<div class="art-slot lg:col-span-6{" lg:order-2" if side == "right" else ""}" data-scribble-art="{art}"></div>'
    cap = (f'<div class="art-cap lg:col-span-5{" lg:col-start-2 lg:order-1 lg:text-right" if side == "right" else " lg:col-start-8"}" data-reveal>'
           f'<p class="label-num">{label}</p><p class="mt-3 font-display text-[1.7rem] leading-tight text-ink-2 sm:text-[2.1rem]">{line}</p></div>')
    return f"""<section class="art-band" aria-hidden="true">
        <div class="wrap grid items-center gap-2 lg:grid-cols-12 lg:gap-8">{slot}{cap}</div>
      </section>
      """


def strip_bands(html):
    return re.sub(r'<section class="art-band".*?</section>\s*', "", html, flags=re.S)


def add_home_bands(html):
    if not ART_BANDS:
        return strip_bands(html)
    if "data-scribble-art" in html:
        return html
    for marker, art, side in HOME_BANDS:
        html = html.replace(marker, art_band(art, side) + marker, 1)
    return html


# ---------------------------------------------------------------- treatment-page additions (v6)
# before/after pairs live in assets/img/ba/case-N-{before,after}.webp (same photos as the homepage)
BA_CASES = {
    "anti-aging-treatments.html": [(1, "1000/492", "Anti-aging — Botox")],
    "acne-scar-treatment.html": [(5, "496/620", "Acne scar treatment"), (6, "494/617", "Acne scar treatment")],
    "pigmentation-tone-correction.html": [(3, "479/598", "Pigmentation correction")],
    "lip-enhancement.html": [(4, "1000/497", "Lip enhancement & fillers")],
    "face-rejuvenation.html": [(2, "496/620", "Texture refinement & glow"), (7, "1000/452", "Under-eye rejuvenation")],
}

# answers only restate what each page already says; have the clinic review before adding specifics
FAQS = {
    "hair-transplant-fue.html": [
        ("Will the transplanted hairline look natural?", "The hairline is drafted with you before any surgical step, following your facial proportions and natural growth direction. Grafts are placed at the angle and direction your own hair grows."),
        ("Is FUE done with a strip incision?", "No. FUE is an outpatient procedure under local anesthesia. Individual follicular units are extracted with fine micro-instruments, with no linear strip incision."),
        ("Why does transplanted hair shed after the procedure?", "Temporary shedding is a normal phase: the transplanted hair shafts shed while the roots stay secure beneath the scalp. New growth then develops gradually across the treated areas."),
        ("Am I a candidate if I'm still losing hair quickly?", "Transplantation works best once active, rapid shedding has settled or been medically stabilized. Your donor density, hair caliber and loss pattern are assessed before surgery is recommended."),
    ],
    "hair-regrowth-therapies.html": [
        ("Who are regrowth therapies best suited for?", "They work best while viable follicles are still present: early diffuse thinning, temporary or nutritional shedding, support around transplanted grafts, and younger patients whose loss pattern is still evolving."),
        ("What is PRP for hair?", "Platelet-rich plasma is prepared from your own blood sample and applied to thinning areas to help nourish weakening follicles and reduce shedding."),
        ("Can regrowth therapy be combined with a hair transplant?", "Yes. These therapies are used to support newly transplanted grafts and to protect the native hair around the surgical zone from further thinning."),
        ("What happens between in-clinic sessions?", "You get a doctor-recommended topical and nutritional regimen, based on your assessment, with clear guidance on your daily routine."),
    ],
    "scalp-follicle-assessment.html": [
        ("Why have an assessment before treatment?", "Hair loss has different causes. The assessment separates pattern thinning from temporary shedding, nutritional factors or medical conditions, so the right therapy is recommended."),
        ("What does the assessment examine?", "Follicle density, hair shaft diameter, the donor area at the back and sides of the scalp, and the condition of the scalp skin itself."),
        ("Do I need this before a hair transplant?", "Yes. If hair loss is still active, surgery without medical stabilization can leave an isolated patch of hair as native follicles keep shedding. The assessment also gives accurate graft estimates."),
        ("Will I always be recommended surgery?", "No. Many causes of hair loss call for non-surgical therapy. The aim is a clear diagnosis and a realistic plan, not a particular procedure."),
    ],
    "hair-post-care-maintenance.html": [
        ("How should I care for new grafts?", "Protect the treated area from friction, rubbing and pressure during initial healing, and wash gently as instructed by your clinical team."),
        ("Is shedding after a transplant normal?", "Yes. Transplanted hair shafts shed as a normal transition while the roots stay secure beneath the scalp. New growth then develops gradually."),
        ("Why do I need care for hair that wasn't transplanted?", "A transplant moves DHT-resistant follicles but does not stop genetic hair loss in the native hair behind the new hairline. Ongoing medical guidance and therapies help preserve it."),
        ("How many follow-up reviews are included?", "Structured reviews are scheduled from the initial healing check through early progress and mid-term growth to a long-term review of your results."),
    ],
    "maxillofacial-surgery.html": [
        ("Who should see a maxillofacial surgeon?", "People with bite misalignment or jaw imbalance affecting chewing or speech, impacted teeth, jaw discomfort, or oral pathological conditions."),
        ("Are all procedures done at the clinic?", "Not always. After your assessment, the doctor decides whether care can be managed in the clinic or needs an external surgical facility."),
        ("What happens at the first consultation?", "A clinical examination of your bite, jaw movement and facial symmetry, a review of imaging and medical history, and a discussion of your options."),
        ("Is there follow-up after surgery?", "Yes. You receive post-operative instructions, scheduled reviews to check healing, and long-term monitoring of bite stability and jaw mobility."),
    ],
    "facial-trauma-reconstruction.html": [
        ("Does Clinique K treat emergency injuries?", "No. Acute, urgent or life-threatening injuries need a hospital emergency department. Clinique K sees patients by appointment for injuries that have already been treated."),
        ("What should I bring to the consultation?", "Any prior emergency care records, surgical notes and diagnostic scans. These are reviewed alongside a clinical examination."),
        ("Why is reconstruction sometimes delayed?", "Injured tissues need time to stabilize first. Reconstructive phases are planned conservatively and timed for dependable healing."),
        ("Can old injuries that affect jaw opening be assessed?", "Yes. Restricted jaw mobility, asymmetry and sensory concerns after a previous injury are all part of the post-trauma evaluation."),
    ],
    "facial-neck-procedures.html": [
        ("What concerns do these procedures address?", "Facial asymmetry, uneven chin or jawline contours, contour irregularities after previous surgery or injury, and soft-tissue definition along the jaw and neck."),
        ("Will the result look overdone?", "The approach avoids overcorrection. Procedures aim for balanced contours that fit your natural facial framework."),
        ("Where is the procedure performed?", "The appropriate care setting is decided after your clinical assessment, and discussed with you along with recovery and preparation."),
        ("What does recovery involve?", "Wound care and activity guidelines, compression instructions where needed, and scheduled follow-ups to monitor healing and contour settling."),
    ],
    "minor-surgical-procedures.html": [
        ("What conditions are treated?", "Localized oral swellings, small mucosal tags, irritation fibromas, and oral spots or mucosal changes that have not resolved on their own."),
        ("Can every lesion be treated in the clinic?", "No. Suitability depends on the lesion's type, size and depth. If a broader surgical facility is needed, you will be told after the examination."),
        ("Will I need an X-ray?", "Only when indicated, to check the relationship between the lesion and the underlying bone."),
        ("What is aftercare like?", "You get oral hygiene and diet instructions, a clear recovery timeline with symptoms to watch for, and a follow-up visit to confirm healing."),
    ],
}


def results_block(fname):
    cases = BA_CASES[fname]
    n, ratio, label = cases[0]
    w, h = ratio.split("/")
    portrait = ' max-width:26rem;' if int(w) < int(h) else ""
    buttons = ""
    if len(cases) > 1:
        buttons = '<ol class="mt-7 border-b border-ink/10" role="tablist" aria-label="Choose a case">' + "".join(
            f'<li><button type="button" class="case-btn flex w-full items-center gap-4 border-t border-ink/10 py-3 text-left text-[16px] font-semibold text-muted" role="tab" aria-selected="{"true" if i == 0 else "false"}" data-case="{c}" data-ratio="{r}" data-label="{esc(l)}"><span class="dot -ml-5 h-1.5 w-1.5 rounded-full bg-moss"></span><span class="label-num w-7">{i + 1:02d}</span>{esc(l)}</button></li>'
            for i, (c, r, l) in enumerate(cases)) + "</ol>"
    return f"""<section class="border-t border-ink/10 py-12 lg:py-16" data-ba-wrap>
      <div class="wrap grid gap-10 lg:grid-cols-12 lg:gap-16">
        <div class="lg:col-span-4">
          <p class="label-num">Results</p>
          <h2 class="display-lg mt-3">Real results, <em class="text-moss">from our clinic.</em></h2>
          <p class="mt-4 leading-relaxed text-muted">Drag the handle to compare before and after. Individual results vary.</p>
          {buttons}
        </div>
        <div class="lg:col-span-8">
          <div class="flex min-h-[16rem] items-center justify-center rounded-[12px] bg-sage-50 p-3 sm:p-6">
            <div class="ba w-full" data-ba style="aspect-ratio:{ratio};--x:50%;{portrait}" role="slider" tabindex="0" aria-label="Before and after comparison" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50">
              <img class="before" src="assets/img/ba/case-{n}-before.webp" alt="Before treatment" loading="lazy" decoding="async" />
              <img class="after" src="assets/img/ba/case-{n}-after.webp" alt="After treatment" loading="lazy" decoding="async" />
              <span class="tag left-3.5">Before</span>
              <span class="tag right-3.5">After</span>
              <span class="handle"><span class="knob"><svg class="i text-[18px]" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 7l-5 5 5 5M15 7l5 5-5 5"/></svg></span></span>
            </div>
          </div>
          <p class="mt-4 text-[15px]"><span class="label-num" data-ba-num>Case {n:02d}</span> <span class="ml-3 font-semibold" data-ba-label>{esc(label)}</span></p>
        </div>
      </div>
    </section>"""


def implant_block(mode="implant", label="In 3D", title="How an implant <em class=\"text-moss\">replaces a tooth.</em>", band="border-b border-ink/10 bg-paper"):
    return f"""<section class="{band} py-12 lg:py-16" data-implant-3d>
      <div class="wrap grid items-center gap-10 lg:grid-cols-12 lg:gap-16">
        <div class="lg:col-span-5">
          <p class="label-num">{label}</p>
          <h2 class="display-lg mt-3">{title}</h2>
          <p class="mt-4 leading-relaxed text-muted">An implant rebuilds a tooth from the root up: a titanium post in the jawbone, an abutment, and a crown on top. Switch between the two models and drag to look around.</p>
          <ol class="mt-7 border-b border-ink/10 text-[16px]">
            <li class="grid grid-cols-[2.5rem_1fr] border-t border-ink/10 py-3"><span class="label-num pt-0.5">01</span><span><span class="font-semibold">Crown</span> <span class="text-muted">— the visible tooth</span></span></li>
            <li class="grid grid-cols-[2.5rem_1fr] border-t border-ink/10 py-3"><span class="label-num pt-0.5">02</span><span><span class="font-semibold">Abutment</span> <span class="text-muted">— connects crown to implant</span></span></li>
            <li class="grid grid-cols-[2.5rem_1fr] border-t border-ink/10 py-3"><span class="label-num pt-0.5">03</span><span><span class="font-semibold">Titanium implant</span> <span class="text-muted">— takes the place of the root</span></span></li>
          </ol>
        </div>
        <div class="lg:col-span-7">
          <div class="tooth-stage mx-auto max-w-[440px]" data-tooth3d data-mode="{mode}">
            <div class="orbit"></div>
            <div class="orbit orbit-2"></div>
            <div class="disc"></div>
            <div class="shadow"></div>
            <canvas aria-label="Interactive 3D tooth. Drag to rotate." role="img"></canvas>
            <svg class="fallback absolute left-1/2 top-1/2 h-1/2 w-1/2 -translate-x-1/2 -translate-y-1/2 text-moss" viewBox="0 0 64 72" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><path d="M18 6C8 6 4 14 5 22c1 8 5 12 6 22 1 10 2 22 8 22 5 0 6-12 8-18 1-3 3-4 5-4s4 1 5 4c2 6 3 18 8 18 6 0 7-12 8-22 1-10 5-14 6-22 1-8-3-16-13-16-6 0-9 3-14 3S24 6 18 6Z"/></svg>
            <p class="hint pointer-events-none absolute left-1/2 top-[3%] flex -translate-x-1/2 items-center gap-2 rounded-full bg-white/80 px-3 py-1.5 text-[12px] font-semibold text-ink-2 backdrop-blur">{icon('drag', 'text-[14px] text-moss')} Drag to rotate</p>
            <span class="ann ann-natural hidden sm:flex" style="left:-2%;top:30%">Enamel crown<span class="ln"></span></span>
            <span class="ann ann-natural r hidden sm:flex" style="right:0;bottom:30%">Natural roots<span class="ln"></span></span>
            <span class="ann ann-implant hidden sm:flex" style="left:-2%;top:30%">Zirconia crown<span class="ln"></span></span>
            <span class="ann ann-implant r hidden sm:flex" style="right:-2%;top:47%">Abutment<span class="ln"></span></span>
            <span class="ann ann-implant r hidden sm:flex" style="right:0;bottom:28%">Titanium implant<span class="ln"></span></span>
            <div class="absolute bottom-[1%] left-1/2 -translate-x-1/2">
              <div class="seg" role="group" aria-label="Tooth model">
                <span class="pill" aria-hidden="true"></span>
                <button type="button" data-tooth-mode="natural" aria-pressed="{'true' if mode == 'natural' else 'false'}">Natural tooth</button>
                <button type="button" data-tooth-mode="implant" aria-pressed="{'true' if mode == 'implant' else 'false'}">Dental implant</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
    <script src="assets/js/tooth3d.js?v={VERSION}" defer></script>"""


def faq_block(pairs):
    items = "".join(
        f"""
          <div class="border-t border-ink/10">
            <button type="button" class="faq-toggle flex w-full items-center justify-between gap-6 py-4 text-left text-[17px] font-semibold text-ink transition-colors hover:text-moss">
              <span>{esc(q)}</span><i class="ph ph-caret-down flex-shrink-0 text-base transition-transform duration-200"></i>
            </button>
            <div class="hidden pb-5 pr-10 leading-relaxed text-muted">{esc(a)}</div>
          </div>"""
        for q, a in pairs)
    return f"""<section class="border-t border-ink/10 py-12 lg:py-16" data-faq>
      <div class="wrap grid gap-8 lg:grid-cols-12 lg:gap-16">
        <div class="lg:col-span-4">
          <p class="label-num">Questions</p>
          <h2 class="display-lg mt-3">Frequently asked</h2>
        </div>
        <div class="border-b border-ink/10 lg:col-span-8">{items}
        </div>
      </div>
    </section>"""


def enhance_service(html, fname):
    """Add page-specific results, the implant explainer and FAQs (each only once)."""
    if fname in BA_CASES and "data-ba-wrap" not in html:
        html = html.replace('<section class="border-t border-ink/10 py-12 lg:py-16" id="consultation" data-booking>',
                            results_block(fname) + '\n    <section class="border-t border-ink/10 py-12 lg:py-16" id="consultation" data-booking>', 1)
    if fname == "dental-implants.html" and "data-implant-3d" not in html:
        m = re.search(r'<section class="svc-hero2.*?</section>', html, re.S)
        html = html[:m.end()] + "\n    " + implant_block() + html[m.end():]
    if fname in FAQS and "faq-toggle" not in html:
        html = html.replace("</main>", "    " + faq_block(FAQS[fname]) + "\n    </main>", 1)
    # older pages: restyle their existing FAQ section to match, keeping the wording
    m = re.search(r'(?:<!-- FAQs Section -->\s*)?<section(?![^>]*data-faq)[^>]*>(?:(?!</section>).)*?faq-toggle.*?</section>', html, re.S)
    if m:
        pairs = [(strip_tags(q), strip_tags(a)) for q, a in re.findall(
            r'<button[^>]*faq-toggle[^>]*>\s*<span>(.*?)</span>.*?</button>\s*<div[^>]*>(.*?)</div>', m.group(0), re.S)]
        if pairs:
            html = html[:m.start()] + faq_block(pairs) + html[m.end():]
    if not ART_BANDS:
        html = strip_bands(html)
    elif "data-scribble-art" not in html:
        first, second = SERVICE_ART[PAGE_CATEGORY[fname]["key"]]
        m = re.search(r'<section class="svc-hero2.*?</section>', html, re.S)
        html = html[:m.end()] + "\n      " + art_band(first, "left").rstrip() + html[m.end():]
        book = '<section class="border-t border-ink/10 py-12 lg:py-16" id="consultation" data-booking>'
        html = html.replace(book, art_band(second, "right") + book, 1)
    return html


# ---------------------------------------------------------------- icon font subset (treatment pages)
def build_icons(pages):
    used = set()
    for f in pages:
        used |= set(re.findall(r"(?<![\w-])ph-[a-z0-9-]+", open(f, encoding="utf-8").read()))
    used -= {"ph-bold", "ph-fill", "ph-light", "ph-thin", "ph-duotone"}
    css = open(os.path.join(BUILD, "ph-regular.css"), encoding="utf-8").read()
    rules, cps = [], []
    for name in sorted(used):
        m = re.search(r"\.ph\.%s:before\s*\{\s*content:\s*\"\\([0-9a-f]+)\"" % re.escape(name), css)
        if not m:
            print("  icon not found:", name)
            continue
        cps.append(int(m.group(1), 16))
        rules.append(f'.{name}:before{{content:"\\{m.group(1)}"}}')
    from fontTools import subset
    os.makedirs("assets/fonts", exist_ok=True)
    opts = subset.Options()
    opts.flavor = "woff2"
    opts.layout_features = []
    font = subset.load_font(os.path.join(BUILD, "Phosphor.woff2"), opts)
    sub = subset.Subsetter(opts)
    sub.populate(unicodes=cps)
    sub.subset(font)
    subset.save_font(font, "assets/fonts/ck-icons.woff2", opts)
    head = ('@font-face{font-family:"ck-icons";src:url("../fonts/ck-icons.woff2") format("woff2");font-display:block}'
            '.ph,.ph-bold{font-family:"ck-icons"!important;speak:never;font-style:normal;font-weight:normal;font-variant:normal;'
            'text-transform:none;line-height:1;display:inline-block;-webkit-font-smoothing:antialiased}')
    open(os.path.join(BUILD, "icons.css"), "w", encoding="utf-8").write(head + "\n" + "\n".join(rules) + "\n")
    print(f"  icons: {len(cps)} glyphs, {os.path.getsize('assets/fonts/ck-icons.woff2')} bytes")


# ---------------------------------------------------------------- helpers
def replace_region(html, name, content):
    pat = re.compile(r"<!-- @%s:start -->.*?<!-- @%s:end -->" % (name, name), re.S)
    if not pat.search(html):
        raise ValueError(f"missing @{name} markers")
    return pat.sub(lambda _: content, html, count=1)


def fix_icons(html):
    for a, b in ICON_FIXES.items():
        html = re.sub(r"(?<![\w-])%s(?![\w-])" % re.escape(a), b, html)
    return html


def main():
    services = [h for c in CATEGORIES for (_, h, _) in c["items"]]
    for fname in ["index.html"] + services:
        html = open(fname, encoding="utf-8").read()
        book = "#contact-us" if fname == "index.html" else "#consultation"
        if fname != "index.html":
            html = rebuild_service_hero(html, fname)
            html = migrate_service(html, fname)
            html = compact_service(html, fname)
            html = enhance_service(html, fname)
            html = re.sub(r'<body[^>]*>', '<body id="top" class="svc bg-ivory text-ink">', html, count=1)
            html = fix_icons(html)
        html = replace_region(html, "head", head_block())
        html = replace_region(html, "header", header_block(fname, book))
        html = replace_region(html, "footer", footer_block(book))
        if fname == "index.html":
            html = replace_region(html, "facemap", facemap_block())
            html = add_home_bands(html)
            html = replace_region(html, "tooth3d", "<!-- @tooth3d:start -->\n      " + implant_block(
                mode="natural", label="(03) &nbsp;In 3D", title='Your smile, <em class="text-moss">crown to root.</em>',
                band="border-t border-ink/10") + "\n      <!-- @tooth3d:end -->")
        html = re.sub(r'assets/js/tooth3d\.js\?v=\d+', f"assets/js/tooth3d.js?v={VERSION}", html)
        with open(fname, "w", encoding="utf-8", newline="\n") as fh:
            fh.write(html)
        print("built", fname)
    build_icons(services)
    write_logo_sprite()


if __name__ == "__main__":
    main()
