let atTop = false;

export function revealNextAtTop() {
  atTop = true;
}

export function takeRevealAtTop() {
  const value = atTop;
  atTop = false;
  return value;
}
