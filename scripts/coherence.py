"""Contrôle automatique : l'anglais affiché, les morceaux du puzzle et la bonne réponse disent la même phrase."""
import json,re,sys
def norm(s): return re.sub(r"[^a-z' ]","",(s or '').lower().replace('’',"'")).split()
def check(arr):
    out=[]
    for a in arr:
        c=a['content_json']; t=a['type']; k=(a['topic_id'],a['position'],t)
        if t=='tap_build' and c.get('expected_tokens'):
            if norm(' '.join(x['text'] for x in c['expected_tokens']))!=norm(c.get('audio_target')): out.append((k,'puzzle',c.get('audio_target'),[x['text'] for x in c['expected_tokens']]))
        if t=='discover_text' and c.get('tokens'):
            if norm(' '.join(x['text'] for x in c['tokens']))!=norm(c.get('audio_full')): out.append((k,'décortiquer',c.get('audio_full'),[x['text'] for x in c['tokens']]))
        if t=='recognition' and c.get('options') and c.get('audio_full'):
            ok=[o['text'] for o in c['options'] if o.get('correct')]
            if ok and norm(ok[0])!=norm(c['audio_full']) and len(norm(c['audio_full']))>1: out.append((k,'qcm',c['audio_full'],ok))
    return out
if __name__=='__main__':
    r=json.load(open(sys.argv[1]))['result']; arr=json.loads(r[r.index('\n[')+1:r.rindex(']\n')+1])
    fx={(x['topic_id'],x['position']):x['content_json'] for x in json.load(open(sys.argv[2]))} if len(sys.argv)>2 else {}
    for a in arr:
        if (a['topic_id'],a['position']) in fx: a['content_json']=fx[(a['topic_id'],a['position'])]
    arr=[a for a in arr if a['topic_id'].startswith('v3_a1_')]
    res=check(arr); print(len(arr),'étapes ;',len(res),'incohérences')
    for x in res: print(x)
