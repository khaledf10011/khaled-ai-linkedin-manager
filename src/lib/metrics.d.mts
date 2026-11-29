export type ImportedMetric={post_id:string;views:number;likes:number;comments:number;reposts:number;recorded_at?:string;origin?:string};
export type MetricsSummary={counted:number;views:number;likes:number;comments:number;reposts:number;engagementRate:number;best:{day:string;hour:number;count:number;views:number;interactions:number;rate:number;confidence:'moderate'|'low'|'very-low'}[];byDay:{day:string;views:number;interactions:number}[]};
export function computeMetrics(posts:{id:string;status:string;posted_at:string|null}[],metrics:ImportedMetric[]):MetricsSummary;
export function parseCsv(text:string):Record<string,string>[];
