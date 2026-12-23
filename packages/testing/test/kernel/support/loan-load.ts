/** A load request of the loans module, which the library commands of the fixture cannot see. */
export const loanLoad = {
  kind: 'load',
  module: 'loans',
  entity: 'loan',
  op: 'count',
  args: [],
  view: 'module',
  forUpdate: false,
  *[Symbol.iterator](): Generator<unknown, unknown, unknown> {
    return yield this;
  },
};
