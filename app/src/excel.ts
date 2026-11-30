/**
 * Classeur Excel du calcul axial courant (fiche 11.3). Module PUR : la description vient du noyau
 * (`classeurPieux`), la mise en page d'aedificium-ui ; ici, seulement le cartouche et la traduction
 * des libelles du noyau, qui sont en francais.
 */

import { classeurDeCalcul, nomDeFichierXlsx, type CartoucheXlsx, type ClasseurCalcul } from 'aedificium-ui';
import { classeurPieux } from '../../src/formules';
import type { Calcul, Resultat } from './form';
import { phrase, textes } from './textes';
import { VERSION_OUTIL } from './version';

export const TYPE_XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

/** Normes du cartouche (celles de la note de calcul, non traduites). */
const NORME_1RE = 'EN 1997-1:2004';
const NORME_1RE_ANB = 'EN 1997-1:2004, NBN EN 1997-1 ANB:2022';
const NORME_1RE_LU = 'EN 1997-1:2004, ILNAS-EN 1997-1/AN-LU:2020';
const NORMES_2E = 'EN 1997-3:2025, EN 1990:2023';

function normeDe(calcul: Calcul): string {
  const norme = calcul.donnees.norme;
  if (norme.generation === 2) return NORMES_2E;
  return norme.profil === 'anb' ? NORME_1RE_ANB : norme.annexe !== undefined ? NORME_1RE_LU : NORME_1RE;
}

/**
 * Libelle « base, suite » : traduit en entier s'il est connu, sinon la base seule (la suite est un
 * nom de couche, de profil ou de combinaison, qui ne se traduit pas ou se traduit seul).
 */
export function libelleTraduit(t: string): string {
  const entier = phrase(t);
  if (entier !== t) return entier;
  const i = t.indexOf(', ');
  if (i < 0) return entier;
  return `${phrase(t.slice(0, i))}, ${phrase(t.slice(i + 2))}`;
}

/** Classeur traduit dans la langue courante. */
export function classeurDuCalcul(
  calcul: Calcul,
  r: Resultat,
  infos: { titre: string; projet: string; element: string; date: string },
): ClasseurCalcul {
  const cartouche: CartoucheXlsx = {
    titre: infos.titre,
    projet: infos.projet,
    element: infos.element.trim() === '' ? textes().note.element : infos.element,
    outil: 'pieux',
    version: VERSION_OUTIL,
    norme: normeDe(calcul),
    date: infos.date,
  };
  const c = classeurPieux(calcul.donnees, r, cartouche);
  const p = (t: string | undefined): string | undefined => (t === undefined || t === '' ? t : phrase(t));
  /** Source d'un coefficient : sans les soulignes de la notation (k_F, γ_Rd,group), que la colonne n'interprete pas. */
  const source = (t: string | undefined): string | undefined => p(t)?.replace(/_/g, '');
  return {
    ...c,
    donnees: c.donnees.map((g) => ({
      titre: libelleTraduit(g.titre),
      lignes: g.lignes.map((l) => ({ ...l, grandeur: libelleTraduit(l.grandeur), source: source(l.source), valeur: typeof l.valeur === 'string' ? phrase(l.valeur) : l.valeur })),
    })),
    calcul: c.calcul.map((g) => ({
      titre: libelleTraduit(g.titre),
      lignes: g.lignes.map((l) => ({ ...l, grandeur: libelleTraduit(l.grandeur), clause: p(l.clause) })),
    })),
    verifications: c.verifications.map((v) => ({ ...v, nom: libelleTraduit(v.nom), clause: p(v.clause) })),
  };
}

/** Octets et nom du fichier. */
export function fichierExcel(c: ClasseurCalcul, generation: number): { nom: string; octets: Uint8Array } {
  return {
    nom: nomDeFichierXlsx('pieux', c.cartouche.element, generation === 1 ? '1re' : '2e', c.cartouche.date),
    octets: classeurDeCalcul(c),
  };
}
