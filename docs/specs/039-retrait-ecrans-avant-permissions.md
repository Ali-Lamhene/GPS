# 039 — Retirer les écrans d'explication des permissions : la fenêtre du système seule

- **Statut** : livré (à voir sur le téléphone)
- **Date** : 2026-11-29
- **Persona** : voyageur (accompagné au premier lancement)

## Besoin

La spec 038 a ajouté, avant chaque fenêtre de permission du système (position, appareil photo), un écran sans texte qui l'explique. À l'usage, ces écrans ne sont pas clairs (avis d'Ali, 2026-11-28) : ils ajoutent une étape qu'on ne comprend pas, avant une fenêtre que l'accompagnant lit de toute façon. On les retire et on garde les fenêtres de permission par défaut d'Android. Cette spec remplace la spec 038.

## Parcours

**Position**

1. Premier lancement : la fenêtre de permission du système s'ouvre tout de suite, comme avant la spec 038. L'accompagnant la lit avec le voyageur (D16).
2. Accordée : l'accueil montre « ici ». Refusée : l'accueil s'affiche avec « ici » barré.
3. Toucher « ici » barré (ou « + » sans position) : son « indisponible » (comme aujourd'hui), puis :
   - position refusée ou approximative : la fenêtre du système se rouvre ;
   - refus définitif (Android ne demande plus) : les réglages de l'app s'ouvrent ;
   - position accordée mais interrupteur de position du téléphone coupé : comportement actuel (`openLocationSwitch`).

**Appareil photo**

1. Quand l'écran photo montre le déclencheur et que la permission n'est pas accordée mais peut être demandée, la fenêtre du système s'ouvre directement (comme avant la spec 038).
2. Accordée : la caméra s'allume. Refusée : le déclencheur reste grisé ; la galerie, la photo de rue et « sans photo » restent disponibles.
3. Toucher le déclencheur grisé : son « indisponible », puis :
   - permission refusée mais Android peut redemander : la fenêtre du système se rouvre ;
   - refus définitif : les réglages de l'app s'ouvrent.

## Signaux

| Information                 | Canaux                                                                       |
| --------------------------- | ---------------------------------------------------------------------------- |
| « Ici » indisponible        | « Ici » barré (forme) + son « indisponible » au toucher (existant)           |
| Appareil photo indisponible | Déclencheur grisé (forme, couleur) + son « indisponible » au toucher         |
| Permission à donner         | Fenêtre du système (texte, lu par l'accompagnant) ; pas d'explication à nous |

## Cas limites

| Situation                                        | Comportement attendu                                                                                    |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| Position déjà accordée au lancement              | Aucune fenêtre ; l'accueil s'affiche avec « ici »                                                       |
| Position refusée au premier lancement            | Accueil avec « ici » barré ; au lancement suivant, la fenêtre se rouvre si Android peut encore demander |
| Position approximative accordée                  | « Ici » barré ; le toucher rouvre la fenêtre pour la position précise                                   |
| Retour des réglages avec la permission accordée  | L'état est relu au retour au premier plan : « ici » réapparaît, la caméra s'allume                      |
| Appareil photo refusé définitivement             | Déclencheur grisé ; son toucher ouvre les réglages de l'app                                             |
| Lieu changé pour son seul pictogramme (spec 037) | L'écran photo reste derrière l'aperçu de la photo actuelle : aucune fenêtre (inchangé)                  |
| Web (pas de caméra)                              | Déclencheur grisé ; galerie et « sans photo » disponibles (inchangé)                                    |

## Données et confidentialité

Rien de nouveau : aucune donnée stockée, rien ne quitte le téléphone, aucune nouvelle dépendance ni permission. Le code des écrans d'explication est supprimé (moins de code à relire).

`docs/engineering/securite.md` §6 est réécrite (choix d'Ali, 2026-11-29) : le parcours d'une permission est la fenêtre du système, lue par l'accompagnant au premier lancement (D16), et un retour sans texte après un refus (« ici » barré pour la position, déclencheur grisé pour l'appareil photo), qui rouvre la fenêtre ou les réglages quand Android ne demande plus.

## Hors périmètre

- Changer la fenêtre du système (impossible).
- Mise à jour à distance de l'app (`expo-updates`) : non prévue.
- iPhone (plus tard, avec iOS).
- Textes natifs de `app.json` et déclarations de la Play Console.

## Critères d'acceptation

- [ ] Premier lancement, données effacées : la fenêtre de position du système s'ouvre directement, sans écran d'explication.
- [ ] « Ici » barré, position refusée : le toucher joue le son et rouvre la fenêtre ; refus définitif : il ouvre les réglages.
- [ ] Écran photo, permission non accordée : la fenêtre du système s'ouvre directement, sans écran d'explication.
- [ ] Déclencheur grisé : le toucher joue le son et rouvre la fenêtre ; refus définitif : il ouvre les réglages.
- [ ] Les composants et la logique des écrans d'explication (`permission-intro*`, `introAtStart`, `introOnRetry`, `introForCamera`) sont retirés, avec leurs tests.
- [ ] `securite.md` §6 réécrite ; spec 038 marquée « remplacée par 039 ».
- [ ] `npm run check` passe ; relecture `ux-sans-texte-reviewer` et `security-reviewer` sans blocage.

## Hypothèses

- Le toucher du déclencheur grisé joue le même son « indisponible » que « ici » barré (`playCue('unavailable')`) ; pas de nouveau son.
- Les réglages de l'app (`openLocationSettings`) servent aux deux permissions, comme dans la spec 038.
- La fenêtre de l'appareil photo ne s'ouvre qu'une fois par ouverture de l'écran photo ; après un refus, seul le toucher du déclencheur la rouvre (pas de fenêtre en boucle).

## Questions / réponses

- Retirer aussi l'écran de l'appareil photo ? Oui (Ali, 2026-11-28).
- Toucher « ici » barré : retour exact au comportement d'avant la spec 038 (recommandé retenu).
- Appareil photo refusé : le déclencheur grisé rouvre la fenêtre, ou les réglages au refus définitif (recommandé retenu, A).
- Règle `securite.md` §6 : réécrite plutôt qu'un écart assumé (recommandé retenu, A).

## Relectures (2026-11-29)

- Sécurité et UX : l'état de la caméra n'était lu qu'à l'ouverture de l'écran photo ; au retour des réglages, le déclencheur restait grisé et rouvrait les réglages en boucle. Corrigé : l'écran photo relit la permission à chaque retour au premier plan (couvre aussi l'autorisation « cette fois seulement » retirée en arrière-plan).
- Gardé tel quel (retour exact au comportement d'avant la spec 038, validé) : la position approximative redemande la position précise au lancement et au toucher de « ici » barré.

## À voir sur le téléphone

- Premier lancement, données effacées : fenêtre de position directe, sans écran avant.
- Appareil photo refusé pour de bon, puis réglages, caméra autorisée, retour : la caméra s'allume.
- Android 12+, position approximative puis deux refus de la position précise : le toucher de « ici » barré ouvre-t-il encore quelque chose ? Sinon, prévoir les réglages pour ce cas.
- Voyageur seul après un refus : arrive-t-il à sortir de la fenêtre ou des réglages et à revenir dans l'app ?
- En plein soleil : le déclencheur grisé se distingue-t-il du déclencheur actif ?
