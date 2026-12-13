/**
 * v10.2 — Contenu « minimum vital » de chaque situation du tuteur.
 *
 * Rédigé à la main (pas généré à la volée) pour garantir :
 *  - le strict essentiel (ce qu'il faut absolument savoir dire dans la situation),
 *  - des phrases très courtes (6 mots max), faciles à répéter à l'oral,
 *  - de l'anglais britannique naturel,
 *  - une traduction française simple, lisible à voix haute.
 *
 * Chaque situation : 4 mots clés + 5 phrases courtes.
 */

export interface DrillItem { en: string; fr: string; kind: 'word' | 'phrase' }

const w = (en: string, fr: string): DrillItem => ({ en, fr, kind: 'word' })
const p = (en: string, fr: string): DrillItem => ({ en, fr, kind: 'phrase' })

export const SCENE_CONTENT: Record<string, DrillItem[]> = {
  // ---------- Se présenter ----------
  bonjour: [
    w('Hello', 'Bonjour'), w('First name', 'Prénom'), w('Please', 'S\'il vous plaît'), w('Thank you', 'Merci'),
    p('Hello, I\'m Sam.', 'Bonjour, je suis Sam.'),
    p('What\'s your name?', 'Comment tu t\'appelles ?'),
    p('Nice to meet you.', 'Enchanté.'),
    p('How are you?', 'Comment ça va ?'),
    p('I\'m fine, thanks. And you?', 'Ça va bien, merci. Et toi ?'),
  ],
  famille: [
    w('Mother', 'Mère'), w('Father', 'Père'), w('Brother', 'Frère'), w('Sister', 'Sœur'),
    p('I have two children.', 'J\'ai deux enfants.'),
    p('This is my brother.', 'C\'est mon frère.'),
    p('My sister lives in Paris.', 'Ma sœur habite à Paris.'),
    p('Do you have children?', 'Tu as des enfants ?'),
    p('I have a big family.', 'J\'ai une grande famille.'),
  ],
  metier: [
    w('Job', 'Travail, métier'), w('Work', 'Travailler'), w('Company', 'Entreprise'), w('Office', 'Bureau'),
    p('What do you do?', 'Qu\'est-ce que tu fais comme travail ?'),
    p('I work in a hospital.', 'Je travaille à l\'hôpital.'),
    p('I work in a shop.', 'Je travaille dans un magasin.'),
    p('I work from home.', 'Je travaille à la maison.'),
    p('I\'m looking for a job.', 'Je cherche un travail.'),
  ],
  loisirs: [
    w('Music', 'Musique'), w('Football', 'Football'), w('Cooking', 'Cuisine'), w('Weekend', 'Week-end'),
    p('I like music.', 'J\'aime la musique.'),
    p('I play football.', 'Je joue au football.'),
    p('What do you like doing?', 'Qu\'est-ce que tu aimes faire ?'),
    p('I love cooking.', 'J\'adore cuisiner.'),
    p('At the weekend, I relax.', 'Le week-end, je me repose.'),
  ],

  connaissance: [
    w('Surname', 'Nom de famille'), w('From', 'De (origine)'), w('Like', 'Aimer'), w('And you?', 'Et toi ?'),
    p('Hi, I\'m Alex.', 'Salut, je suis Alex.'),
    p('I\'m from France.', 'Je viens de France.'),
    p('I like cooking.', 'J\'aime cuisiner.'),
    p('And you?', 'Et toi ?'),
    p('What do you like doing?', 'Qu\'est-ce que tu aimes faire ?'),
  ],

  // ---------- Au restaurant ----------
  reserver: [
    w('Table', 'Table'), w('Tonight', 'Ce soir'), w('People', 'Personnes'), w('Booking', 'Réservation'),
    p('A table for two, please.', 'Une table pour deux, s\'il vous plaît.'),
    p('Tonight at eight.', 'Ce soir à vingt heures.'),
    p('I have a booking.', 'J\'ai une réservation.'),
    p('The name is Martin.', 'C\'est au nom de Martin.'),
    p('Do you have a table?', 'Vous avez une table ?'),
  ],
  commander: [
    w('Menu', 'Carte, menu'), w('Water', 'Eau'), w('Chicken', 'Poulet'), w('Without', 'Sans'),
    p('The menu, please.', 'La carte, s\'il vous plaît.'),
    p('I\'d like the chicken.', 'Je voudrais le poulet.'),
    p('Some water, please.', 'De l\'eau, s\'il vous plaît.'),
    p('Without meat, please.', 'Sans viande, s\'il vous plaît.'),
    p('I\'m allergic to nuts.', 'Je suis allergique aux noix.'),
  ],
  cafe: [
    w('Coffee', 'Café'), w('Tea', 'Thé'), w('Milk', 'Lait'), w('Sugar', 'Sucre'),
    p('A coffee, please.', 'Un café, s\'il vous plaît.'),
    p('With milk, please.', 'Avec du lait, s\'il vous plaît.'),
    p('To take away.', 'À emporter.'),
    p('To eat in.', 'Sur place.'),
    p('How much is it?', 'C\'est combien ?'),
  ],
  addition: [
    w('Bill', 'Addition'), w('Card', 'Carte bancaire'), w('Cash', 'Espèces'), w('Receipt', 'Ticket de caisse'),
    p('The bill, please.', 'L\'addition, s\'il vous plaît.'),
    p('Can I pay by card?', 'Je peux payer par carte ?'),
    p('I\'ll pay in cash.', 'Je paie en espèces.'),
    p('Can I have a receipt?', 'Je peux avoir un ticket ?'),
    p('I think there\'s a mistake.', 'Je crois qu\'il y a une erreur.'),
  ],

  // ---------- En voyage ----------
  aeroport: [
    w('Passport', 'Passeport'), w('Ticket', 'Billet'), w('Gate', 'Porte d\'embarquement'), w('Suitcase', 'Valise'),
    p('Here is my passport.', 'Voici mon passeport.'),
    p('Where is gate ten?', 'Où est la porte dix ?'),
    p('I have one suitcase.', 'J\'ai une valise.'),
    p('Is the flight delayed?', 'Le vol a du retard ?'),
    p('A window seat, please.', 'Une place côté hublot, s\'il vous plaît.'),
  ],
  chemin: [
    w('Left', 'Gauche'), w('Right', 'Droite'), w('Straight on', 'Tout droit'), w('Near', 'Près'),
    p('Excuse me, I\'m lost.', 'Excusez-moi, je ne trouve pas mon chemin.'),
    p('Where is the station?', 'Où est la gare ?'),
    p('Is it far?', 'C\'est loin ?'),
    p('Can you repeat that?', 'Vous pouvez répéter ?'),
    p('Can you show me?', 'Vous pouvez me montrer ?'),
  ],
  transport: [
    w('Ticket', 'Billet'), w('Single', 'Aller simple'), w('Return', 'Aller-retour'), w('Platform', 'Quai'),
    p('A ticket to London, please.', 'Un billet pour Londres, s\'il vous plaît.'),
    p('A return ticket, please.', 'Un aller-retour, s\'il vous plaît.'),
    p('How much is it?', 'C\'est combien ?'),
    p('Which platform?', 'Quel quai ?'),
    p('What time is the train?', 'Le train est à quelle heure ?'),
  ],
  bus: [
    w('Bus', 'Bus'), w('Stop', 'Arrêt'), w('Ticket', 'Billet'), w('Next', 'Prochain'),
    p('Does this bus go to town?', 'Ce bus va en ville ?'),
    p('One ticket, please.', 'Un billet, s\'il vous plaît.'),
    p('How much is it?', 'C\'est combien ?'),
    p('Where do I get off?', 'Où est-ce que je descends ?'),
    p('Is it the next stop?', 'C\'est le prochain arrêt ?'),
  ],
  taxi: [
    w('Taxi', 'Taxi'), w('Address', 'Adresse'), w('Here', 'Ici'), w('Airport', 'Aéroport'),
    p('To the airport, please.', 'À l\'aéroport, s\'il vous plaît.'),
    p('To this address, please.', 'À cette adresse, s\'il vous plaît.'),
    p('How long does it take?', 'Ça prend combien de temps ?'),
    p('Stop here, please.', 'Arrêtez-vous ici, s\'il vous plaît.'),
    p('Can I pay by card?', 'Je peux payer par carte ?'),
  ],
  hotel: [
    w('Room', 'Chambre'), w('Key', 'Clé'), w('Breakfast', 'Petit-déjeuner'), w('Night', 'Nuit'),
    p('I have a reservation.', 'J\'ai une réservation.'),
    p('For two nights.', 'Pour deux nuits.'),
    p('What time is breakfast?', 'Le petit-déjeuner est à quelle heure ?'),
    p('What\'s the wifi password?', 'Quel est le code du wifi ?'),
    p('There\'s a problem in my room.', 'Il y a un problème dans ma chambre.'),
  ],

  hotel_probleme: [
    w('Shower', 'Douche'), w('Heating', 'Chauffage'), w('Broken', 'Cassé'), w('Noise', 'Bruit'),
    p('There\'s a problem in my room.', 'Il y a un problème dans ma chambre.'),
    p('The shower doesn\'t work.', 'La douche ne marche pas.'),
    p('It\'s too cold.', 'Il fait trop froid.'),
    p('Can someone help me?', 'Quelqu\'un peut m\'aider ?'),
    p('Can I change rooms?', 'Je peux changer de chambre ?'),
  ],

  // ---------- Les courses ----------
  supermarche: [
    w('Bread', 'Pain'), w('Eggs', 'Œufs'), w('Price', 'Prix'), w('Bag', 'Sac'),
    p('Where is the bread?', 'Où est le pain ?'),
    p('How much is this?', 'Combien ça coûte ?'),
    p('Do you have eggs?', 'Vous avez des œufs ?'),
    p('Can I have a bag?', 'Je peux avoir un sac ?'),
    p('That\'s all, thank you.', 'C\'est tout, merci.'),
  ],
  vetements: [
    w('Size', 'Taille'), w('Shoes', 'Chaussures'), w('Colour', 'Couleur'), w('Price', 'Prix'),
    p('Can I try it on?', 'Je peux l\'essayer ?'),
    p('Do you have a bigger size?', 'Vous avez une taille au-dessus ?'),
    p('Do you have it in blue?', 'Vous l\'avez en bleu ?'),
    p('How much is this ring?', 'Combien coûte cette bague ?'),
    p('I\'ll take it.', 'Je le prends.'),
  ],
  marche: [
    w('Apples', 'Pommes'), w('Kilo', 'Kilo'), w('Fresh', 'Frais'), w('Change', 'Monnaie'),
    p('A kilo of apples, please.', 'Un kilo de pommes, s\'il vous plaît.'),
    p('How much are the tomatoes?', 'Combien coûtent les tomates ?'),
    p('Are they fresh?', 'C\'est frais ?'),
    p('Just one, please.', 'Juste un, s\'il vous plaît.'),
    p('Keep the change.', 'Gardez la monnaie.'),
  ],

  echange: [
    w('Receipt', 'Ticket de caisse'), w('Exchange', 'Échange'), w('Refund', 'Remboursement'), w('Wrong', 'Pas le bon'),
    p('I bought this yesterday.', 'J\'ai acheté ça hier.'),
    p('It\'s the wrong size.', 'Ce n\'est pas la bonne taille.'),
    p('It\'s broken.', 'C\'est cassé.'),
    p('Can I exchange it?', 'Je peux l\'échanger ?'),
    p('Here is the receipt.', 'Voici le ticket.'),
  ],

  // ---------- La santé ----------
  rdv: [
    w('Doctor', 'Médecin'), w('Appointment', 'Rendez-vous'), w('Today', 'Aujourd\'hui'), w('Tomorrow', 'Demain'),
    p('I need to see a doctor.', 'J\'ai besoin de voir un médecin.'),
    p('Can I make an appointment?', 'Je peux prendre rendez-vous ?'),
    p('Is today possible?', 'C\'est possible aujourd\'hui ?'),
    p('It\'s urgent.', 'C\'est urgent.'),
    p('What time?', 'À quelle heure ?'),
  ],
  mal: [
    w('Head', 'Tête'), w('Stomach', 'Ventre'), w('Fever', 'Fièvre'), w('Pain', 'Douleur'),
    p('I don\'t feel well.', 'Je ne me sens pas bien.'),
    p('It hurts here.', 'J\'ai mal ici.'),
    p('My stomach hurts.', 'J\'ai mal au ventre.'),
    p('I have a fever.', 'J\'ai de la fièvre.'),
    p('Since yesterday.', 'Depuis hier.'),
  ],
  pharmacie: [
    w('Medicine', 'Médicament'), w('A cold', 'Un rhume'), w('Cough', 'Toux'), w('Prescription', 'Ordonnance'),
    p('I have a cold.', 'J\'ai un rhume.'),
    p('Something for a cough, please.', 'Quelque chose pour la toux, s\'il vous plaît.'),
    p('Here is my prescription.', 'Voici mon ordonnance.'),
    p('How many a day?', 'Combien par jour ?'),
    p('Is it OK for children?', 'Les enfants peuvent le prendre ?'),
  ],

  // ---------- Au travail ----------
  point_dossier: [
    w('Done', 'Fini'), w('Next', 'Ensuite'), w('Problem', 'Problème'), w('Report', 'Rapport'),
    p('It\'s going well.', 'Ça avance bien.'),
    p('I finished the report.', 'J\'ai fini le rapport.'),
    p('Next, I\'ll call the client.', 'Ensuite, je vais appeler le client.'),
    p('I have a small problem.', 'J\'ai un petit problème.'),
    p('I need more time.', 'J\'ai besoin de plus de temps.'),
  ],
  collegue: [
    w('Colleague', 'Collègue'), w('Team', 'Équipe'), w('Meeting', 'Réunion'), w('Lunch', 'Déjeuner'),
    p('Hi, I\'m new here.', 'Salut, je viens d\'arriver.'),
    p('Which team are you in?', 'Tu es dans quelle équipe ?'),
    p('Do you want to have lunch?', 'Tu veux déjeuner ?'),
    p('See you tomorrow.', 'À demain.'),
    p('Have a nice weekend.', 'Bon week-end.'),
  ],
  entretien: [
    w('Experience', 'Expérience'), w('Skills', 'Compétences'), w('Strength', 'Point fort'), w('Role', 'Poste'),
    p('Thank you for having me.', 'Merci de me recevoir.'),
    p('I have ten years\' experience.', 'J\'ai dix ans d\'expérience.'),
    p('I\'m good at teamwork.', 'Je sais bien travailler en équipe.'),
    p('I\'m interested in this role.', 'Ce poste m\'intéresse.'),
    p('Can you repeat the question?', 'Vous pouvez répéter la question ?'),
  ],
  reunion: [
    w('Agenda', 'Ordre du jour'), w('Update', 'Un point'), w('Deadline', 'Échéance'), w('Agree', 'Être d\'accord'),
    p('Can I add something?', 'Je peux ajouter quelque chose ?'),
    p('I agree with you.', 'Je suis d\'accord avec toi.'),
    p('Sorry, could you repeat that?', 'Pardon, tu peux répéter ?'),
    p('What\'s the deadline?', 'Quelle est l\'échéance ?'),
    p('Let\'s talk next week.', 'On en parle la semaine prochaine.'),
  ],
  risques: [
    w('Risk', 'Risque'), w('Control', 'Contrôle'), w('Incident', 'Incident'), w('Compliance', 'Conformité'),
    p('What is the main risk?', 'Quel est le risque principal ?'),
    p('The control failed.', 'Le contrôle n\'a pas fonctionné.'),
    p('We need an action plan.', 'Il nous faut un plan d\'action.'),
    p('Who owns this risk?', 'Qui est responsable de ce risque ?'),
    p('We need to report it.', 'Nous devons le signaler.'),
  ],

  // ---------- La vie de tous les jours ----------
  rdv_amis: [
    w('Saturday', 'Samedi'), w('Tonight', 'Ce soir'), w('Free', 'Libre'), w('Meet', 'Se retrouver'),
    p('Are you free on Saturday?', 'Tu es libre samedi ?'),
    p('Let\'s meet at six.', 'On se retrouve à dix-huit heures.'),
    p('Where shall we meet?', 'On se retrouve où ?'),
    p('Sorry, I\'m busy.', 'Désolé, je ne suis pas libre.'),
    p('See you on Saturday!', 'À samedi !'),
  ],
  journee: [
    w('Morning', 'Matin'), w('Evening', 'Soir'), w('Wake up', 'Se réveiller'), w('Sleep', 'Dormir'),
    p('I wake up at seven.', 'Je me réveille à sept heures.'),
    p('I go to work by bus.', 'Je vais au travail en bus.'),
    p('I have lunch at one.', 'Je déjeune à treize heures.'),
    p('In the evening, I cook.', 'Le soir, je cuisine.'),
    p('I go to bed early.', 'Je me couche tôt.'),
  ],
  meteo: [
    w('Sun', 'Soleil'), w('Rain', 'Pluie'), w('Cold', 'Froid'), w('Hot', 'Chaud'),
    p('It\'s sunny today.', 'Il y a du soleil aujourd\'hui.'),
    p('It\'s raining.', 'Il pleut.'),
    p('It\'s very cold.', 'Il fait très froid.'),
    p('What\'s the weather like?', 'Quel temps fait-il ?'),
    p('It\'s hot today.', 'Il fait chaud aujourd\'hui.'),
  ],
  telephone: [
    w('Phone', 'Téléphone'), w('Message', 'Message'), w('Number', 'Numéro'), w('Call', 'Appeler'),
    p('Hello, it\'s Alex.', 'Allô, c\'est Alex.'),
    p('Can I speak to Sam, please?', 'Je peux parler à Sam, s\'il vous plaît ?'),
    p('Can I leave a message?', 'Je peux laisser un message ?'),
    p('Can you call me back?', 'Vous pouvez me rappeler ?'),
    p('Can you speak more slowly?', 'Vous pouvez parler plus lentement ?'),
  ],
}
