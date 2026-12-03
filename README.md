# GRAND THEFT AUTO VI — Fan Edition 3D 🌴

Un mini « GTA-like » 3D (WebGL / three.js) dans l'univers de **Vice City / Leonida** :
grande ville ouverte, voitures volables, police avec étoiles de recherche, missions,
vue 1ʳᵉ/3ᵉ personne, cycle jour/nuit rendus ACES + bloom, et sons 100 % procéduraux
(WebAudio).

> Projet fan hommage, **non affilié** à Rockstar Games.

## 🎮 Jouer

Ouvre simplement `index.html` dans un navigateur moderne (aucun build requis).
Ou active GitHub Pages (`Settings > Pages > branche main`) pour y jouer en ligne.

## Contrôles

| Touche | Action |
|---|---|
| `W A S D` / Flèches | Marcher · Conduire |
| Souris + Clic gauche | Viser et tirer |
| `F` / `Entrée` | Monter / descendre d'un véhicule · Entrer dans un bâtiment |
| `V` | Vue 1re / 3e personne |
| `Espace` | Frein à main (drift) |
| `H` | Klaxon |
| `1` / `2` / `3` / `4` / `5` | Pistolet / SMG / Fusil à pompe / Sniper / Mitrailleuse |
| `Espace` (à pied) | Sauter |
| `Maj` (à pied) | Sprinter (x1,9) |
| `Espace` / `Maj` (hélico) | Monter / descendre |
| `R` (à bord d'un avion) | Prendre / rendre les commandes |
| `Échap` / `P` | Pause |

## 🚗 Contenu

- **Grande ville de Leonida** (×2,4) : grille d'avenues, immeubles art-déco pastel
  avec rez-de-chaussée commerciaux, fenêtres éclairées la nuit, antennes et feux
  clignotants sur les tours, lampadaires, parc, plage et océan animé.
- **Rendu** : tone mapping ACES, bloom + antialiasing FXAA (désactivables en pause),
  ciel dégradé jour/nuit avec étoiles et soleil, ombres douces.
- **Textures refaites de A à Z** (512px, anisotropes) : asphalte fissuré avec
  nappes d'huile et bandes d'usure, trottoirs carrelés tachés, herbe touffue,
  sable ridé, eau avec caustiques, façades à 16 étages avec pilastres, corniches,
  rideaux, climatiseurs, enseignes de commerces et auvents rayés.
- **Détails urbains** : plaques d'égout, bornes incendie, poubelles, bancs dans
  les parcs, feux tricolores, voitures garées le long des trottoirs (toutes
  volables).
- **5 types de véhicules** (Cheetah GTS, Regalia, Taxi Vice, Bobcat, VCPD Cruiser)
  avec physique de drift, dégâts, fumée et explosions en chaîne — désormais très
  détaillés et reconnaissables : poignées de porte chromées, calandres avant,
  plaques, antennes (sans toit de pickup), pots d'échappement chromés avec
  embouts sombres, galeries de toit, siderails et roue de secours spécifiques
  à chaque type.
- **Trafic et piétons** avec IA (conduite à droite, intersections, panique),
  piétons animés (jambes/bras), rétroviseurs, jantes et plaques sur les véhicules.
- **Vue 1ʳᵉ / 3ᵉ personne** : touche `V` pour basculer (à pied et au volant).
- **Intérieurs visitables** : 8 lieux (Malibu Club, Café Néon, Hôtel Flamingo…) —
  portes orange sur les façades, **F pour entrer/sortir**, bar, barman, canapé,
  caisse d'argent à récolter — et une planque parfaite pour semer la police.
- **Mort** : le personnage s'effondre à plat au sol (animé) avant l'écran WASTED.
- **Nage** : marche directement dans l'océan pour rejoindre les bateaux — tu
  avances en demi-immersé (plus lentement) jusqu'à ~25 m du rivage, et tu
  nages jusqu'à ton bateau quand tu en descends au large.
- **Étoiles plus accessibles** : les seuils de recherche ont été abaissés et
  les gains de « chaleur » augmentés d'un tiers — un vol de voiture ou deux
  petits délits suffisent maintenant pour déclencher les VCPD.
- **Police VCPD** : 5 étoiles de recherche, poursuites, gyrophare + sirène,
  tirs d'agents, **patrouilles ambiantes** — 2 voitures de police roulent
  normalement dans la ville même à 0 étoile et deviennent hostiles dès que tu
  commets un crime — **policiers à pied armés** dès 2 étoiles (ils te courent
  dessus et tirent, et peuvent aussi te placer une arrestation), BUSTED et WASTED.
- **Arsenal** : Pistolet, SMG, Fusil à pompe, Sniper, Mitrailleuse — touches
  `1`/`2`/`3`/`4`/`5` pour changer d'arme ; caisses d'armes dissimulées dans les
  bâtiments visitables (chaque intérieur contient un type d'arme, réapprovisionnable
  après cooldown).
- **Tirs en 3D** : à pied, en voiture, en hélico ou à bord d'un avion, les balles
  volent en vraie 3D — vise à la souris pour tirer horizontalement mais aussi
  **vers le haut ou vers le bas** (abats les avions, touche les piétons et
  véhicules à leur hauteur, impacts au sol et sur les façades à la bonne
  altitude).
- **Saut** : `Espace` à pied pour sauter.
- **Sprint** : `Maj` à pied pour courir presque deux fois plus vite.
- **Anti-scintillement en altitude** : les couches du sol (trottoirs, routes,
  marquages, passages piétons, plaques d'égout) sont désormais clairement
  séparées en profondeur — plus de clignotement blanc quand tu regardes la
  ville depuis un avion.
- **Aéroport international** sur une île au coin sud-est de la carte (pont d'accès
  depuis la plage, à pied ou en voiture) : piste diagonale avec seuils, numéros
  et feux de bord, terminal, tour de contrôle, hangar.
- **Base aérienne de la VCPD** sur une seconde île au coin nord-est de la carte
  (pont d'accès depuis la plage) : plateforme militarisée, hangar bleu VCPD avec
  enseigne, tour de contrôle et feux de piste rouges/bleus.
- **3 avions de ligne** (livrées rouge/bleu/jaune) : décollage, montée,
  **traversée en diagonale de toute la ville** jusqu'au coin opposé, demi-tour,
  retour et atterrissage sur l'île — en boucle continue, phare clignotant et
  train rentrant. **Monte dessus avec `F`** quand il est au sol : tu restes
  accroché (tu ne tombes **jamais** — les bords te retiennent, tu n'es forcé
  de descendre que si tu sautes) et tu peux marcher sur tout le fuselage et
  les ailes pendant le vol.
- **Pilotage d'avion** : une fois à bord, appuie sur **`R`** pour prendre les
  commandes — `W`/`S` : gaz, `A`/`D` : virage (avec inclinaison), `Espace` :
  monter, `Maj` : descendre, et les **flèches** te font marcher sur la carlingue
  pendant que l'avion continue de voler. Rappuie sur `R` (ou saute) pour rendre
  le contrôle : le pilote automatique reprend et ramène l'avion à l'aéroport
  tout seul. Tu peux aussi rester simplement passager pendant que l'IA vole.
- **Mitrailleuse de bord** : à bord de n'importe quel avion civil, **clic
  gauche** pour tirer avec la mitrailleuse de l'avion (cadence maximale sans
  cooldown, munitions infinies) dans **n'importe quelle direction** — vise à la
  souris, tu n'es pas limité à l'avant de l'avion — **riposte aux avions de la
  VCPD** !
- **Avions de police abattables** : leurs avions ont des points de vie —
  mitrailleuse de bord, sniper ou autre arme (les balles touchent l'avion si
  ton tir est à son altitude) : à terre il part en vrille, fume, **explose au
  sol** puis se réapprovisionne à sa base 18 s plus tard.
- **Hélicoptères abattables** : tous les hélicos (VCPD comme civils) ont des
  points de vie — touche-les à leur altitude (entre le train et le rotor) et à
  terre ils partent en **vrille incendiaire**, **explosent au sol** puis
  réapparaissent à leur parking 18 s plus tard. Si tu pilotais un hélico
  abattu, tu en éjectes automatiquement **parachute déployé**.
- **Balles-traceurs** : les balles (tiennes comme celles de la VCPD) sont
  rendues en **traceurs allongés** orientés selon leur trajectoire 3D, au lieu
  de boules lumineuses flottantes.
- **Parachute** : saute de l'avion (ou de l'hélico) en altitude et un parachute
  se déploie automatiquement — chute lente et pilotable, atterrissage en douceur
  garanti.
- **Commande `/etoile`** : dans le tchat (`T`), `/etoile` ajoute une étoile de
  recherche — **réservée à l'hôte** en multijoueur, avec ciblage :
  `/etoile Pseudo` donne l'étoile au joueur nommé (liste des connectés affichée
  si le pseudo est introuvable). En solo, elle s'applique à toi.
- **Textures d'avions retravaillées** : fuselages peints par texture procédurale
  (rangées de hublots avec reflets, bande décorative, portes encadrées, panneaux
  de rivets, capot anti-reflet du cockpit) + logos ronds sur la dérive.
- **Escadrille de police** : 3 avions VCPD (livrée blanche/bleu marine, balise
  rouge/bleu alternée) stationnés à la base aérienne. Dès **2 étoiles**, ils
  décollent, te prennent en chasse **en l'air** (altitude adaptée à la tienne)
  et **tirent** (mitrailleuse) tant que tu es recherché ; retombe sous 2 étoiles
  et ils rentrent se poser à leur base. Leurs balles volent à ton altitude :
  elles peuvent te toucher en vol comme au sol. La patrouille vole en
  **formation en V** derrière le leader, lâche des **fusées éclairantes** quand
  tu es proche, et t'éclaire au **projecteur de nuit**.
- **Fusées éclairantes** : les avions de police en chasse lâchent des lumigrènes
  à combustion lente qui descendent en vacillant (halo additif orange) — ce sont
  des leurres défensifs, pas des munitions : ils n'explosent pas. **Elles sont
  utiles pour de vrai** : un hélico ou un avion de police verrouillé par ta
  roquette lâche immédiatement ses fusées, et ta roquette peut se faire leurer
  et partir sur la fusée au lieu de la cible !
- **Lance-roquettes (touche 6)** : viser un véhicule, un hélico ou un avion →
  bip de verrouillage qui accélère → roquette à guidage qui poursuit sa cible
  (voitures, hélicos, avions) et explose avec la zone de dégâts classique.
- **Grenades (touche 7)** : lob parabolique, rebonds au sol et contre les
  murs, mèche 2,2 s puis explosion — attention, tu n'es pas immunisé !
- **Météo dynamique** : ciel clair, **pluie** (particules, ciel grisé, routes
  glissantes — la voiture part en glisse et le freinage est allongé), **orage**
  (éclairs qui illuminent la ville + tonnerre) et **brume** (brouillard
  épais). Cycle automatique ou forcé depuis la pause.
- **Barricades VCPD** : dès **4 étoiles**, la police déploie des barrages —
  deux cruisers en travers de la route devant toi + flics à pied derrière.
- **L'hélico de police riposte** : à **4 étoiles et plus**, le Maverick VCPD
  mitraille depuis les airs tant que tu restes à sa portée.
- **Ammu-Vice (marqueur vert)** : entre à pied, appuie sur **E** et achète
  santé, armure, SMG, fusil à pompe, sniper, roquettes, grenades et
  mitrailleuse. Le **Pay'n'Spray repeint aussi ta caisse** d'une nouvelle
  couleur en plus de réparer et d'effacer le wanted.
- **Événements aléatoires** : quand tu es tranquille (0 étoile), la ville vit —
  **braquages** (rattrape le fuyard au blip rouge pour la récompense) et
  **accidents** de la route.
- **Sauvegarde automatique** (solo) : argent, munitions, position, étoiles et
  statistiques sont sauvegardés toutes les 6 s — le jeu reprend où tu l'as
  laissé.
- **Écran de stats** (pause → 📊) : temps de jeu, distance, ennemis
  neutralisés, tirs, précision, record d'étoiles — avec bouton pour effacer
  la sauvegarde.
- **Menu d'options** (pause) : sensibilité souris, inverser Y, qualité
  graphique (haute/moyenne/basse), **densité du trafic** et météo.
- **Entrées de bâtiments** balisées : colonne de lumière orange pulsante + cadre
  doré + blip orange sur la minimap.
- **Trafic pacifié** : les IA ralentissent bien avant le véhicule devant elles et
  ne s'entre-détruisent plus (ni collisions, ni explosions en chaîne) ; les poteaux
  de feux tricolores ont été retirés des carrefours.
- **Bateaux pilotables** : 5 bateaux à moteur sur l'océan (2 le long de la plage,
  2 au large, 1 près de l'aérodrome de police) — **`F` pour monter/descendre**,
  `W`/`S` : accélérer/reculer, `A`/`D` : virages avec inertie, tangage sur les
  vagues, rebonds sur la plage et les îles.
- **Hélicoptères** : un civil posé sur l'aéroport du sud-est et un VCPD à la base
  aérienne du nord-est — **`F` pour monter**, `Espace` : monter, `Maj` : descendre,
  **relâche tout : stationnaire** (l'hélico ne perd plus d'altitude tout seul),
  `W`/`S` : avancer/reculer, `A`/`D` : pivoter (rotor principal + rotor de queue
  animés, inclinaison en vol, ombre au sol). Dès **3 étoiles**, l'hélico de police
  décolle, te poursuit dans les airs et t'éclaire avec son **projecteur la nuit**.
- **Motos et vélos** : la Viper 900 et le BMX Vice roulent dans le trafic et sont
  garés un peu partout (toutes volables, 2 roues, cadres/tanks/guidons détaillés).
  Chaque deux-roues du trafic a son **pilote casqué à bord** — et quand tu voles
  une moto, il est éjecté et devient un **piéton qui s'enfuit à pied**.
- **5 missions** : Livraison Express, Vice Rush (course à checkpoints),
  Chasseur de primes, Contrebande et **Livraison Aérienne** — monte dans un avion
  et traverse **4 anneaux dorés géants** suspendus au-dessus de la ville (l'anneau
  courant est balisé par une colonne de lumière + flèche + distance, récompense
  $1200).
- **Chasseur de primes amélioré** : le fugitif est plus lent, **fuit le long des
  routes** (il ne se coince plus entre les immeubles) et tu peux l'**abattre à
  l'arme à feu** en plus de le percuter en voiture — les deux valident la mission.
- **Arrestations en altitude corrigées** : la police ne peut plus t'arrêter ni
  te tirer dessus alors que tu voles très au-dessus d'elle — les distances
  d'arrestation et de tir comptent maintenant la **hauteur**, et les balles ne
  connectent que si ton altitude est proche de leur trajectoire.
- **Navigation de mission impossible à rater** : chaque marqueur (départ,
  destination, checkpoints, colis) est surmonté d'une **colonne de lumière
  géante pulsante** visible de très loin ; une **flèche de direction + distance
  en mètres** s'affiche en haut de l'écran et tourne vers l'objectif ; blip
  blanc pulsant sur la minimap ; distance affichée en direct dans l'objectif.
  La destination de livraison est choisie à distance raisonnable (< 170 m) et
  la zone d'arrivée a été élargie.
- **Pay'n'Spray** ($300) pour effacer le wanted, hôpital pour respawn.
- **Pickups** : santé, armure, cash, munitions SMG.
- **Tchat + commandes** : `T` ouvre le tchat (solo et multi) — `/time set day`,
  `/time set night` ou `/time set 14` pour régler l'heure.
- **Cycle jour/nuit** complet (phares, fenêtres, éclairage ambiant).
- **Minimap** avec blips (missions, police, hôpital, spray, pickups).
- **Sons procéduraux** : moteur dépendant de la vitesse, klaxon, sirène,
  tirs, crashes, explosions.

## 🌐 Multijoueur (nouveau !)

Mode **pair-à-pair via WebRTC** (PeerJS) — hébergé directement dans les navigateurs,
aucun serveur de jeu à déployer :

1. Menu → **MULTIJOUEUR** → **HÉBERGER** : un code à 5 lettres est généré (ex. `KLMXP`).
2. Envoie le code à tes amis → ils cliquent **REJOINDRE** avec le code.
3. Monde partagé : positions, véhicules volés, police, pickups et **chat** (touche `T`).

Détails techniques (`js/net.js`) :
- Topologie étoile : l'hôte fait tourner la simulation (trafic, piétons, police,
  dégâts) et diffuse 15 snapshots/s ; les clients prédisent localement
  leur propre voiture.
- **Tout le monde se voit** : l'hôte et chaque invité apparaissent avec leur
  nom au-dessus du personnage chez tous les joueurs (plus de fantôme de
  soi-même ni d'hôte invisible côté invités).
- **Heure synchronisée** : le cycle jour/nuit des invités suit celui de l'hôte.
- **Chat relayé par l'hôte**, messages système (arrivées/départs).
- Nomme-tags au-dessus des autres joueurs, blips violets sur la minimap.
- **Missions pour tous** : chaque joueur (hôte ou client) lance et termine
  ses propres missions localement.
- **PvP** : les joueurs peuvent se tirer dessus — les impacts entre joueurs sont
  détectés par l'hôte et synchronisés à tous (dégâts + toast « Touché par un
  joueur ! »).
- **Avions synchronisés** : la position, l'altitude et le cap des avions
  (civiles + escadrille VCPD) voyagent dans les snapshots — les invités voient
  les mêmes avions que l'hôte en **avions fantômes** fluidifiés par
  interpolation. Seul **l'hôte peut piloter** (`R`) ; les invités peuvent monter
  à bord comme passagers. Bateaux et hélicoptères restent locaux à chaque
  machine (non synchronisés).

## 🧱 Stack

- HTML5 + CSS
- [three.js r128](https://threejs.org/) + [PeerJS 1.5](https://peerjs.com/) (vendorisés dans `js/vendor/`)
- JavaScript vanilla, aucun build, signalling P2P gratuit PeerJS Cloud

## Structure

```
index.html          Page + HUD + menus
css/style.css       Style HUD néon Vice City
js/vendor/three.min.js
js/audio.js         Moteur WebAudio procédural
js/input.js         Clavier / souris
js/world3d.js       Génération de la ville + collisions
js/entities3d.js    Voitures, piétons, joueur
js/police.js        Système de recherche + IA police
js/missions.js      Système de missions
js/net.js           Multijoueur P2P (PeerJS) + chat
js/main.js          Boucle de jeu, caméra, HUD, minimap
```
