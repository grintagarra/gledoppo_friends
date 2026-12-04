import { AMMINISTRAZIONE } from './amministrazione/amministrazione.reparto';
import { AREA_TECNICA } from './area-tecnica/area-tecnica.reparto';
import { GARE } from './gare/gare.reparto';
import { IT } from './it/it.reparto';
import { MKT_QA } from './mkt-qa/mkt-qa.reparto';
import { OWNER } from './owner/owner.reparto';
import { Reparto } from './reparto/reparto.model';

/**
 * Un reparto per QR code: ognuno ha la sua route /<slug> (vedi app.routes.ts).
 * Per aggiungere un reparto: crea dipartimenti/<slug>/<slug>.reparto.ts, aggiungilo qui e in core/departments.ts.
 */
export const REPARTI: Reparto[] = [IT, MKT_QA, AREA_TECNICA, GARE, AMMINISTRAZIONE, OWNER];
