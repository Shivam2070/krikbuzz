export function resultText(b) {
  if (b.wicket) return 'WICKET';
  if (b.extraType) return b.extraType;
  return ['no run', 'one run', 'two runs', 'three runs', 'FOUR', '', 'SIX'][b.runs];
}

export const templateLine = (b) => `${b.bowler} to ${b.batter}: ${resultText(b)}.`;