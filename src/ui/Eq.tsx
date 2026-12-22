/**
 * A relation written as data: `Q = m [S] (θ_m − θ_R)`. Letters are italic, `x_y` or `x_{yz}` a
 * subscript, `{a|b}` a fraction, `[…]` the part that is new or talked about (underlined as well as
 * coloured), `"…"` plain words, a line break a line break,
 * `⟦ ⟧` square brackets of the relation itself.
 */
import { Fragment, type ReactNode } from 'react';

const LETTER = /[A-Za-zͰ-Ͽ]/;

export function Eq({ s }: { s: string }) {
  return <>{parse(s, 0, '').nodes}</>;
}

function parse(s: string, from: number, end: string): { nodes: ReactNode[]; to: number } {
  const out: ReactNode[] = [];
  let i = from;
  const add = (n: ReactNode) => out.push(<Fragment key={out.length}>{n}</Fragment>);
  while (i < s.length && !(end && s[i] === end)) {
    const c = s[i]!;
    if (c === '\n') {
      add(<br />);
      i++;
    } else if (c === '{') {
      const a = parse(s, i + 1, '|');
      const b = parse(s, a.to + 1, '}');
      add(
        <span className="over">
          <span>{a.nodes}</span>
          <span>{b.nodes}</span>
        </span>,
      );
      i = b.to + 1;
    } else if (c === '[') {
      const a = parse(s, i + 1, ']');
      add(<span className="new">{a.nodes}</span>);
      i = a.to + 1;
    } else if (c === '"') {
      const to = s.indexOf('"', i + 1);
      add(<span className="word">{s.slice(i + 1, to)}</span>);
      i = to + 1;
    } else if (c === '_') {
      // a subscript on a bracket: (…)_w
      add(<sub>{s[i + 1]}</sub>);
      i += 2;
    } else if (s.startsWith('sin', i)) {
      add('sin');
      i += 3;
    } else if (LETTER.test(c)) {
      const word = c;
      i++;
      const prime = s[i] === '′' ? '′' : '';
      i += prime.length;
      let sub = '';
      if (s[i] === '_') {
        if (s[i + 1] === '{') {
          const to = s.indexOf('}', i);
          sub = s.slice(i + 2, to);
          i = to + 1;
        } else {
          sub = s[i + 1]!;
          i += 2;
        }
      }
      add(
        <>
          <i>{word}</i>
          {prime}
          {sub && <sub>{sub}</sub>}
        </>,
      );
    } else {
      let to = i + 1;
      while (to < s.length && !/[{[\]|}"\n_]/.test(s[to]!) && !LETTER.test(s[to]!)) to++;
      add(s.slice(i, to).replace(/⟦/g, '[').replace(/⟧/g, ']'));
      i = to;
    }
  }
  return { nodes: out, to: i };
}

/** The relation as plain text (tests, screen readers). */
export function eqText(s: string): string {
  let x = s.replace(/_\{([^}]*)\}/g, '$1');
  // from the innermost fraction outwards
  for (let y = ''; y !== x;) {
    y = x;
    x = x.replace(/\{([^{}|]*)\|([^{}]*)\}/g, '($1)/($2)');
  }
  return x
    .replace(/[[\]_"]/g, '')
    .replace(/⟦/g, '[')
    .replace(/⟧/g, ']')
    .replace(/\n/g, ' ');
}
/** A sentence with symbols in it: `θ_s` is set as the notebook writes it, the rest stays plain. */
export function Say({ s }: { s: string }) {
  return (
    <>
      {s.split(/([A-Za-z\u0370-\u03ff]′?_[A-Za-z0-9\u0370-\u03ff]+)/).map((x, i) => {
        if (i % 2 === 0) return x;
        const [a, b] = x.split('_');
        return (
          <Fragment key={i}>
            <i>{a}</i>
            <sub>{b}</sub>
          </Fragment>
        );
      })}
    </>
  );
}
