# Audit — TikTok Quiz Engine (décembre 2026)

Objectif : (1) que le projet **tourne** depuis un clone propre, (2) que les vidéos soient **addictives visuellement** et **adaptées à TikTok**.

Ce qui a été vérifié : lecture de tout `src/` et des scripts Python, `npm install` + `tsc`, contrôle des paquets sur PyPI/npm, analyse de `docs/preview.png`.

---

## 1. Bloquants : pourquoi le projet ne tourne pas aujourd'hui

| # | Problème | Où | Effet |
|---|---|---|---|
| B1 | **`requirements.txt` cassé** : le paquet `stable-whisper` n'existe pas sur PyPI (le vrai nom est `stable-ts`, qui s'importe en `stable_whisper`) | `requirements.txt` | `pip install -r requirements.txt` échoue |
| B2 | **`ffmpeg` absent du PATH** sur cette machine. Il sert à la musique, à la tension, au son "correct" et à Whisper. Les erreurs sont **avalées** (`check=False`, `capture_output`) | `generate-*.py` | Les MP3 ne sont pas créés, sans aucun message clair |
| B3 | **Le dossier `public/` n'existe pas** (ni `audio/` ni `media/`). `amplitudes.json` est importé en dur par le code TS mais n'a jamais été commité | `timing.ts:2`, `Subtitles.tsx:3` | `tsc` échoue : *Cannot find module '../../public/audio/amplitudes.json'* |
| B4 | **Les 30 images de `quiz.json` sont absentes** (`public/media/*.png/webp`) | `quiz.json` | Le rendu plante sur chaque `<Img>` en 404 |
| B5 | Les dépendances Python ne sont pas installées (Python 3.13). `stable-ts` installe **PyTorch** (~2 Go) | — | Installation lourde et lente |

✅ Avec un `amplitudes.json` factice, **TypeScript compile sans erreur** : le code React lui-même est sain.

---

## 2. Bugs fonctionnels

| # | Bug | Où |
|---|---|---|
| F1 | **La phase "entertainment" dure 0 frame** (`transitionSeconds: 0`) : la carte teaser "Question suivante", le fondu de couleur du fond et la transition ne s'affichent **jamais**. On passe d'une question à l'autre par une coupe sèche. | `timing.ts`, `QuizScene.tsx`, `Background.tsx` |
| F2 | **L'audio "entertainment" peut chevaucher le reveal** : il démarre juste après la question, pendant le décompte, sans être coupé à la fin du décompte. Exemple Q8 : question longue (~3 s) + "Dernière question…" (~2 s), ce qui dépasse les 5 s et se superpose à "Antonín Panenka". | `QuizVideo.tsx:92` |
| F3 | **La scène Engagement est comptée dans la durée mais jamais rendue** : si `engagementSeconds > 0`, on obtient un trou noir ; en plus, l'outro ne tient pas compte de ce décalage. | `timing.ts`, `QuizVideo.tsx` |
| F4 | **L'outro ignore `quiz.json`** : les textes "Bien joué !" et "quiz foot ⚽" sont en dur, et `loopHint` n'est pas utilisé. | `QuizVideo.tsx` (OutroScene) |
| F5 | **Whisper est forcé en français** (`language="fr"`), alors que le README promet toutes les langues. | `generate-audio.py` |
| F6 | `immediateMode = true` est codé en dur : toute la branche "apparition progressive des réponses" est morte. | `timing.ts` |

## 3. Dette technique

- **Environ 1 000 lignes de code mort**, jamais importées : `CountdownTimer`, `Cannon`, `EngagementEmoji`, `engagement-triggers` (qui `require` un `word-timestamps.json` inexistant), `FloatingReactions`, `Particles`, `EngagementScene`.
- **Le README ne correspond plus au code** : il décrit un "robot SVG", alors que l'hôte est maintenant un personnage humain, ainsi qu'un "timer circulaire + canon" qui ne sont pas utilisés.
- **Whisper est superflu** : `edge-tts` (v7) fournit déjà les timestamps mot par mot (`WordBoundary`). On pourrait supprimer PyTorch, passer de 10-20 min à quelques secondes et éviter le décalage de l'alignement.
- **Rien n'est figé** : ni version Python, ni Remotion (4.0.431 contre 4.0.548 actuel). Les `@remotion/three` et `@remotion/player` installés ne servent à rien.
- **Rendu à 60 fps** : le temps de rendu est doublé pour un gain quasi nul sur TikTok (30 fps suffit).
- Un seul quiz possible à la fois : `quiz.json` est importé en dur, il n'y a ni `--props` ni rendu par lots.
- `layout.ts` utilise un "store" global mutable (`storeAnswerTops`) appelé pendant le render : c'est fragile avec le rendu multi-thread de Remotion.

---

## 4. Audit TikTok : visuel et rétention

Analyse basée sur `docs/preview.png` et sur le timing réel (~6,5 s par question, soit ~52 s pour 8 questions).

### 4.1 Zones de sécurité (problème majeur)
L'interface TikTok recouvre environ **les 130 px du haut** (onglets), **les ~420 px du bas** (pseudo, légende, son) et **une colonne d'environ 130 px à droite** entre y≈900 et y≈1600 (like, commentaire, partage).
- Les points de progression et le badge de catégorie (y=28) sont **cachés sous les onglets**.
- La carte réponse **D (en bas à droite)** passe sous les boutons like/commentaire.
- La bande "questions suivantes" (y≈1230-1600) est sous la légende et les boutons, en **police de 17 px, illisible** sur téléphone.
- Les ~300 px du bas sont vides : de l'espace perdu.

### 4.2 Rétention et "addictivité"
- **Pas de hook dans la première seconde** : la vidéo démarre directement sur la Q1 sans promesse du type "Seuls 3 % ont 8/8". C'est pourtant la seconde qui décide du swipe.
- **Spoiler** : la bande du bas affiche **la question suivante et ses 4 réponses**. On peut lire à l'avance, ce qui casse la curiosité. Mieux vaut un teaser flouté (le code existe déjà, cf. F1).
- **Aucun score à suivre** : il manque un "compte tes points" ou un niveau (Footix → Expert → Légende) affiché à la fin, ce qui génère des commentaires du type "j'ai eu 6/8".
- **Pas de difficulté croissante ni de palier** ("Question 8 : niveau LÉGENDE 🔥").
- **Pas de boucle** : la vidéo s'arrête net après le dernier reveal. Une fin qui enchaîne visuellement sur la première image augmente les revisionnages.
- **Pas de chiffre de décompte** : on n'a que la barre. Un gros "3… 2… 1" pulsé, synchronisé au tic-tac, est beaucoup plus tendu.
- **L'hôte masque une réponse** ("Trezegue…" est coupé sur la preview).
- **Le fond en spirale tourne en permanence** : hypnotique, mais il attire l'œil loin du contenu ; il faudrait l'atténuer pendant la lecture.

### 4.3 Contenu de `quiz.json`
- **Q3** "Qui est ce joueur ?" : l'image de la question **et** celle de la réponse A montrent Mbappé, donc la réponse est donnée d'emblée.
- **Q3** : l'image de la réponse "Marcus Thuram" pointe vers `upamecano.webp`.
- **Q6** (nationalité de Ronaldo avec des drapeaux) est trop facile. "Cinq Coupes du Monde" est à revérifier après le Mondial 2026.
- **Droits** : logos UEFA et Ballon d'Or, photos de joueurs. Le README dit "copyright-safe" alors que ces images ne le sont pas. Sur TikTok, c'est un risque de signalement ou de démonétisation.

### 4.4 Son
- Une BGM procédurale ne bénéficie pas de l'algorithme des **sons tendance**. Piste : exporter une version sans musique et ajouter un son tendance à faible volume dans l'app.
- La voix edge-tts "Henri" est reconnaissable comme TTS : c'est acceptable, mais un débit plus rapide (`rate="+15%"`) colle mieux au rythme TikTok.

---

## 5. Plan recommandé

**Phase 1 — Faire tourner (court)**
1. Corriger `requirements.txt` (`stable-ts`) ou, mieux, remplacer Whisper par les `WordBoundary` d'edge-tts.
2. Installer ffmpeg et faire **échouer bruyamment** les scripts quand il manque.
3. Rendre `amplitudes.json` optionnel (repli si absent) et ajouter une image manquante par défaut.
4. Ajouter un `quiz.example.json` avec des assets libres commités, pour qu'un clone produise une vidéo du premier coup.
5. Passer à 30 fps.

**Phase 2 — Adapter à TikTok**
6. Refaire la mise en page dans les zones de sécurité (contenu entre y≈150 et y≈1450, marge droite d'environ 140 px).
7. Ajouter un hook texte et une voix dans la première seconde, puis un compteur de score et un écran final avec le niveau atteint, suivi d'une boucle vers le début.
8. Remplacer la bande spoiler par un teaser flouté et réactiver une vraie transition entre questions (F1).
9. Ajouter un gros chiffre de décompte et un zoom pulsé dans les 1,5 dernières secondes.

**Phase 3 — Industrialiser**
10. Supprimer le code mort et réécrire le README.
11. Gérer plusieurs quiz (`--props`) et le rendu par lots.

## 6. Remotion est-il la bonne stack ?

**Oui, on garde Remotion.** Aucune alternative ne fait mieux pour ce projet.

| Option | Pour | Contre |
|---|---|---|
| **Remotion** (actuel) | React, très actif, `<Player>` pour l'aperçu dans l'éditeur, rendu local gratuit | Rendu lent (Chrome headless), licence payante au-delà de 3 personnes |
| Motion Canvas / Revideo | Open source (MIT), API d'animation agréable | Activité en baisse, pas de lecteur React équivalent, tout serait à réécrire |
| Creatomate / Shotstack (API JSON) | Templates visuels, rendu cloud rapide | Payant à la vidéo, effets limités au template, dépendance externe |
| Manim, After Effects + scripts | Très beaux rendus | Inadaptés à un pipeline automatisé de quiz |

Pourquoi garder Remotion :
- **Le code existe et marche.** Réécrire coûterait des semaines sans gain de vues.
- **Le `<Player>` est la clé de l'éditeur.** L'aperçu en direct est le même code que le rendu final.
- **La licence est gratuite** pour un usage solo ou une équipe de 3 personnes au plus.
- **Effets TikTok :** tout ce qu'on peut faire en React ou CSS est possible (Lottie, particules, shaders via `@remotion/three`).

Seul vrai point faible : la vitesse de rendu. La solution est `--concurrency` ou `@remotion/lambda` si le volume augmente, pas un changement de stack.

## 7. Diagnostic visuel : ce qui fait marcher un quiz TikTok

> Sources : blogs d'outils et de créateurs (chiffres non vérifiés, à prendre comme des tendances). Les constats ci-dessous reviennent dans toutes les sources.

### Ce qui marche
1. **Accroche en moins d'1 s.** La première question (ou un défi : « 90 % ratent la 3e ») apparaît à la première image, sans intro.
2. **Un changement visuel toutes les 1 à 3 s.** Zoom, secousse, flash, changement de couleur : l'œil ne doit jamais se reposer.
3. **Le spectateur joue.** Il faut 4 choix bien lisibles, un compte à rebours court (3 s) et une révélation qui « claque ».
4. **Une tension qui monte.** Niveau qui grimpe, score, « dernière question = la plus dure ».
5. **Pas de fin.** La dernière image se raccorde à la première (boucle) ou pose une question qui pousse à commenter.

### Écarts avec le moteur actuel
| Élément | Aujourd'hui | Problème |
|---|---|---|
| Intro | Scène d'intro de plusieurs secondes | Perd des spectateurs avant la 1re question |
| Rythme | Plans assez statiques pendant l'affichage | Trop peu de changements visuels |
| Fond | Fond animé doux, identique partout | Ne réagit pas au jeu |
| Personnage (`Host`) | Présent mais passif | Devrait réagir (suspense, joie, choc) |
| Révélation | Mise en évidence de la bonne réponse | Pas assez « événement » |
| Fin | Outro classique | Pas de boucle, pas d'appel au commentaire |

### Direction proposée : un style combiné, piloté par le jeu
Plutôt que de choisir un style, on superpose 3 couches qui réagissent au **moment du quiz** (question → réflexion → révélation) :

- **Couche fond, style « premium » :** décor 3D ou dégradé animé qui change de teinte à chaque question et s'emballe pendant le compte à rebours.
- **Couche personnage :** une mascotte ou un avatar qui réagit, avec 4 expressions au minimum (curieux, stressé, victoire, choc). C'est le visage qui crée l'attache.
- **Couche effets, style « arcade » :** zoom d'entrée, secousse et flash à la révélation, confettis ou particules sur la bonne réponse, barre de progression et niveau de difficulté.

Le principe clé : **chaque effet est déclenché par un événement du quiz.** Ce n'est jamais de la décoration au hasard. On peut alors régler l'intensité dans l'éditeur (calme / normal / explosif).

### Ordre de travail conseillé
1. Supprimer l'intro et ouvrir sur la question 1 : gros gain, peu d'effort.
2. Créer un « moteur d'événements » (question, réflexion, révélation) auquel les 3 couches s'abonnent.
3. Refaire la révélation (secousse, flash, son, confettis), le moment le plus partagé.
4. Ajouter les réactions du personnage, puis le fond réactif.
5. Publier 2 variantes et comparer le taux de visionnage complet dans les statistiques TikTok.
