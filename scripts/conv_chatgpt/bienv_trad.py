"""Bienvenue : chaque mot anglais en gras a sa traduction à sa première apparition dans le pavé (Raïssa, 24/12)."""
import re
TR = {'to be': 'être', 'am': 'suis', 'is': 'est', 'are': 'sont', 'not': 'ne pas', 'Not': 'pas', 'am not': 'ne suis pas', 'is not': "n'est pas",
      'are not': 'ne sont pas', "I'm not": 'je ne suis pas', "isn't": "n'est pas", "aren't": 'ne sont pas', 'Who': 'qui', 'Who is': 'qui est',
      "Who's": 'qui est', 'a': 'un, une', 'an': 'un, une', 'the': 'le, la, ou les', 'this': 'ceci', 'that': 'cela', 'this is': 'ceci est',
      'that is': 'cela est', 'these': 'ces-ci', 'those': 'ces, là-bas', 'Do': 'est-ce que', 'Does': 'est-ce que', 'have': 'avoir',
      'has': 'il a, elle a', 'Can': 'savoir, pouvoir', 'some': 'des, du', 'there': 'là', 'What': 'quoi', 'What is…?': "qu'est-ce que",
      'What do…?': "qu'est-ce que", 'What does…?': "qu'est-ce que", 'Where do…?': 'où', 'Where does…?': 'où', 'When is…?': 'quand',
      'When do…?': 'quand', 'When does…?': 'quand', 'What time…?': 'à quelle heure', 'Why is…?': 'pourquoi', 'Why are…?': 'pourquoi',
      'Why do…?': 'pourquoi', 'Why does…?': 'pourquoi', 'Because…': 'parce que', 'am going to': 'vais', 'is going to': 'va',
      'are going to': 'vas, allez, allons, ou vont', 'Was': 'étais, était', 'I': 'je', 'Went': 'suis allé', 'drank': 'ai bu',
      'did': 'il marque le passé'}
TR.update({'I': 'je', 'you': 'tu ou vous', 'he': 'il', 'she': 'elle', 'it': 'il ou elle', 'we': 'nous', 'they': 'ils ou elles',
           'Who are': 'qui sont', 'Who am I': 'qui suis-je', 'These are': 'ce sont, près de toi', 'Those are': 'ce sont, là-bas',
           'I am not': 'je ne suis pas', "amn't": "forme qui n'existe pas", 'an oven': 'un four', 'an old car': 'une vieille voiture',
           'an engineer': 'un ingénieur', 'going to': 'aller, pour un projet', 'Does': 'est-ce que', 'me': 'me, moi', 'him': 'le, lui',
           'us': 'nous', 'them': 'les, eux', 'my': 'mon, ma, mes', 'your': 'ton, ta, tes', 'his': 'son, sa, ses, à lui',
           'its': 'son, sa, ses, pour une chose ou un animal', 'our': 'notre, nos', 'their': 'leur, leurs', 'mine': 'le mien, la mienne',
           'yours': 'le tien, la tienne', 'hers': 'le sien, la sienne, à elle', 'ours': 'le nôtre, la nôtre', 'theirs': 'le leur, la leur'})
BYTOPIC = {'v3_a1_02_2': {'her': 'la, lui', 'it': 'le, la', 'you': 'te, vous', 'his': None},
           'v3_a1_02_3': {'her': 'son, sa, ses, à elle'},
           'v3_a1_02_4': {'his': 'le sien, la sienne, à lui', 'her': 'son, sa, ses, à elle'}}
SPECIAL = [
    ("on utilise **Do.\nDo you play?** (Est-ce que tu joues ?)", "on utilise **Do** (est-ce que).\nPar exemple : **Do you play?** (Est-ce que tu joues ?)"),
    ("on utilise **Does.\nDoes she play?** (Est-ce qu'elle joue ?)", "on utilise **Does** (est-ce que).\nPar exemple : **Does she play?** (Est-ce qu'elle joue ?)"),
    ("**Do** et **does** sont les deux formes du mot qui aide", "**Do** et **does** (sans traduction en français) sont les deux formes du mot qui aide"),
]
def fix(text, topic=None):
    tr = dict(TR); tr.update({k: v for k, v in BYTOPIC.get(topic, {}).items() if v}); [tr.pop(k) for k, v in BYTOPIC.get(topic, {}).items() if v is None and k in tr]
    for a, b in SPECIAL:
        text = text.replace(a, b)
    text = re.sub(r'\bpuis verbe\b', 'puis le verbe', text)
    text = re.sub(r', puis information\.', ", et enfin l'information.", text)
    out, pos, seen = [], 0, set()
    for m in re.finditer(r'\*\*([^*]+)\*\*', text):
        w = m.group(1)
        out.append(text[pos:m.end()]); pos = m.end()
        after = text[m.end():m.end() + 60]
        if after.startswith(' (') or w in seen:
            seen.add(w); continue
        seen.add(w)
        if '«' in after[:45] or "n'a pas de mot" in after or 'sans traduction' in after[:25]:
            continue
        if w in tr:
            out.append(f' ({tr[w]})')
    out.append(text[pos:])
    return ''.join(out)
