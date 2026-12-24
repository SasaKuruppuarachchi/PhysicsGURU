/**
 * Practice tells the relation of a step with its second hint (D88), so until then the step's name
 * stands without it. Formulas are the same in every language, so this works on the shown text.
 */

/** "R = 100 G" → "R"; "Mass of water (m₂ − m₁)" → "Mass of water"; "E = C/G (in V)" → "E (in V)". */
export function bareLabel(label: string): string {
  // "name = relation" or "name: relation", with what follows in words ("(in V)", "for that column")
  const eq = topLevel(label, ' = ');
  const colon = topLevel(label, ': (');
  if (eq < 0 && colon < 0)
    // a bracket with only a sum, a difference, a product or a quotient in it
    return label.replace(/\s+\((?![^()]*[a-z\u0D80-\u0DFF]{3})[^()]*[−÷×·+/][^()]*\)$/i, '');
  const at = eq < 0 ? colon : eq;
  const remark = /\s\((?![^()]*[−÷×·+/])[^()]*\)$/.exec(label.slice(at))?.[0] ?? '';
  return label.slice(0, at) + remark;
}

function topLevel(s: string, what: string): number {
  let depth = 0;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '(') depth++;
    else if (s[i] === ')') depth--;
    else if (depth === 0 && s.startsWith(what, i)) return i;
  }
  return -1;
}

/**
 * The reason for a wrong step without its opening ("Step 3 is wrong:", "Check h:", "1/u is not
 * right:"), as the second hint.
 */
export function relationOf(why: string): string {
  const s = why.replace(
    /^(Check [^:]+|Step \S+( is wrong)?|[^:]+ is not right|පියවර \S+( වැරදියි| නැවත බලන්න)?|\S+ වන පියවර( වැරදියි)?|[^:]+ (නැවත බලන්න|පරීක්ෂා කරන්න|නිවැරදි නැත)):\s*/u,
    '',
  );
  // a word starts with a capital, a symbol (r, s_l, γV) stays as it is
  return /^[a-z]{3}/.test(s) ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}
