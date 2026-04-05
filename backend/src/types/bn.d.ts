declare module "bn.js" {
  class BN {
    constructor(value: number | string | BN, base?: number);
    toNumber(): number;
    toString(base?: number): string;
  }
  export default BN;
}
