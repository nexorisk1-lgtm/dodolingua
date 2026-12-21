import json,sys
st=json.load(open(sys.argv[1]))
lo,hi=(int(sys.argv[2]),int(sys.argv[3])) if len(sys.argv)>3 else (1,999)
for i,s in enumerate(st,1):
    if not lo<=i<=hi: continue
    c=s['c']; print(f"--{i} {s['type']} | {c.get('title_fr','')} | intro: {c.get('audio_intro','')}")
    for r in c.get('rules',[]): print('   ',r['icon'],r['text_fr'], ('EX:'+str(list(zip(r['examples_en'],r['examples_fr'])))) if r['examples_en'] else '')
    if 'formula' in c: print('    F:',' + '.join(f"{t['text']}/{t['color']}" for t in c['formula']['tokens']))
    if 'example' in c: print('    E:',c['example']['en'],'|',c['example']['fr'],[t['text']+'/'+t['color'] for t in c['example']['tokens']])
    if s['type']=='discover_text': print('    T:',[(t['text'],t['color'],t.get('meaning_fr')) for t in c['tokens']], c['audio_full'],'|',c['audio_fr'])
    if s['type']=='recognition':
        print('    Q:',c['context_fr'])
        for o in c['options']: print('     ', 'OK' if o['correct'] else 'xx', o['text'], o.get('explanation_fr',''))
    if s['type']=='tap_build':
        print('    P:',c['audio_target_fr'],'=>',c['audio_target'],[t['text']+'/'+t['color'] for t in c['expected_tokens']])
        for d in c['distractors']: print('      trap',d['text'],d['color'],d.get('explanation_fr'))
    if s['type']=='repeat': print('    R:',c['audio_full'],'|',c['audio_fr'],c['media'])
    if s['type']=='validation_final': print('    B:',c['achievements'])
