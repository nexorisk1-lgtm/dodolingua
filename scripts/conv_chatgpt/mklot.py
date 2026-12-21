import json, sys
from build import TOPIC
name = sys.argv[1]; ns = [int(x) for x in sys.argv[2:]]
rows = []
for n in ns:
    st = json.load(open(f'out/{n}.json'))
    for i, s in enumerate(st, 1):
        rows.append({'topic_id': f'v3_a1_{TOPIC[n]}', 'position': i, 'type': s['type'], 'content_json': s['c']})
json.dump(rows, open(f'/home/claude/dodolingua/public/imports/{name}.json', 'w'), ensure_ascii=False)
print(len(rows), 'lignes')
