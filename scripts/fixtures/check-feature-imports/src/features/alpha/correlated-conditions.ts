declare const flag: boolean;
export const load = () => import((flag ? "../" : "./") + (flag ? "alpha/value.ts" : "beta/value.ts"));
