declare const first: string | undefined;
declare const second: string;
declare const flag: boolean;
export const load = () => import(first ?? (flag ? "./value" : second || "../beta/value"));
