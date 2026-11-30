/**
 * Classeur Excel (fiche 11.3, T5 et T6), mode « valeurs » : chaque formule redonne la valeur du
 * noyau a partir des donnees et des valeurs figees, les valeurs figees sont celles du noyau, le
 * classeur respecte le gabarit commun, en francais comme en anglais.
 */

import { afterEach, describe, expect, it } from 'vitest';
import { classeurDeCalcul, constatsAffichage, definirLangue, ecartsDeConcordance, verifierGabaritXlsx, type CartoucheXlsx, type ClasseurCalcul } from 'aedificium-ui';
import { classeurDuCalcul, fichierExcel } from '../app/src/excel';
import { lireSaisie, saisieParDefaut, verifier, type Saisie } from '../app/src/form';
import { classeurPieux } from '../src/formules';

const CARTOUCHE: CartoucheXlsx = {
  titre: 'Pieux',
  projet: 'Essai',
  element: 'Pieux P1',
  outil: 'pieux',
  version: '0.3.0 (test)',
  norme: 'EN 1997-3:2025',
  date: '2026-11-30',
};
const INFOS = { titre: 'Pieux', projet: 'Essai', element: 'Pieux P1', date: '2026-11-30' };

const defaut = (s: Partial<Saisie> = {}): Saisie => ({ ...saisieParDefaut(), ...s });
/** Un seul profil de calcul : les premieres valeurs de q_b et de q_s. */
const unProfil = (s: Saisie): Saisie => ({ ...s, qb: [s.qb[0]], couches: s.couches.map((c) => ({ ...c, qs: [c.qs[0]] })) });

const CAS: [string, Saisie][] = [
  ['2e, modele de pieu, groupe 3 x 2, frottement negatif (cas de la maquette)', defaut()],
  ['2e, non conforme (charge excessive, tassement admissible faible)', defaut({ VG: '9000', sAdm: '10' })],
  ['2e, modele de terrain, resistance totale, un profil, groupe', unProfil(defaut({ methode: 'modele-terrain', resistance: 'totale' }))],
  ['2e, pieu isole, sans moment', unProfil(defaut({ nx: '1', ny: '1', MQ: '0', baseTerrain: 'limitee', methode: 'modele-terrain' }))],
  ['2e, traction du pieu le plus tendu', defaut({ VG: '300', VQ: '0', MQ: '2000' })],
  ['1re, valeurs recommandees DA1, groupe (deux combinaisons)', defaut({ generation: '1re' })],
  ['1re, DA2, execution battue, redistribution', defaut({ generation: '1re', approche1: 'DA2', execution: 'battu', redistribution: true })],
  ['1re, ANB 2022, pieu visse, groupe rigide', defaut({ generation: '1re', profilNormatif: 'anb2022', execution: 'visse', rigide: true })],
  ['1re, ANB 2022, pieu isole', unProfil(defaut({ generation: '1re', profilNormatif: 'anb2022', nx: '1', ny: '1', MQ: '0' }))],
  ['1re, Luxembourg, traction', defaut({ generation: '1re', profilNormatif: 'lu', VG: '300', VQ: '0', MQ: '2000' })],
];

function calculer(s: Saisie) {
  const l = lireSaisie(s);
  if (!l.ok) throw new Error(l.message);
  return { calcul: l.calcul, r: verifier(l.calcul) };
}

const calcul = (c: ClasseurCalcul, nom: string) => {
  const l = c.calcul.flatMap((g) => g.lignes).find((x) => x.nom === nom);
  if (l === undefined) throw new Error(`ligne ${nom} absente`);
  return l;
};
const noms = (c: ClasseurCalcul): string[] => [...c.donnees.flatMap((g) => g.lignes.map((l) => l.nom ?? '')), ...c.calcul.flatMap((g) => g.lignes.map((l) => l.nom))];
/** Taux d'une verification, comme le fait le gabarit. */
const taux = (s: number, r: number): number => (r <= 0 ? Number.POSITIVE_INFINITY : s / r);

describe('concordance du classeur avec le noyau', () => {
  for (const [nom, s] of CAS) {
    it(nom, () => {
      const { calcul: ca, r } = calculer(s);
      const c = classeurPieux(ca.donnees, r, CARTOUCHE);
      expect(ecartsDeConcordance(c)).toEqual([]);
      expect(verifierGabaritXlsx(classeurDeCalcul(c))).toEqual([]);

      // Les taux des verifications sont ceux du noyau, dans l'ordre de la note.
      const attendus: number[] = [
        ...r.combinaisons.flatMap((k) => [k.tauxCompression, ...(k.Ftd > 0 ? [k.tauxTraction] : []), ...(k.groupe === null ? [] : [k.groupe.taux])]),
        r.tassement.taux,
      ];
      expect(c.verifications).toHaveLength(attendus.length);
      c.verifications.forEach((v, k) => expect(taux(v.valeurSollicitation, v.valeurResistance)).toBeCloseTo(attendus[k], 9));
    });
  }

  it('le jeu de cas couvre la non-conformite, la traction, les deux generations et le groupe', () => {
    const lus = CAS.map(([, s]) => calculer(s).r);
    expect(lus.some((r) => r.gouvernant.taux > 1)).toBe(true);
    expect(lus.some((r) => r.combinaisons.some((k) => k.Ftd > 0))).toBe(true);
    expect(lus.some((r) => r.generation === 1) && lus.some((r) => r.generation === 2)).toBe(true);
    expect(lus.some((r) => r.nPieux === 1) && lus.some((r) => r.nPieux > 1)).toBe(true);
    expect(lus.some((r) => r.tassement.semelle !== null)).toBe(true);
  });
});

describe('valeurs figees : celles du noyau', () => {
  for (const [nom, s] of CAS) {
    it(nom, () => {
      const { calcul: ca, r } = calculer(s);
      const c = classeurPieux(ca.donnees, r, CARTOUCHE);
      r.profils.forEach((p, i) => {
        expect(calcul(c, `Rs_p${i + 1}`).valeur).toBe(p.Rs);
        expect(calcul(c, `Rb_p${i + 1}`).valeur).toBe(p.Rb);
        expect(calcul(c, `Rc_p${i + 1}`).valeur).toBe(p.Rc);
        if (p.Rbloc !== null) expect(calcul(c, `Rbl_p${i + 1}`).valeur).toBe(p.Rbloc);
      });
      expect(calcul(c, 'cov').valeur).toBe(r.cov);
      expect(calcul(c, 'Drep').valeur).toBe(r.Drep);
      expect(calcul(c, 's_isole').valeur).toBe(r.tassement.isole);
      expect(calcul(c, 's_tass').valeur).toBe(r.tassement.s);
      if (r.tassement.semelle !== null) expect(calcul(c, 's_semelle').valeur).toBe(r.tassement.semelle);
      r.combinaisons.forEach((k, i) => {
        const x = `_c${i + 1}`;
        expect(calcul(c, `xiM${x}`).valeur).toBe(k.xiMoyen);
        expect(calcul(c, `xiP${x}`).valeur).toBe(k.xiMin);
        expect(calcul(c, `Rcrep${x}`).valeur).toBe(k.Rcrep);
        expect(calcul(c, `Rtrep${x}`).valeur).toBe(k.Rtrep);
        if (k.groupe !== null) {
          expect(calcul(c, `Rblrep${x}`).valeur).toBe(k.groupe.blocRep);
          // Les parts du bloc (calcul local) redonnent la resistance representative du noyau.
          if (noms(c).includes(`Rbbl${x}`)) expect(calcul(c, `Rbbl${x}`).valeur + calcul(c, `Rsbl${x}`).valeur).toBeCloseTo(k.groupe.blocRep, 6);
        }
        // Les parts de pointe et de fut (calcul local) redonnent la resistance representative.
        if (noms(c).includes(`Rbrep${x}`)) expect(calcul(c, `Rbrep${x}`).valeur + calcul(c, `Rsrep${x}`).valeur).toBeCloseTo(k.Rcrep, 6);
      });
    });
  }
});

describe('contenu', () => {
  it('2e generation, maquette : calculs fermes en formules, resultats du noyau figes', () => {
    const { calcul: ca, r } = calculer(saisieParDefaut());
    const c = classeurPieux(ca.donnees, r, CARTOUCHE);
    for (const n of ['A_pieu', 'P_pieu', 'n_pieux', 'L_pieu', 'x_max', 'Ix_files', 'Rcd_c1', 'Rtd_c1', 'Vd_c1', 'Md_c1', 'Dd_c1', 'Fcd_c1', 'Nmin_c1', 'Ftd_c1', 'Fdg_c1', 'Rgs_c1', 'Rgb_c1', 'Rgd_c1']) {
      expect(calcul(c, n).formule, n).toBeDefined();
    }
    for (const n of ['Rs_p1', 'Rb_p1', 'Rc_p1', 'Rbl_p1', 'cov', 'xiM_c1', 'xiP_c1', 'Rcrep_c1', 'Rtrep_c1', 'Drep', 's_isole', 's_semelle', 's_tass']) {
      expect(calcul(c, n).formule, n).toBeUndefined();
    }
    expect(calcul(c, 'Rcd_c1').formule).toBe('Rbrep_c1/(gb_c1*grdC_c1)+Rsrep_c1/(gs_c1*grdC_c1)');
    expect(c.donnees.map((g) => g.titre)).toEqual(['Géométrie', 'Matériaux', 'Hypothèses', 'Charges', 'Coefficients partiels, VC1']);
    for (const n of ['D', 'nx', 'ny', 's', 'h_1', 'tauDd_1', 'qs_2_p3', 'qb_p1', 'Eeq', 'nu', 'Ep', 'eta', 'sAdm', 'VG', 'VQ', 'MG', 'MQ', 'gG_c1', 'gGr_c1']) expect(noms(c)).toContain(n);
    expect(c.verifications.map((v) => v.nom)).toEqual([
      'Compression du pieu le plus chargé, VC1',
      'Résistance verticale du groupe, VC1',
      'Tassement (estimation simple)',
    ]);
  });
  it('resistance totale : R_c,d = R_c,rep / (gamma_Rc * facteur de modele)', () => {
    const { calcul: ca, r } = calculer(unProfil(defaut({ methode: 'modele-terrain', resistance: 'totale' })));
    const c = classeurPieux(ca.donnees, r, CARTOUCHE);
    expect(calcul(c, 'Rcd_c1').formule).toBe('Rcrep_c1/(gc_c1*grdC_c1)');
    expect(noms(c)).not.toContain('Rbrep_c1');
  });
  it('1re generation : un groupe de coefficients par combinaison, sans facteur de modele', () => {
    const { calcul: ca, r } = calculer(defaut({ generation: '1re' }));
    const c = classeurPieux(ca.donnees, r, CARTOUCHE);
    expect(r.combinaisons.length).toBeGreaterThan(1);
    expect(c.donnees.filter((g) => g.titre.startsWith('Coefficients partiels'))).toHaveLength(r.combinaisons.length);
    expect(calcul(c, 'Rcd_c1').formule).toBe('Rbrep_c1/gb_c1+Rsrep_c1/gs_c1');
    expect(calcul(c, 'Rgb_c1').formule).toBe('Rbbl_c1/gb_c1+Rsbl_c1/gs_c1');
    expect(noms(c)).not.toContain('grdC_c1');
  });
  it('traction : verification ajoutee seulement si F_t,d > 0', () => {
    const avec = calculer(defaut({ VG: '300', VQ: '0', MQ: '2000' }));
    expect(classeurPieux(avec.calcul.donnees, avec.r, CARTOUCHE).verifications.map((v) => v.nom)).toContain('Traction du pieu le plus tendu, VC1');
    const sans = calculer(saisieParDefaut());
    expect(classeurPieux(sans.calcul.donnees, sans.r, CARTOUCHE).verifications.map((v) => v.nom).join('|')).not.toContain('Traction');
  });
  it('pieu isole : ni entraxe, ni groupe, ni flexion', () => {
    const { calcul: ca, r } = calculer(unProfil(defaut({ nx: '1', ny: '1', MQ: '0' })));
    const c = classeurPieux(ca.donnees, r, CARTOUCHE);
    expect(noms(c)).not.toEqual(expect.arrayContaining(['s']));
    expect(noms(c)).not.toContain('x_max');
    expect(noms(c)).not.toContain('Rgd_c1');
    expect(calcul(c, 'Fcd_c1').formule).toBe('Vd_c1/n_pieux+Dd_c1');
    expect(c.verifications.map((v) => v.nom)).toEqual(['Compression du pieu le plus chargé, VC1', 'Tassement (estimation simple)']);
  });
});

describe('classeur de l\'app', () => {
  afterEach(() => definirLangue('fr'));

  it('nom de fichier et octets', () => {
    const { calcul: ca, r } = calculer(saisieParDefaut());
    const f = fichierExcel(classeurDuCalcul(ca, r, INFOS), r.generation);
    expect(f.nom).toBe('pieux_Pieux-P1_2e_2026-11-30.xlsx');
    expect(verifierGabaritXlsx(f.octets)).toEqual([]);
  });

  /** Textes a traduire d'un classeur : groupes, grandeurs, noms des verifications. */
  const libelles = (c: ClasseurCalcul): string[] => [
    ...c.donnees.flatMap((g) => [g.titre, ...g.lignes.map((l) => l.grandeur)]),
    ...c.calcul.flatMap((g) => [g.titre, ...g.lignes.map((l) => l.grandeur)]),
    ...c.verifications.map((v) => v.nom),
  ];
  /** Tous les textes visibles du classeur (sans les symboles ni les noms de cellule). */
  const visibles = (c: ClasseurCalcul): string[] => [
    ...libelles(c),
    ...c.donnees.flatMap((g) => g.lignes.flatMap((l) => [l.source ?? '', typeof l.valeur === 'string' ? l.valeur : ''])),
    ...c.calcul.flatMap((g) => g.lignes.map((l) => l.clause ?? '')),
    ...c.verifications.map((v) => v.clause ?? ''),
  ].filter((t) => t !== '');
  /** Libelles identiques dans les deux langues. */
  const MEMES_EN_ANGLAIS = new Set(['Pieux']);

  const ANGLAIS: [string, Saisie][] = [
    ['2e, modele de pieu, groupe, frottement negatif', saisieParDefaut()],
    ['2e, modele de terrain, resistance totale, traction', unProfil(defaut({ methode: 'modele-terrain', resistance: 'totale', VG: '300', VQ: '0', MQ: '2000' }))],
    ['1re, ANB 2022, pieu visse', defaut({ generation: '1re', profilNormatif: 'anb2022', execution: 'visse', rigide: true })],
    ['1re, DA1, groupe', defaut({ generation: '1re' })],
  ];
  for (const [nom, s] of ANGLAIS) {
    it(`en anglais : ${nom}`, () => {
      const { calcul: ca, r } = calculer(s);
      const fr = classeurDuCalcul(ca, r, INFOS);
      definirLangue('en');
      const en = classeurDuCalcul(ca, r, INFOS);
      expect(ecartsDeConcordance(en)).toEqual([]);
      expect(verifierGabaritXlsx(classeurDeCalcul(en))).toEqual([]);
      // Meme structure, memes nombres, aucun libelle ni titre reste en francais.
      const lf = libelles(fr);
      const le = libelles(en);
      expect(le).toHaveLength(lf.length);
      lf.forEach((t, k) => {
        const base = (x: string): string => x.split(', ')[0];
        if (!MEMES_EN_ANGLAIS.has(t)) expect(base(le[k]), `« ${t} »`).not.toBe(base(t));
      });
      expect(en.verifications.map((v) => [v.valeurSollicitation, v.valeurResistance])).toEqual(fr.verifications.map((v) => [v.valeurSollicitation, v.valeurResistance]));
      expect(visibles(en).flatMap((t) => constatsAffichage(t, { langue: 'en' }).map((c) => `${t} : ${c}`))).toEqual([]);
    });
  }
});
