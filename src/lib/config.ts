export function appUrl(){return (process.env.APP_URL || 'http://localhost:3000').replace(/\/$/,'');}
export function requireEnv(key:string):string {const v=process.env[key];if(!v)throw new Error(`Missing server configuration: ${key}`);return v;}
