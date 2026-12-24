import re, subprocess, json
subprocess.run(['python3', 'parcours_build.py'], check=True)
f = '/home/claude/out/Parcours A1 juste a temps.md'; s = open(f).read()
s = re.sub(r'([.?!]) »\.', r'\1 »', s)
u = open('/tmp/u78.md').read()
u = u.replace("""   - À remplacer dans le cours déjà refait : TV, tea.
62.""", """   - Pas de question au présent continu à ce stade. À la place du dialogue : une image et une consigne orale en français, « Dis ce que tu fais maintenant. » → « I am writing now. »
   - À remplacer dans le cours déjà refait : TV, tea, et le dialogue « Are you working now? ».
62.""")
u = u.replace("""   - À remplacer dans le cours déjà refait : TV, tea, day.
63.""", """   - Dialogue : pour l'habitude, « Do you read every evening? » → « Yes, I read every evening. » ; pour l'action en cours, une image et la consigne orale « Dis ce que tu fais maintenant. » → « I am reading now. »
   - À remplacer dans le cours déjà refait : TV, tea, day, et le dialogue « Are you reading now? ».
63.""")
u = u.replace('À remplacer dans le cours déjà refait', 'Fait dans le cours (à valider) : remplacés')
a = s.index('## Unité 07'); b = s.index('## Unité 09')
s = s[:a] + u + '\n' + s[b:]
j = s.index('## Mots des cours validés')
s = s[:j] + open('arbitrages.md').read() + s[j:]
s = s.replace("## Mots des cours validés (G01 à G11) qui arrivent plus tard dans le parcours\n\nCes cours ne changent pas. Les mots sont simplement découverts dans le cours, puis appris dans leur leçon.", "## Détail : mots des cours validés qui arrivent plus tard dans le parcours\n\nSource du tableau A ci-dessus.")
s = s.replace('# Parcours A1 DodoLingua — version « juste à temps » (24/12, proposition)', '# Parcours A1 DodoLingua — version consolidée (24/12)')
open(f, 'w').write(s)
print('ok')
