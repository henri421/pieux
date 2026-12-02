/**
 * Textes des infobulles d'aide des champs (aedificium-ui, `brancherAides`). PUR.
 *
 * Cle : le `data-champ` d'un champ de la page (sans le G ou Q final des lignes G / Q), ou
 * `liste/sous` pour les listes generees (`couche/tauDd`, `tr/yf`). Texte [francais, anglais],
 * lu au rendu dans la langue courante. Une clause n'est citee que si elle est sure.
 */

import { langueCourante } from 'aedificium-ui';

const AIDES: Record<string, [string, string]> = {
  // --- Pieu ---
  execution: [
    'Mode de mise en œuvre du pieu. Il fixe la classe du pieu (refoulement, refoulement partiel, extraction) et, par elle, les coefficients partiels de résistance de chaque génération. Non classé : coefficients les plus prudents.',
    'Installation method of the pile. It sets the pile class (displacement, partial displacement, replacement) and, through it, the partial resistance factors of each generation. Not classified: the most cautious factors.'],
  D: ['Diamètre du fût. Il donne le périmètre pour le frottement et la section de pointe.', 'Shaft diameter. It gives the perimeter for shaft friction and the base area.'],
  EI: ['Rigidité en flexion du pieu, pour l’effort transversal (ressorts p-y). Béton armé : de l’ordre de E·π·D⁴/64 avec un E réduit par la fissuration.', 'Bending stiffness of the pile, for the transverse load (p-y springs). Reinforced concrete: about E·π·D⁴/64 with E reduced for cracking.'],
  tete: ['Condition en tête pour l’effort transversal : libre, ou encastrée dans une semelle rigide (rotation nulle), qui réduit le déplacement mais crée un moment en tête.', 'Head condition for the transverse load: free, or fixed in a rigid cap (no rotation), which reduces the displacement but creates a head moment.'],
  MRd: ['Moment résistant de calcul du fût, issu d’un calcul de section (outil Colonne). Saisi : le moment maximal lui est comparé. Vide : pas de vérification de plastification.', 'Design bending resistance of the shaft, from a section calculation (Column tool). Entered: the maximum moment is compared with it. Empty: no yielding check.'],
  // --- Groupe ---
  nx: ['Nombre de files de pieux selon x. 1 × 1 : pieu isolé.', 'Number of pile rows along x. 1 × 1: single pile.'],
  ny: ['Nombre de files de pieux selon y.', 'Number of pile rows along y.'],
  s: ['Entraxe entre pieux voisins, souvent au moins 2,5 à 3 fois le diamètre. Il sert au rendement et à la rupture en bloc.', 'Spacing between neighbouring piles, often at least 2.5 to 3 D. It is used for the group efficiency and the block failure.'],
  eta: ['Rendement du groupe : résistance du groupe divisée par la somme des résistances des pieux isolés. 1 = pas d’effet de groupe. Le bouton propose Converse-Labarre, formule empirique hors Eurocode.', 'Group efficiency: group resistance divided by the sum of the single pile resistances. 1 = no group effect. The button proposes Converse-Labarre, an empirical formula outside the Eurocodes.'],
  ratioQbBloc: ['Rapport entre la résistance de pointe unitaire du bloc (pieux et sol qu’ils enserrent) et celle d’un pieu. 1 en l’absence de donnée plus précise ; moins de 1 si la pointe du bloc mobilise un sol moins résistant.', 'Ratio of the unit base resistance of the block (piles and enclosed soil) to that of one pile. 1 without more precise data; less than 1 if the block base mobilises weaker soil.'],
  redistribution: ['Semelle assez rigide et résistante pour reporter la charge des pieux faibles sur les pieux forts : les facteurs de corrélation ξ sont réduits, sans descendre sous 1 (en 1<sup>re</sup> génération : EN 1997-1:2004, 7.6.2.2).', 'Cap stiff and strong enough to transfer load from weaker to stronger piles: the correlation factors ξ are reduced, but not below 1 (1st generation: EN 1997-1:2004, 7.6.2.2).'],
  // --- Efforts ---
  VG: ['Effort vertical permanent sur la semelle, poids de la semelle compris s’il n’est pas compté ailleurs.', 'Permanent vertical force on the cap, including the cap weight if not counted elsewhere.'],
  VQ: ['Effort vertical variable sur la semelle.', 'Variable vertical force on the cap.'],
  MG: ['Moment permanent autour de l’axe y : il charge les files selon x de façon inégale.', 'Permanent moment about the y axis: it loads the rows along x unequally.'],
  MQ: ['Moment variable autour de l’axe y.', 'Variable moment about the y axis.'],
  // --- Service ---
  Eeq: ['Module équivalent du sol sous la pointe, pour l’estimation simple du tassement. À tirer des essais (pressiomètre, CPT) ; il gouverne directement le tassement calculé.', 'Equivalent ground modulus below the base, for the simple settlement estimate. To be derived from tests (pressuremeter, CPT); it directly governs the computed settlement.'],
  nu: ['Coefficient de Poisson du sol, couramment 0,3 en drainé et 0,5 en non drainé.', 'Poisson’s ratio of the ground, commonly 0.3 drained and 0.5 undrained.'],
  Ep: ['Module du matériau du fût pour son raccourcissement élastique : environ 30 GPa pour un béton, 210 GPa pour l’acier.', 'Modulus of the shaft material for its elastic shortening: about 30 GPa for concrete, 210 GPa for steel.'],
  sAdm: ['Tassement admissible fixé par le projet, selon la sensibilité de la structure portée.', 'Allowable settlement set by the project, according to the sensitivity of the supported structure.'],
  // --- Transversal ---
  Ht: ['Effort horizontal en tête, par pieu, permanent (G) et variable (Q).', 'Horizontal force at the head, per pile, permanent (G) and variable (Q).'],
  Mt: ['Moment en tête, par pieu ; positif dans le même sens que H appliqué au-dessus de la tête.', 'Head moment, per pile; positive in the same sense as H applied above the head.'],
  Nt: ['Effort normal de compression en tête, par pieu : il amplifie la flexion (terme N·y″).', 'Axial compression at the head, per pile: it amplifies bending (N·y″ term).'],
  zNappe: ['Profondeur de la nappe sous la tête : elle fixe les contraintes effectives des ressorts p-y.', 'Depth of the water table below the head: it sets the effective stresses of the p-y springs.'],
  fluage: ['Pour une argile très visqueuse, la pression limite est réduite à 6 c<sub>u</sub> (C.17) au lieu de 9 c<sub>u</sub>.', 'For a highly viscous clay, the limit pressure is reduced to 6 c<sub>u</sub> (C.17) instead of 9 c<sub>u</sub>.'],
  // --- Norme ---
  profilNormatif: ['Jeu de coefficients de la 1<sup>re</sup> génération : valeurs recommandées de l’EN 1997-1:2004, annexe nationale belge ou luxembourgeoise.', 'Set of factors of the 1st generation: values recommended by EN 1997-1:2004, Belgian or Luxembourg National Annex.'],
  approche1: ['Approche de calcul de l’EN 1997-1:2004. DA1 : deux combinaisons ; DA2 : coefficients sur les actions et les résistances ; DA3 : coefficients sur les actions et les matériaux.', 'Design approach of EN 1997-1:2004. DA1: two combinations; DA2: factors on actions and resistances; DA3: factors on actions and materials.'],
  risque: ['Niveau de risque de l’annexe nationale belge : il fixe les coefficients partiels.', 'Risk level of the Belgian National Annex: it sets the partial factors.'],
  densiteCpt: ['Densité des sondages CPT au sens de l’annexe nationale belge : avec la rigidité de la structure et un sondage proche de chaque pieu, elle fixe les facteurs de corrélation ξ.', 'Density of the CPT soundings as defined by the Belgian National Annex: with the stiffness of the structure and a sounding near each pile, it sets the correlation factors ξ.'],
  rigide: ['Structure portée rigide au sens de l’annexe nationale belge : elle redistribue les charges et permet des facteurs ξ plus faibles.', 'Rigid supported structure as defined by the Belgian National Annex: it redistributes loads and allows lower ξ factors.'],
  sondageProche: ['Un sondage CPT à proximité de chaque pieu (annexe nationale belge) : facteurs ξ plus faibles.', 'A CPT sounding close to each pile (Belgian National Annex): lower ξ factors.'],
  consequences: ['Classe de conséquences de l’ouvrage : elle module les coefficients sur les actions par le facteur k<sub>F</sub>, plus faible en CC1 et plus fort en CC3.', 'Consequence class of the structure: it scales the factors on actions by k<sub>F</sub>, lower in CC1 and higher in CC3.'],
  methode: ['Modèle de pieu : résistance tirée profil par profil (essais), avec des facteurs de corrélation ξ selon le nombre de profils. Modèle de terrain : résistance calculée sur un modèle du terrain, avec un facteur de modèle selon la qualité de la reconnaissance (EN 1997-3, tableau 6.4).', 'Pile model: resistance derived profile by profile (tests), with correlation factors ξ according to the number of profiles. Ground model: resistance computed on a ground model, with a model factor according to the quality of the investigation (EN 1997-3, Table 6.4).'],
  base: ['Origine des profils de résistance ; elle fixe le facteur de modèle (EN 1997-3, tableau 6.4) : 1,2 sur des propriétés du sol, 1,1 sur des CPT, 1,15 en compression et 1,4 en traction sur un pressiomètre Ménard.', 'Origin of the resistance profiles; it sets the model factor (EN 1997-3, Table 6.4): 1.2 on soil properties, 1.1 on CPTs, 1.15 in compression and 1.4 in tension on a Menard pressuremeter.'],
  dAvg: ['Espacement moyen entre les profils de reconnaissance. Plus ils sont rapprochés, plus les facteurs ξ se rapprochent de 1 (proportion d<sub>avg</sub> / 30 m).', 'Average spacing between the investigation profiles. The closer they are, the closer the ξ factors get to 1 (ratio d<sub>avg</sub> / 30 m).'],
  baseTerrain: ['Qualité de la reconnaissance du modèle de terrain ; elle fixe le facteur de modèle (EN 1997-3, tableau 6.4) : 1,15 avec essais de chargement jusqu’à la rupture, 1,3 pour une reconnaissance étendue, 1,35 avec essais de service, 1,55 pour une reconnaissance limitée.', 'Quality of the ground model investigation; it sets the model factor (EN 1997-3, Table 6.4): 1.15 with load tests to failure, 1.3 for an extensive investigation, 1.35 with serviceability load tests, 1.55 for a limited investigation.'],
  resistance: ['Pointe et fût séparés : un coefficient partiel pour chacun. Totale : un seul coefficient sur la somme.', 'Base and shaft separate: one partial factor for each. Total: a single factor on the sum.'],

  // --- Couches de l'onglet axial (listes generees) ---
  'couche/h': ['Épaisseur de la couche, de haut en bas depuis la tête du pieu. La dernière couche porte la pointe.', 'Layer thickness, from the top down from the pile head. The last layer carries the base.'],
  'couche/tauDd': ['Frottement négatif unitaire de la couche (sol qui tasse plus que le pieu : remblai récent, argile molle). Saisi : la couche ne compte plus dans la résistance de fût, et τ<sub>dd</sub> × périmètre × épaisseur s’ajoute aux actions. 0 : couche porteuse.', 'Unit downdrag of the layer (ground settling more than the pile: recent fill, soft clay). Entered: the layer no longer counts in the shaft resistance, and τ<sub>dd</sub> × perimeter × thickness is added to the actions. 0: bearing layer.'],
  qs: ['Frottement de fût unitaire caractéristique de la couche, pour chaque profil de reconnaissance (P1, P2…), tiré d’une méthode d’essai (CPT, pressiomètre) ou de corrélations.', 'Characteristic unit shaft resistance of the layer, for each investigation profile (P1, P2…), from a test method (CPT, pressuremeter) or correlations.'],
  qb: ['Résistance de pointe unitaire caractéristique, pour chaque profil de reconnaissance.', 'Characteristic unit base resistance, for each investigation profile.'],
  // --- Sol du transversal (colonnes) ---
  'tr/h': ['Épaisseur de la couche, commune avec l’onglet Axial.', 'Layer thickness, shared with the Axial tab.'],
  'tr/comportement': ['Drainé : pression limite de Brinch Hansen avec φ′ et c′. Non drainé : pression limite en c<sub>u</sub>.', 'Drained: Brinch Hansen limit pressure with φ′ and c′. Undrained: limit pressure in c<sub>u</sub>.'],
  'tr/gamma': ['Poids volumique au-dessus de la nappe, couramment 17 à 21 kN/m³.', 'Unit weight above the water table, commonly 17 to 21 kN/m³.'],
  'tr/gammaSat': ['Poids volumique saturé, sous la nappe, couramment 19 à 22 kN/m³.', 'Saturated unit weight, below the water table, commonly 19 to 22 kN/m³.'],
  'tr/phi': ['Angle de frottement effectif caractéristique.', 'Characteristic effective friction angle.'],
  'tr/c': ['Cohésion effective caractéristique.', 'Characteristic effective cohesion.'],
  'tr/cu': ['Cohésion non drainée caractéristique.', 'Characteristic undrained shear strength.'],
  'tr/yf': ['Déplacement y<sub>f</sub> au palier des ressorts p-y, en fraction de D (EN 1997-3, tableau C.11) : sol grenu, sol fin à court ou à long terme.', 'Displacement y<sub>f</sub> at which the p-y springs reach their plateau, as a fraction of D (EN 1997-3, Table C.11): coarse soil, fine soil short or long term.'],
};

/** Texte de l'aide d'une cle, dans la langue courante ; `undefined` si la cle n'a pas d'aide. */
export function aide(cle: string): string | undefined {
  const a = AIDES[cle];
  return a ? a[langueCourante() === 'en' ? 1 : 0] : undefined;
}

/** Toutes les cles qui ont une aide. */
export const CLES_AIDE: readonly string[] = Object.keys(AIDES);

/** Attribut `data-aide` pour un libelle genere, seulement si l'aide existe. */
export const attributAide = (cle: string): string => (AIDES[cle] ? ` data-aide="${cle}"` : '');
