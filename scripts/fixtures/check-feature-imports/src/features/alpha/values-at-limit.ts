declare const flag: boolean;
export const load = () => import(`../beta/${flag ? "a" : "b"}${flag ? "a" : "b"}${flag ? "a" : "b"}${flag ? "a" : "b"}${flag ? "a" : "b"}${flag ? "a" : "b"}/value.ts`);
