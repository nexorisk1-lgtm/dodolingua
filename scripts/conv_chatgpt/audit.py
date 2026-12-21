import json, re, sys
from vocab_check import check
def strip(t): return re.sub(r'\*\*|\+\+', '', t or '')
for n in [int(x) for x in sys.argv[1:]]:
    st = json.load(open(f'out/{n}.json'))
    print(f'===== COURS {n} ({len(st)} étapes)')
    for i, s in enumerate(st, 1):
        c = s['c']; ty = s['type']; t = c.get('title_fr', '')
        if i == 1:
            for r in c.get('rules', []): print('  BIENV', strip(r['text_fr']).replace('\n', ' / ')[:400])
        elif ty == 'intro' and c.get('formula'):
            f = ' + '.join(strip(x['text']) for x in c['formula']['tokens'])
            exs = c.get('examples') or ([c['example']] if c.get('example') else [])
            print(f'  {i} STRUCT {strip(t)} | {f} | ex: ' + ' / '.join(e.get('en', '') for e in exs))
        elif ty == 'intro' and t.startswith('Récap'):
            for r in c['rules']: print(f'  {i} RECAP {r["icon"]} {strip(r["text_fr"])[:160]}')
        elif ty == 'intro' and t.startswith('Erreur'):
            print(f'  {i} ERR ' + strip(c['rules'][0]['text_fr'])[:80])
        elif ty == 'recognition':
            ok = [o['text'] for o in c['options'] if o['correct']]
            print(f'  {i} QCM{"*" if t=="Quiz éclair" else ""} {ok} / ' + ' | '.join(o['text'] for o in c['options'] if not o['correct']))
        elif ty == 'tap_build':
            print(f'  {i} PUZ {c["audio_target"]} ({c["audio_target_fr"]}) pièges: ' + ', '.join(d['text'] for d in c['distractors']))
        elif ty == 'repeat' and 'Dis la phrase' in (c.get('audio_intro') or ''):
            print(f'  {i} DIS {c["audio_full"]} {c.get("media",{}).get("emoji")}')
        elif ty == 'dialog':
            print(f'  {i} DIALOG {c["question_en"]}')
        elif ty == 'intro':
            print(f'  {i} INTRO {strip(t)}')
    print('  VOCAB hors parcours:', ' '.join(check(n)))
