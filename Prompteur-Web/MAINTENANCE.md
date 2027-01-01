# Prompteur Web — guide de maintenance

Version 5.0.3. À lire avant de modifier le code.

## 1. Les fichiers

| Fichier | Rôle |
|---|---|
| `index.html` | Toute l'application : styles, écrans, tutoriel intégré, code |
| `aide.html` | Tutoriel complet (sa copie est aussi dans `index.html`) |
| `sw.js` | Fonctionnement hors connexion |
| `manifest.webmanifest`, `icon-*.png` | Installation sur l'écran d'accueil |
| `test-pedale.html`, `sauvegardes.html`, `historique.html` | Pages annexes autonomes |
| `LICENCE.txt`, `LICENCE_DejaVu.txt` | Droits |

Aucune dépendance, aucune compilation : on modifie les fichiers et on les publie.

## 2. Dans `index.html`

1. `<style>` : la police intégrée, puis la mise en forme.
2. `<body>` : écran d'accueil, écran de lecture (`#lecture`), fenêtre de dialogue (`#modal`).
3. Premier script : `AIDE_HTML`, la copie du tutoriel.
4. Deuxième script : l'application. Son plan est en tête du script ; les sections sont
   marquées `// ===== Titre =====`.
5. Troisième script : recale l'affichage après un retour sur la page (téléphones).

## 3. Les données

| Objet | Contenu |
|---|---|
| `R` | Réglages de l'écran d'accueil |
| `DOC` | Fichier ouvert (`source`, `reference`, `programme`…) |
| `ETAT` | Lecture en cours (position, vitesse, morceau) |
| `cfg` | Un morceau prêt à afficher ou imprimer (déjà transposé) |

Trajet d'un texte : `ouvrirFichier` / `collerTexte` / éditeur → `chargerTexte` →
`preparerProgramme` → `demarrerLecture` → `afficherMorceau` → `dessinerTexte`.
L'impression suit `exporterPDF` → `creerPDF`.

Le concert (`CONCERT`, `fenetreConcert`) produit un fichier programme ordinaire. Chaque morceau
doit porter son en-tête complet (`morceauxDuFichier`), sinon il hérite du premier.

## 4. Format des fichiers de morceaux

Des lignes `@cle=valeur` en tête, puis le texte :
`titre`, `artiste`, `vitesse`, `taille`, `duree`, `alterner`, `alignement`, `couleur1`,
`couleur2`, `theme`, `police`, `capo`, `tempo`, `temps`, `rythme`, `lien`, `accords`, `accord_NOM`,
`tonalite`, `transposer`.
Dans le texte : `[intro]` et `[intro-arpège]`.

**Ajouter une clé** demande de toucher : `ecrireEntete`, `lignesAConserver`,
`appliquerEntete`, `configMorceau`, `reglagesCourants`, et selon le cas
`ALIAS_ENTETES`, `suivreChampsProgramme`, `entetePDF`, puis le tutoriel.

## 5. Les pièges

- **Ligne d'accords** (`estLigneAccords`) : *tous* les mots doivent être des accords ou des
  symboles. Sinon la ligne est traitée comme des paroles.
- **La barre `/`** : `D/F#` est un accord avec basse ; `B7/E7` est deux accords
  (`partiesAccord`). Toujours passer par `partiesAccord` avant d'exploiter un mot.
- **Transposition** : elle conserve les colonnes (`transposerLigne`).
- **Enregistrement** : si les réglages n'ont pas changé, le texte d'origine est rendu tel
  quel (comparaison avec `DOC.enteteRef`). Ne rien perdre de ce que l'utilisateur a écrit.
- **Accessibilité visuelle** : la taille propre à l'appareil (`R.tailleAcc`) n'est jamais
  écrite dans le fichier ; `ETAT.ratio` corrige la vitesse pour garder la même durée.
- **Chronomètre** : `@temps=` est le temps mesuré (information) ; `@duree=` commande la vitesse.
  Ne pas les confondre (`consignerTemps`, `majTotal`).
- **Pédale** : les touches répétées sont ignorées pour pause / reprise. La pédale
  envoie les mêmes touches qu'un clavier.
- **Plein écran** : ouvrir un lien peut en faire sortir ; voir `ouvrirLienMorceau`.
- **PDF** : écrit à la main, police Courier. Les caractères hors Windows-1252 deviennent `?`.

## 6. Publier une nouvelle version

Changer le numéro, **partout** :

1. `index.html` : `const VERSION` et `<span id="versionTitre">` ;
2. `aide.html` et sa copie dans `index.html` (« version web x.y.z ») ;
3. `sw.js` : en-tête et `CACHE_NAME` ;
4. `test-pedale.html`, `sauvegardes.html`, `historique.html` (ajouter une entrée) ;
5. `LISEZMOI.txt` et ce guide.

Toujours donner un nouveau numéro à une nouvelle livraison, même pour une retouche.

**Si `aide.html` a changé**, régénérer la copie intégrée (dans le dossier de l'application) :

```sh
python3 - <<'FIN'
import json
aide = open('aide.html', encoding='utf-8').read()
page = open('index.html', encoding='utf-8').read()
debut = page.index('var AIDE_HTML = "')
fin = page.index('</script>', debut)
copie = json.dumps(aide, ensure_ascii=False).replace('</', '<\\/')
copie = copie.replace('\u2028', '\\u2028').replace('\u2029', '\\u2029')
open('index.html', 'w', encoding='utf-8').write(page[:debut] + 'var AIDE_HTML = ' + copie + ';' + page[fin:])
FIN
```

Publication : envoyer les fichiers dans `Prompteur-Web-3.0` du dépôt `ppei-site`
**sans supprimer le dossier `Exemple`**.

## 7. Contrôles avant publication

- La page s'ouvre sans erreur dans la console et le bon numéro s'affiche.
- Ouvrir un fichier d'exemple : en-têtes lus, voyant « Enregistré ».
- Lancer : défilement, pause, reprise, recul, taille, vitesse, Échap.
- Changer de tonalité : les accords changent, les colonnes restent.
- PDF normal et gros caractères.
- Intro sonore (touche J).
- Accessibilité visuelle sur un téléphone en paysage.
- Enregistrer, rouvrir : rien n'est perdu.
- Hors connexion, après une première ouverture en ligne.
