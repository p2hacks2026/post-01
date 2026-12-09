declare const flag: boolean;
declare const name: string;
export const load = () => import("../" + (flag ? "beta" : "alpha") + "/value.ts");
