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
SPECIAL = [
    ("on utilise **Do.\nDo you play?** (Est-ce que tu joues ?)", "on utilise **Do** (est-ce que).\nPar exemple : **Do you play?** (Est-ce que tu joues ?)"),
    ("on utilise **Does.\nDoes she play?** (Est-ce qu'elle joue ?)", "on utilise **Does** (est-ce que).\nPar exemple : **Does she play?** (Est-ce qu'elle joue ?)"),
    ("**Do** et **does** sont les deux formes du mot qui aide", "**Do** et **does** (sans traduction en français) sont les deux formes du mot qui aide"),
]
def fix(text):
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
        if w in TR:
            out.append(f' ({TR[w]})')
    out.append(text[pos:])
    return ''.join(out)
