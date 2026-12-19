// What every kit entry file shares: the entry/example builders and the common props.

import { Card } from '@/shared/ui/atoms/Card';

export const COLORS = [
  'brand',
  'brand-surface',
  'surface',
  'surface-sunken',
  'text',
  'text-muted',
  'border',
  'success',
  'warning',
  'danger',
];

export const SPACES = [1, 2, 3, 4, 5, 6];

export const CLASSNAME = ['className', 'string', "''", 'Extra class on the root element.'];

export const CHILDREN = ['children', 'node', '', 'Content.'];

export const entry = (slug, name, group, layer, use, examples, props) => ({
  slug,
  name,
  group,
  use,
  examples,
  props,
  from: layer && `import { ${name} } from '@/shared/ui/${layer}/${name}';`,
});

export const example = (title, Demo, code) => ({ title, Demo, code });

export const lines = (label, count) =>
  Array.from({ length: count }, (_, i) => (
    <Card key={i} quiet>
      {label} {i + 1}
    </Card>
  ));
