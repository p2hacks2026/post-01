declare const flag: boolean;
export const load = () => import(flag ? `../beta/${flag ? "a" : "b"}${flag ? "a" : "b"}${flag ? "a" : "b"}${flag ? "a" : "b"}${flag ? "a" : "b"}${flag ? "a" : "b"}/value.ts` : "../beta/value.ts");
