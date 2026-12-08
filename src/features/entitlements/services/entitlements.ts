import 'server-only';
import { plans } from '@/config/plans';
export type PlanCode = keyof typeof plans;
export type UsageMetric = 'proposals'|'members'|'exports'|'mediaKits'|'dealRooms'|'storageMb';
export function getPlan(code:string){return plans[(code in plans?code:'free') as PlanCode]}
export function assertWithinLimit(planCode:string,metric:UsageMetric,current:number,increment=1){const limit=getPlan(planCode).limits[metric];if(limit!==null&&current+increment>limit){throw new Error(`LIMIT_REACHED:${metric}:${limit}`)}}
