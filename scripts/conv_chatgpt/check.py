"""Contrôles de structure (en plus de qc_cours.py) sur out/NN.json"""
import json, sys, re

def check(n):
    st = json.load(open(f'/home/claude/conv/out/{n}.json'))
    pb = []
    types = [s['type'] for s in st]
    if types[0] != 'intro' or types[-1] != 'validation_final':
        pb.append('début/fin')
    for i, s in enumerate(st, 1):
        c = s['c']; t = s['type']
        alltxt = json.dumps(c, ensure_ascii=False)
        if re.search(r'\*\*[^*]*\*\*\*\*|\*\*\s\*\*', alltxt): pb.append(f'{i} gras cassé')
        if alltxt.count('**') % 2: pb.append(f'{i} nombre de ** impair')
        if re.search(r'\b(soi)\b', alltxt): pb.append(f'{i} « soi »')
        if re.search(r'\b[A-Z]{3,}\b', re.sub(r'\[\[[^\]]*\]\]|\*\*[^*]*\*\*', '', alltxt).replace('TV', '')): pb.append(f'{i} MAJUSCULES')
        if t == 'recognition':
            ok = [o for o in c['options'] if o['correct']]
            if len(ok) != 1: pb.append(f'{i} QCM : {len(ok)} bonne(s) réponse(s)')
            for o in c['options']:
                if not o['correct'] and len(o.get('explanation_fr', '')) < 15: pb.append(f'{i} QCM : explication vide ({o["text"]})')
            if len(c['options']) < 2: pb.append(f'{i} QCM < 2 options')
            if not c.get('context_fr'): pb.append(f'{i} QCM sans phrase')
        if t == 'tap_build':
            if not c['expected_tokens']: pb.append(f'{i} puzzle vide')
            if not c.get('audio_target_fr'): pb.append(f'{i} puzzle sans phrase française')
            exp = ' '.join(x['text'].lower() for x in c['expected_tokens'])
            for d in c['distractors']:
                if len(d.get('explanation_fr', '')) < 15: pb.append(f'{i} piège sans explication ({d["text"]})')
                if d['text'].lower() in [x['text'].lower() for x in c['expected_tokens']]: pb.append(f'{i} piège = mot attendu ({d["text"]})')
            if len(c['expected_tokens']) > 7: pb.append(f'{i} puzzle long ({len(c["expected_tokens"])} blocs)')
        if t == 'intro':
            if not c.get('rules') and not c.get('formula'): pb.append(f'{i} intro vide')
            for r in c.get('rules', []):
                if not r['text_fr'].strip(): pb.append(f'{i} règle vide')
        if t in ('repeat',) and not c.get('audio_full'): pb.append(f'{i} répétition vide')
        if t == 'discover_text' and len(c['tokens']) < 2: pb.append(f'{i} décomposition courte')
    return pb

if __name__ == '__main__':
    for a in sys.argv[1:]:
        p = check(int(a))
        print(a, 'OK' if not p else p)
