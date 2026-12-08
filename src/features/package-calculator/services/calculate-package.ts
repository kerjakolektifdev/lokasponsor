export type PackageInput={reach:number;engagementRate:number;durationDays:number;slots:number;categoryWeight:number;seasonWeight:number;cpm?:number;cpe?:number};
export type PackageResult={estimatedImpressions:number;estimatedEngagements:number;mediaValue:number;recommendedPrice:number;breakEvenReach:number;tiers:{name:string;price:number;benefits:string[]}[]};
const roundTo=(value:number,step=50000)=>Math.round(value/step)*step;
export function calculatePackages(input:PackageInput):PackageResult{
 const values=[input.reach,input.engagementRate,input.durationDays,input.slots,input.categoryWeight,input.seasonWeight];
 if(values.some(v=>!Number.isFinite(v)||v<0)||input.reach<=0||input.durationDays<=0||input.slots<=0||input.engagementRate>100)throw new Error('INPUT_INVALID');
 const impressions=Math.round(input.reach*input.durationDays/30);const engagements=Math.round(impressions*input.engagementRate/100);
 const cpm=(input.cpm??45000)/1000;const cpe=input.cpe??750;const raw=(impressions*cpm*.55+engagements*cpe*.45)*input.categoryWeight*input.seasonWeight/Math.max(input.slots,1);
 const base=Math.max(50000,roundTo(raw));const money=(n:number)=>Math.max(50000,roundTo(n));
 return {estimatedImpressions:impressions,estimatedEngagements:engagements,mediaValue:money(raw),recommendedPrice:base,breakEvenReach:Math.ceil(base/Math.max(cpm,1)),tiers:[{name:'Bronze',price:money(base*.65),benefits:['Logo pada materi publikasi','Penyebutan di media sosial']},{name:'Silver',price:money(base),benefits:['Seluruh benefit Bronze','Booth atau aktivasi brand','Konten kolaborasi']},{name:'Gold',price:money(base*1.5),benefits:['Seluruh benefit Silver','Kategori sponsor eksklusif','Eksposur utama dan laporan performa']}]};
}
