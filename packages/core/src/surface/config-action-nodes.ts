import type { FieldNode } from './field-node.ts';

const values: FieldNode = {
  optional: false,
  access: 'read-write',
  kind: 'json',
  schema: { type: 'object' },
  input: { type: 'object' },
  output: { type: 'object' },
};

function shapeOf(fields: Readonly<Record<string, FieldNode>>): FieldNode {
  return { optional: false, access: 'read-write', kind: 'shape', fields };
}

/**
 * The input and output nodes of `<module>.config.get` (no input, the configuration as `values`) and
 * `<module>.config.set` (the members to set as `values`, the names it changed as `fields`), G10.
 */
export function configNodes(kind: 'configGet' | 'configSet'): {
  readonly input: FieldNode;
  readonly output: FieldNode;
} {
  if (kind === 'configGet') return { input: shapeOf({}), output: shapeOf({ values }) };
  return {
    input: shapeOf({ values }),
    output: shapeOf({
      fields: {
        optional: false,
        access: 'read-write',
        kind: 'list',
        item: { optional: false, access: 'read-write', kind: 'string' },
      },
    }),
  };
}
