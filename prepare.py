"""Build the public API module from the same inputs readers can download. Python 3 stdlib."""
import csv, io, json, pathlib, zipfile, collections, hashlib, sys, re
root = pathlib.Path(__file__).resolve().parent
site = root/'site'

def load(name):
    return json.loads((site/name).read_bytes())

stats = load('data/cities.json')
archive = site/'data'/stats['as_of'][:7]/'research-inputs.zip'
rows = []
with zipfile.ZipFile(archive) as z:
    for name in ['osm','overture']:
        for r in csv.DictReader(io.TextIOWrapper(z.open(name+'.csv'), encoding='utf8')):
            if r['state'] in ('missing','broken'):
                assert re.fullmatch(r'osm:(node|way|relation)/[0-9]+|overture:[a-f0-9-]{36}',r['source_id'])
                assert r['channel'] in ('','social','ordering','other') and r['blank'] in ('0','1')
                rows.append([r['city'],r['source_id'],r['state'],int(r['blank']),r['channel']])
rows.sort()
assert len(rows)==len(set(r[1] for r in rows))
assert collections.Counter(r[0] for r in rows)=={c['city']:c['eligible'] for c in stats['cities']}
for c in stats['cities']:
    assert all(sum(r[0]==c['city'] and r[2]==s for r in rows)==c['states'][s] for s in ('missing','broken'))
dump = lambda obj: json.dumps(obj, ensure_ascii=False, separators=(',',':'))
snapshot = dict(version=hashlib.sha256(dump([stats,rows]).encode()).hexdigest()[:16],rows=rows)
if '--worker' not in sys.argv:
    (site/'data/candidates.json').write_text(dump(snapshot)+'\n',encoding='utf8')
else:
    assert snapshot==json.loads((site/'data/candidates.json').read_bytes())
    code = (root/'service.mjs').read_text(encoding='utf8')
    def inline(match):
        key,path=match.groups()
        obj=json.loads((root/path).read_bytes())
        return 'const '+key+'='+dump(obj)+';'
    code = re.sub(r'^import (\w+) from "(.+?\.json)" with \{type:"json"\};',inline,code,flags=re.M)
    assert not re.search('^import ',code,re.M)
    sys.stdout.buffer.write(code.encode('utf8'))
