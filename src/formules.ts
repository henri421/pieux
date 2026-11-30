/**
 * Description du calcul axial pour le classeur Excel commun (fiche 11.3, T5/T6, mode « valeurs ») :
 * les resultats intermediaires du noyau (resistances de pointe et de frottement de chaque profil,
 * facteurs de correlation, resistances representatives, frottement negatif total, tassement) sont
 * ecrits en VALEURS FIGEES ; les calculs fermes en aval (resistance de calcul R_c,d = R_c,k / gamma,
 * efforts de calcul, effort en tete des files, resistance du groupe, geometrie du pieu) sont des
 * formules ; les verifications renvoient a des noms. Un classeur a valeurs figees a ses donnees
 * verrouillees. La mise en page est celle d'aedificium-ui (`classeurDeCalcul`) ; ce module ne fournit
 * que des donnees, en francais (l'app les traduit).
 *
 * Contenu : celui de la note de calcul (donnees, coefficients de chaque combinaison, calculs,
 * verifications : compression, traction si elle existe, groupe, tassement), 1re et 2e generations.
 * L'onglet Transversal n'est pas couvert.
 *
 * Import de TYPES seulement : le noyau reste sans dependance a l'interface, et rien de `app/`.
 * Unites : kN, m, kPa ; E_eq en MPa, E_p en GPa, tassements en mm.
 */

import type { CartoucheXlsx, ClasseurCalcul, GroupeXlsx, LigneCalculXlsx, LigneDonneeXlsx, VerificationXlsx } from 'aedificium-ui';
import type { Coefficient, DonneesPieux, ResultatCombinaison, ResultatPieux } from './pieux';

/** Plus petit nombre de decimales (0 a 3) qui ecrit la valeur sans la deformer. */
function decimalesDe(v: number): number {
  for (let d = 0; d < 3; d++) if (Math.abs(Number(v.toFixed(d)) - v) < 1e-9) return d;
  return 3;
}

const donnee = (grandeur: string, symbole: string, nom: string, valeur: number, unite: string, decimales?: number, source?: string): LigneDonneeXlsx => ({
  grandeur, symbole, nom, valeur, unite, decimales: decimales ?? decimalesDe(valeur), source,
});
const texte = (grandeur: string, valeur: string): LigneDonneeXlsx => ({ grandeur, symbole: '', valeur, unite: '' });
/** Ligne de calcul : sans formule, valeur figee du noyau. */
const ligne = (grandeur: string, symbole: string, nom: string, valeur: number, unite: string, formule?: string, decimales?: number, clause?: string): LigneCalculXlsx => ({
  grandeur, symbole, nom, formule, valeur, unite, decimales, clause,
});

/** Clauses des verifications par generation (celles de la note de calcul). */
const CLAUSES = {
  1: { compression: 'EN 1997-1:2004, 7.6.2', traction: 'EN 1997-1:2004, 7.6.3', groupe: 'EN 1997-1:2004, 7.6.2.1', tassement: 'EN 1997-1:2004, 7.6.4' },
  2: { compression: 'EN 1997-3:2025, 6.6.2.1', traction: 'EN 1997-3:2025, 6.6.2.2', groupe: 'EN 1997-3:2025, 6.5.5 et 6.6.3', tassement: 'EN 1997-3:2025, 6.7' },
} as const;

/** Noms des verifications (ceux de la note de calcul). */
export const NOMS_VERIFICATIONS = {
  compression: 'Compression du pieu le plus chargé',
  traction: 'Traction du pieu le plus tendu',
  groupe: 'Résistance verticale du groupe',
  tassement: 'Tassement (estimation simple)',
} as const;

const EXECUTIONS = { fore: 'foré', battu: 'battu', cfa: 'tarière creuse (CFA)', visse: 'vissé', 'non-classe': 'non classé' } as const;
const PROFILS = { recommande: 'valeurs recommandées', anb: 'NBN EN 1997-1 ANB:2022', lu: 'Luxembourg (AN-LU:2020, à vérifier)' } as const;
const RISQUES = { faible: 'faible', normal: 'normal', eleve: 'élevé' } as const;
const METHODES = { 'modele-pieu': 'modèle de pieu', 'modele-terrain': 'modèle de terrain' } as const;
const BASES = { cpt: 'essais au pénétromètre (CPT)', pmt: 'essais pressiométriques (PMT)', sol: 'paramètres du sol' } as const;
const BASES_TERRAIN = {
  'essais-ultimes': 'essais de charge jusqu’à la rupture',
  etendue: 'reconnaissance étendue',
  'essais-service': 'essais de charge de service',
  limitee: 'reconnaissance limitée',
} as const;
const RESISTANCES = { separee: 'séparée (pointe et fût)', totale: 'totale' } as const;
const oui = (b: boolean): string => (b ? 'oui' : 'non');

/** Rôle d'un coefficient de combinaison, d'apres son nom dans le noyau. */
type Role = 'gG' | 'gQ' | 'gFav' | 'gDrag' | 'gb' | 'gs' | 'gc' | 'gst' | 'grdC' | 'grdT' | 'gGr';
interface InfoRole { grandeur: string; symbole?: string }
const ROLES: Record<Role, InfoRole> = {
  gG: { grandeur: 'Coefficient sur les actions permanentes' },
  gQ: { grandeur: 'Coefficient sur les actions variables' },
  gFav: { grandeur: 'Coefficient sur les actions permanentes favorables' },
  gDrag: { grandeur: 'Coefficient sur le frottement négatif', symbole: 'γ_F,drag' },
  gb: { grandeur: 'Coefficient de résistance de pointe' },
  gs: { grandeur: 'Coefficient de résistance de frottement' },
  gc: { grandeur: 'Coefficient de résistance totale' },
  gst: { grandeur: 'Coefficient de résistance en traction' },
  grdC: { grandeur: 'Facteur de modèle en compression', symbole: 'γ_Rd,c' },
  grdT: { grandeur: 'Facteur de modèle en traction', symbole: 'γ_Rd,t' },
  gGr: { grandeur: 'Coefficient de résistance du groupe' },
};
const ORDRE_ROLES: readonly Role[] = ['gG', 'gQ', 'gFav', 'gDrag', 'gb', 'gs', 'gc', 'gst', 'grdC', 'grdT', 'gGr'];

function roleDe(nom: string): Role | null {
  switch (nom) {
    case 'γ_G': return 'gG';
    case 'γ_Q': return 'gQ';
    case 'γ_G,fav': return 'gFav';
    case 'γ_F,drag':
    case 'γ_G (frottement négatif)': return 'gDrag';
    case 'γ_Rb':
    case 'γ_b': return 'gb';
    case 'γ_Rs':
    case 'γ_s': return 'gs';
    case 'γ_Rc': return 'gc';
    case 'γ_Rst':
    case 'γ_s;t': return 'gst';
    case 'γ_R,group': return 'gGr';
    default:
      if (nom.startsWith('γ_Rd,pile (compression)')) return 'grdC';
      if (nom.startsWith('γ_Rd,pile (traction)')) return 'grdT';
      return null;
  }
}

const moyenne = (l: readonly number[]): number => l.reduce((a, b) => a + b, 0) / l.length;

/** Part de pointe et part de fut de la resistance representative (meme calcul que le noyau, qui ne les rend pas). */
function partsRepresentatives(b: readonly number[], s: readonly number[], xm: number, xp: number): { b: number; s: number } {
  const t = b.map((v, i) => v + s[i]);
  const min = Math.min(...t);
  const i = t.indexOf(min);
  const mo = moyenne(t) / xm;
  const mi = min / xp;
  if (mi < mo) return { b: b[i] / xp, s: s[i] / xp };
  return { b: moyenne(b) / xm, s: moyenne(s) / xm };
}

/**
 * Le classeur du calcul axial : donnees, calcul et verifications. `r` est le resultat du noyau pour `d`.
 */
export function classeurPieux(d: DonneesPieux, r: ResultatPieux, cartouche: CartoucheXlsx): ClasseurCalcul {
  const gen = r.generation;
  const cl = CLAUSES[gen];
  const { nx, ny, s, eta, ratioQbBloc } = d.groupe;
  const nPieux = r.nPieux;
  const groupe = nPieux > 1;
  const nProfils = d.qb.length;
  const nCouches = d.couches.length;

  // --- Donnees ----------------------------------------------------------------------------
  const geometrie: LigneDonneeXlsx[] = [
    donnee('Diamètre du pieu', 'D', 'D', d.pieu.D, 'm'),
    donnee('Files selon x', 'n_x', 'nx', nx, '-'),
    donnee('Files selon y', 'n_y', 'ny', ny, '-'),
    ...(groupe ? [donnee('Entraxe', 's', 's', s, 'm')] : []),
    ...d.couches.flatMap((c, i) => [
      donnee(`Épaisseur de la couche, ${c.nom}`, `h_${i + 1}`, `h_${i + 1}`, c.h, 'm'),
      donnee(`Frottement négatif de la couche, ${c.nom}`, `τ_dd,${i + 1}`, `tauDd_${i + 1}`, c.tauDd, 'kPa'),
    ]),
  ];

  const materiaux: LigneDonneeXlsx[] = [
    ...d.couches.flatMap((c, i) => c.qs.map((q, p) => donnee(`Frottement unitaire du fût, ${c.nom}, P${p + 1}`, `q_s,${i + 1},P${p + 1}`, `qs_${i + 1}_p${p + 1}`, q, 'kPa'))),
    ...d.qb.map((q, p) => donnee(`Résistance unitaire de pointe, P${p + 1}`, `q_b,P${p + 1}`, `qb_p${p + 1}`, q, 'kPa')),
    donnee('Module équivalent du sol', 'E_eq', 'Eeq', d.service.Eeq, 'MPa'),
    donnee('Coefficient de Poisson', 'ν', 'nu', d.service.nu, '-'),
    donnee('Module du fût', 'E_p', 'Ep', d.service.Ep, 'GPa'),
  ];

  const hypotheses: LigneDonneeXlsx[] = [
    texte('Mode d’exécution du pieu', EXECUTIONS[d.pieu.execution]),
    texte('Génération de la norme', gen === 1 ? '1re génération (EN 1997-1)' : '2e génération (EN 1997-3)'),
  ];
  const norme = d.norme;
  if (norme.generation === 1) {
    if (norme.profil === 'anb') {
      hypotheses.push(
        texte('Profil normatif', PROFILS.anb),
        texte('Risque', RISQUES[norme.risque]),
        texte('Densité des sondages CPT', String(norme.densiteCpt)),
        texte('Groupe sous semelle rigide', oui(norme.rigide)),
        texte('Sondage proche de chaque pieu', oui(norme.sondageProche)),
      );
    } else {
      hypotheses.push(texte('Profil normatif', norme.annexe === undefined ? PROFILS.recommande : PROFILS.lu), texte('Approche de calcul', norme.approche));
    }
  } else {
    hypotheses.push(
      texte('Classe de conséquences', norme.cc),
      texte('Méthode', METHODES[norme.methode]),
      texte('Base de la méthode', norme.methode === 'modele-pieu' ? BASES[norme.base] : BASES_TERRAIN[norme.baseTerrain]),
      texte('Résistance', RESISTANCES[norme.resistance]),
    );
    if (norme.methode === 'modele-pieu') hypotheses.push(donnee('Espacement moyen des profils', 'd_avg', 'dAvg', norme.dAvg, 'm'));
  }
  if (groupe) {
    hypotheses.push(
      donnee('Rendement du groupe', 'η', 'eta', eta, '-'),
      donnee('Rapport des résistances de pointe, bloc et pieu', 'q_b,bloc/q_b', 'ratioQbBloc', ratioQbBloc, '-'),
      texte('Redistribution des efforts dans le groupe', oui(d.groupe.redistribution)),
    );
  }
  hypotheses.push(donnee('Tassement admissible', 's_adm', 'sAdm', d.service.sAdm, 'mm'));

  const charges: LigneDonneeXlsx[] = [
    donnee('Charge verticale permanente', 'V_G', 'VG', d.efforts.VG, 'kN'),
    donnee('Charge verticale variable', 'V_Q', 'VQ', d.efforts.VQ, 'kN'),
    donnee('Moment permanent', 'M_G', 'MG', d.efforts.MG, 'kN·m'),
    donnee('Moment variable', 'M_Q', 'MQ', d.efforts.MQ, 'kN·m'),
  ];

  const sfx = (k: number): string => `_c${k + 1}`;
  /** Coefficients d'une combinaison, indexes par role. */
  const parRole = (c: ResultatCombinaison): Partial<Record<Role, Coefficient>> => {
    const m: Partial<Record<Role, Coefficient>> = {};
    for (const k of c.coefficients) {
      const role = roleDe(k.nom);
      if (role !== null) m[role] = k;
    }
    return m;
  };
  const donnees: GroupeXlsx<LigneDonneeXlsx>[] = [
    { titre: 'Géométrie', lignes: geometrie },
    { titre: 'Matériaux', lignes: materiaux },
    { titre: 'Hypothèses', lignes: hypotheses },
    { titre: 'Charges', lignes: charges },
    ...r.combinaisons.map((c, k): GroupeXlsx<LigneDonneeXlsx> => {
      const m = parRole(c);
      return {
        titre: `Coefficients partiels, ${c.nom}`,
        lignes: ORDRE_ROLES.flatMap((role) => {
          const x = m[role];
          return x === undefined ? [] : [donnee(ROLES[role].grandeur, ROLES[role].symbole ?? x.nom, `${role}${sfx(k)}`, x.valeur, '-', 3, x.source)];
        }),
      };
    }),
  ];

  // --- Calcul -----------------------------------------------------------------------------
  const calcul: GroupeXlsx<LigneCalculXlsx>[] = [];
  const verifications: VerificationXlsx[] = [];
  const somme = (prefixe: string): string => Array.from({ length: nCouches }, (_, i) => `${prefixe}${i + 1}`).join('+');

  // Efforts en tete : la file la plus chargee est a x_max, la flexion se repartit sur les files
  // (sans flexion avec une seule file selon x).
  const flexion = nx > 1;
  const xs = Array.from({ length: nx }, (_, i) => (i - (nx - 1) / 2) * s);
  const sx2 = ny * xs.reduce((a, x) => a + x * x, 0);
  const xmax = flexion ? ((nx - 1) * s) / 2 : 0;
  calcul.push({
    titre: 'Pieu et groupe',
    lignes: [
      ligne('Aire de la section', 'A', 'A_pieu', r.section, 'm²', 'PI()*POWER(D,2)/4', 4),
      ligne('Périmètre', 'P', 'P_pieu', r.perimetre, 'm', 'PI()*D', 3),
      ligne('Nombre de pieux', 'n', 'n_pieux', nPieux, '-', 'nx*ny', 0),
      ligne('Longueur du pieu', 'L', 'L_pieu', r.longueur, 'm', somme('h_'), 2),
      ligne('Frottement négatif total', 'D_rep', 'Drep', r.Drep, 'kN', undefined, 1),
      ...(flexion
        ? [
            ligne('Abscisse de la file extrême', 'x_max', 'x_max', xmax, 'm', '(nx-1)*s/2', 3),
            ligne('Inertie des files', 'I_x', 'Ix_files', sx2, 'm²', 'ny*POWER(s,2)*nx*(POWER(nx,2)-1)/12', 3),
          ]
        : []),
    ],
  });

  calcul.push({
    titre: 'Résistances des profils',
    lignes: [
      ...r.profils.flatMap((p, i) => [
        ligne(`Résistance de frottement, P${i + 1}`, `R_s,P${i + 1}`, `Rs_p${i + 1}`, p.Rs, 'kN', undefined, 1),
        ligne(`Résistance de pointe, P${i + 1}`, `R_b,P${i + 1}`, `Rb_p${i + 1}`, p.Rb, 'kN', undefined, 1),
        ligne(`Résistance totale, P${i + 1}`, `R_c,P${i + 1}`, `Rc_p${i + 1}`, p.Rc, 'kN', undefined, 1),
        ...(p.Rbloc === null ? [] : [ligne(`Résistance du bloc, P${i + 1}`, `R_bloc,P${i + 1}`, `Rbl_p${i + 1}`, p.Rbloc, 'kN', undefined, 1)]),
      ]),
      ligne('Coefficient de variation des résistances', 'CoV', 'cov', r.cov, '-', undefined, 3),
    ],
  });

  // Bloc : memes expressions que le noyau (il ne rend que la resistance totale du bloc par profil).
  const sommeCouches = Array.from({ length: nProfils }, (_, p) => d.couches.reduce((a, c) => a + (c.tauDd > 0 ? 0 : c.h * c.qs[p]), 0));
  const B = groupe ? (nx - 1) * s + d.pieu.D : d.pieu.D;
  const Lb = groupe ? (ny - 1) * s + d.pieu.D : d.pieu.D;
  const blocS = sommeCouches.map((v) => 2 * (B + Lb) * v);
  const blocB = d.qb.map((q) => B * Lb * ratioQbBloc * q);
  const Rb = r.profils.map((p) => p.Rb);
  const Rs = r.profils.map((p) => p.Rs);

  r.combinaisons.forEach((c, k) => {
    const x = sfx(k);
    const m = parRole(c);
    const f = (role: Role): string => `${role}${x}`;
    const separee = m.gc === undefined;
    /** Diviseur : coefficient partiel, fois le facteur de modele s'il existe (2e generation). */
    const diviseur = (gamma: Role, modele: Role): string => (m[modele] === undefined ? f(gamma) : `(${f(gamma)}*${f(modele)})`);
    const rep = partsRepresentatives(Rb, Rs, c.xiMoyen, c.xiMin);

    const resistance: LigneCalculXlsx[] = [
      ligne('Facteur de corrélation moyen', 'ξ_m', `xiM${x}`, c.xiMoyen, '-', undefined, 3),
      ligne('Facteur de corrélation minimal', 'ξ_min', `xiP${x}`, c.xiMin, '-', undefined, 3),
      ligne('Résistance représentative en compression', 'R_c,rep', `Rcrep${x}`, c.Rcrep, 'kN', undefined, 1),
    ];
    let formuleRcd: string;
    if (separee) {
      resistance.push(
        ligne('Part de pointe de la résistance représentative', 'R_b,rep', `Rbrep${x}`, rep.b, 'kN', undefined, 1),
        ligne('Part de frottement de la résistance représentative', 'R_s,rep', `Rsrep${x}`, rep.s, 'kN', undefined, 1),
      );
      formuleRcd = `Rbrep${x}/${diviseur('gb', 'grdC')}+Rsrep${x}/${diviseur('gs', 'grdC')}`;
    } else {
      formuleRcd = `Rcrep${x}/${diviseur('gc', 'grdC')}`;
    }
    resistance.push(
      ligne('Résistance de calcul en compression', 'R_c,d', `Rcd${x}`, c.Rcd, 'kN', formuleRcd, 1, cl.compression),
      ligne('Résistance représentative en traction', 'R_t,rep', `Rtrep${x}`, c.Rtrep, 'kN', undefined, 1),
      ligne('Résistance de calcul en traction', 'R_t,d', `Rtd${x}`, c.Rtd, 'kN', `Rtrep${x}/${diviseur('gst', 'grdT')}`, 1, cl.traction),
    );
    calcul.push({ titre: `Résistance de calcul, ${c.nom}`, lignes: resistance });

    const flex = (moment: string): string => (flexion ? `${moment}*x_max/Ix_files` : '');
    const fcd = flexion ? `Vd${x}/n_pieux+${flex(`Md${x}`)}+Dd${x}` : `Vd${x}/n_pieux+Dd${x}`;
    const nmin = flexion ? `${f('gFav')}*VG/n_pieux-${flex(`Md${x}`)}` : `${f('gFav')}*VG/n_pieux`;
    calcul.push({
      titre: `Efforts de calcul, ${c.nom}`,
      lignes: [
        ligne('Charge verticale de calcul', 'V_d', `Vd${x}`, c.Vd, 'kN', `${f('gG')}*VG+${f('gQ')}*VQ`, 1),
        ligne('Moment de calcul', 'M_d', `Md${x}`, c.Md, 'kN·m', `${f('gG')}*MG+${f('gQ')}*MQ`, 1),
        ligne('Frottement négatif de calcul', 'D_d', `Dd${x}`, c.Dd, 'kN', `${f('gDrag')}*Drep`, 1),
        ligne('Effort de compression du pieu le plus chargé', 'F_c,d', `Fcd${x}`, c.Fcd, 'kN', fcd, 1, cl.compression),
        ligne('Effort normal minimal d’un pieu', 'N_min', `Nmin${x}`, c.Nmin, 'kN', nmin, 1, cl.traction),
        ligne('Effort de traction du pieu le plus tendu', 'F_t,d', `Ftd${x}`, c.Ftd, 'kN', `MAX(0,-Nmin${x})`, 1, cl.traction),
      ],
    });
    verifications.push({
      nom: `${NOMS_VERIFICATIONS.compression}, ${c.nom}`,
      sollicitation: `Fcd${x}`,
      resistance: `Rcd${x}`,
      unite: 'kN',
      valeurSollicitation: c.Fcd,
      valeurResistance: c.Rcd,
      decimales: 1,
      clause: cl.compression,
    });
    if (c.Ftd > 0) {
      verifications.push({
        nom: `${NOMS_VERIFICATIONS.traction}, ${c.nom}`,
        sollicitation: `Ftd${x}`,
        resistance: `Rtd${x}`,
        unite: 'kN',
        valeurSollicitation: c.Ftd,
        valeurResistance: c.Rtd,
        decimales: 1,
        clause: cl.traction,
      });
    }

    const g = c.groupe;
    if (g !== null) {
      const bl = partsRepresentatives(blocB, blocS, c.xiMoyen, c.xiMin);
      const lignesGroupe: LigneCalculXlsx[] = [
        ligne('Résistance représentative du bloc', 'R_bloc,rep', `Rblrep${x}`, g.blocRep, 'kN', undefined, 1),
      ];
      let parSomme: number;
      let parBloc: number;
      let fSomme: string;
      let fBloc: string;
      if (m.gGr !== undefined) {
        const gGr = m.gGr.valeur;
        parSomme = g.sommeRep / gGr;
        parBloc = g.blocRep / gGr;
        fSomme = `eta*n_pieux*Rcrep${x}/${f('gGr')}`;
        fBloc = `Rblrep${x}/${f('gGr')}`;
      } else {
        lignesGroupe.push(
          ligne('Part de pointe du bloc', 'R_b,bloc', `Rbbl${x}`, bl.b, 'kN', undefined, 1),
          ligne('Part de frottement du bloc', 'R_s,bloc', `Rsbl${x}`, bl.s, 'kN', undefined, 1),
        );
        parSomme = eta * nPieux * c.Rcd;
        parBloc = bl.b / m.gb!.valeur + bl.s / m.gs!.valeur;
        fSomme = `eta*n_pieux*Rcd${x}`;
        fBloc = `Rbbl${x}/${f('gb')}+Rsbl${x}/${f('gs')}`;
      }
      calcul.push({
        titre: `Groupe, ${c.nom}`,
        lignes: [
          ...lignesGroupe,
          ligne('Charge du groupe', 'F_d', `Fdg${x}`, g.Fd, 'kN', `Vd${x}+n_pieux*Dd${x}`, 1, cl.groupe),
          ligne('Résistance par somme des pieux', 'R_somme,d', `Rgs${x}`, parSomme, 'kN', fSomme, 1, cl.groupe),
          ligne('Résistance du bloc', 'R_bloc,d', `Rgb${x}`, parBloc, 'kN', fBloc, 1, cl.groupe),
          ligne('Résistance verticale du groupe', 'R_group,d', `Rgd${x}`, g.Rd, 'kN', `MIN(Rgs${x},Rgb${x})`, 1, cl.groupe),
        ],
      });
      verifications.push({
        nom: `${NOMS_VERIFICATIONS.groupe}, ${c.nom}`,
        sollicitation: `Fdg${x}`,
        resistance: `Rgd${x}`,
        unite: 'kN',
        valeurSollicitation: g.Fd,
        valeurResistance: g.Rd,
        decimales: 1,
        clause: cl.groupe,
      });
    }
  });

  // Tassement : estimation du noyau (combinaison caracteristique), figee ; la verification la compare a s_adm.
  const t = r.tassement;
  calcul.push({
    titre: 'Tassement',
    lignes: [
      ligne('Tassement du pieu isolé', 's_pieu', 's_isole', t.isole, 'mm', undefined, 2, cl.tassement),
      ...(t.semelle === null ? [] : [ligne('Tassement de la semelle rigide', 's_semelle', 's_semelle', t.semelle, 'mm', undefined, 2, cl.tassement)]),
      ligne('Tassement retenu', 's', 's_tass', t.s, 'mm', undefined, 2, cl.tassement),
    ],
  });
  verifications.push({
    nom: NOMS_VERIFICATIONS.tassement,
    sollicitation: 's_tass',
    resistance: 'sAdm',
    unite: 'mm',
    valeurSollicitation: t.s,
    valeurResistance: t.sAdm,
    decimales: 2,
    clause: cl.tassement,
  });

  return { cartouche, donnees, calcul, verifications };
}
