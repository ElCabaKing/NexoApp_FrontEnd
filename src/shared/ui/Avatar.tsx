// The prototype's character colours, used here as neutral backgrounds.
const COLORS = ['#a9b8ff', '#ffc9a3', '#9fe0ee', '#b9a2e8', '#ffb8d4', '#ffdf8a', '#8fb0ff'];

export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return letters.map((word) => [...word][0].toUpperCase()).join('');
}

export function Avatar({ name, id }: { name: string; id: string }) {
  const hash = [...id].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return (
    <span className="ava" style={{ background: COLORS[hash % COLORS.length] }} aria-hidden="true">
      {initials(name)}
    </span>
  );
}
