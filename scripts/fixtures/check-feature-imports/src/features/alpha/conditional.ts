declare const flag: boolean;
export const load = () => import(flag ? "../beta/value" : "./value");
