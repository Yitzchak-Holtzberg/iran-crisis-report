"""Builds the Think tanks page data from the checked research files.
Reads research/2026-12-24/institutions + verification, writes site/content/think-tanks.json and assets/data/library.json."""
import json, os, re, glob, hashlib
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); I = os.path.join(R, 'research/2026-12-24/institutions'); C = os.path.join(R, 'site/content')
# name fragment -> id, short name, group
H = [('Strategic and International Studies (CSIS)', 'csis', 'CSIS', 'us'), ('Critical Threats', 'isw', 'ISW and Critical Threats', 'us'), ('RAND', 'rand', 'RAND', 'us'), ('New American Security', 'cnas', 'CNAS', 'us'), ('Stimson', 'stimson', 'Stimson', 'us'), ('Quincy', 'quincy', 'Quincy', 'us'), ('Defense Priorities', 'defp', 'Defense Priorities', 'us'), ('American Enterprise', 'aei', 'AEI', 'us'), ('Hudson', 'hudson', 'Hudson', 'us'), ('Carnegie', 'carnegie', 'Carnegie', 'us'), ('Brookings', 'brookings', 'Brookings', 'us'), ('Council on Foreign Relations (CFR)', 'cfr', 'CFR', 'us'), ('Atlantic Council', 'atlantic', 'Atlantic Council', 'us'), ('Washington Institute', 'winep', 'Washington Institute', 'us'), ('Middle East Institute', 'mei', 'Middle East Institute', 'us'), ('Defense of Democracies', 'fdd', 'FDD', 'us'),
 ('Crisis Group', 'icg', 'Crisis Group', 'eu'), ('Chatham', 'chatham', 'Chatham House', 'eu'), ('European Council', 'ecfr', 'ECFR', 'eu'), ('Stiftung', 'swp', 'SWP Berlin', 'eu'), ('Strategic Studies (IISS)', 'iiss', 'IISS', 'eu'), ('Royal United', 'rusi', 'RUSI', 'eu'), ('Stockholm', 'sipri', 'SIPRI', 'eu'), ('Bruegel', 'bruegel', 'Bruegel', 'money'),
 ('National Security Studies (INSS)', 'inss', 'INSS', 'me'), ('Alma', 'alma', 'Alma', 'me'), ('Arab Gulf States', 'agsi', 'Arab Gulf States Institute', 'me'), ('Gulf Research', 'grc', 'Gulf Research Center', 'me'), ('Emirates Policy', 'epc', 'Emirates Policy Center', 'me'), ('Al Jazeera Centre', 'ajcs', 'Al Jazeera Centre', 'me'), ('Sana', 'sanaa', 'Sana’a Center', 'me'),
 ('Energy Agency', 'iea', 'IEA', 'money'), ('Energy Information', 'eia', 'EIA', 'money'), ('OPEC', 'opec', 'OPEC', 'money'), ('Kpler', 'kpler', 'Kpler', 'money'), ('Vortexa', 'vortexa', 'Vortexa', 'money'), ('Goldman', 'goldman', 'Goldman Sachs', 'money'), ('Columbia', 'cgep', 'Columbia energy center', 'money'), ('Monetary Fund', 'imf', 'IMF', 'money'), ('World Bank', 'wb', 'World Bank', 'money'), ('UNCTAD', 'unctad', 'UNCTAD', 'money')]
MON = 'January|February|March|April|May|June|July|August|September|October|November|December'
def us(t):
    if not t: return t
    t = re.sub(rf"\b(\d{{1,2}}) (and|to|or) (\d{{1,2}}) ({MON})\b", r"\4 \1 \2 \3", t); t = re.sub(rf"\b(\d{{1,2}})(?:-|–)(\d{{1,2}}) ({MON})\b", r"\3 \1–\2", t); t = re.sub(rf"\b(\d{{1,2}}) ({MON}) (20\d\d)\b", r"\2 \1, \3", t); t = re.sub(rf"\b(\d{{1,2}}) ({MON})\b", r"\2 \1", t); t = re.sub(r"(\w)'(\w)", r"\1’\2", t); return re.sub(r"(\w)'(\s|$|[.,;])", r"\1’\2", t)
def who(n):
    for frag, i, s, g in H:
        if frag in n: return i, s, g
    raise SystemExit('Unknown institution: '+n)
houses, positions, forecasts, clashes, lib = {}, [], [], [], []
seen = {}
def key(i, p):
    """Stable across wording fixes: house, question, link, author, date."""
    k = hashlib.md5('|'.join([i, p['q'], p.get('url') or '', p.get('author') or '', p.get('date') or '']).encode()).hexdigest()[:7]; seen[k] = seen.get(k, 0)+1; return k if seen[k] == 1 else f'{k}{seen[k]}'
for f in sorted(glob.glob(I+'/*.json')):
    d = json.load(open(f)); slug = os.path.basename(f)[:-5]; checked = os.path.exists(f'{R}/research/2026-12-24/verification/{slug}.json')
    for x in d['institutions']:
        i, s, g = who(x['name']); h = houses.setdefault(i, {'id': i, 'name': re.sub(r'\s*\((?:joint|outside|as reported|with the)[^)]*\)|: energy, Gulf.*$', '', x['name']), 'short': s, 'group': g, 'views': [], 'n': 0, 'checked': True}); h['checked'] &= checked
        if x.get('houseView'): h['views'].append(us(x['houseView']))
        for p in x.get('publications', []): h['n'] += 1; lib.append([i, us(p['title']), ', '.join(p.get('authors') or []) if isinstance(p.get('authors'), list) else (p.get('authors') or ''), p.get('date') or '', p.get('url') or '', us(p.get('thesis') or ''), p.get('type') or '', p.get('class') or ''])
        for p in x.get('positions', []): positions.append({'id': key(i, p), 'house': i, 'q': p['q'], 'text': us(p['position']), 'author': p.get('author') or '', 'date': p.get('date') or '', 'url': p.get('url') or ''})
        for p in x.get('forecastAudit', []): forecasts.append({'house': i, 'text': us(p['forecast']), 'author': p.get('author') or '', 'date': p.get('date') or '', 'url': p.get('url') or '', 'after': us(p['whatHappened']), 'verdict': p['verdict']})
    for c in d.get('sharpestDisagreements', []): clashes.append({**{k: us(v) if isinstance(v, str) else v for k, v in c.items()}, 'desk': slug})
lp = C+'/leans.json'; leans = json.load(open(lp)) if os.path.exists(lp) else {}
for p in positions: p['lean'] = leans.get(p['id'])
order = {i: n for n, (_, i, _, _) in enumerate(H)}; lib.sort(key=lambda r: r[3], reverse=True)
json.dump({'houses': sorted(houses.values(), key=lambda h: order[h['id']]), 'positions': positions, 'forecasts': forecasts, 'clashes': clashes}, open(C+'/think-tanks.json', 'w'), ensure_ascii=False, indent=0)
os.makedirs(R+'/assets/data', exist_ok=True); json.dump(lib, open(R+'/assets/data/library.json', 'w'), ensure_ascii=False, separators=(',', ':'))
from collections import Counter
print(len(houses), 'houses', len(lib), 'publications', len(positions), 'positions', len(forecasts), 'forecasts', Counter(p['q'] for p in positions), Counter(p['verdict'] for p in forecasts), len(clashes), 'clashes; no lean:', sum(p['lean'] is None for p in positions), 'library KB', os.path.getsize(R+'/assets/data/library.json')//1024)
