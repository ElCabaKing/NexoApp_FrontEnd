interface Props {
  crown?: boolean;
  sad?: boolean;
  className?: string;
}

/** The group's cat, as drawn in the approved prototype, or crying. */
export function Goyo({ crown = true, sad = false, className }: Props) {
  return (
    <svg
      className={className}
      viewBox="0 0 320 300"
      role="img"
      aria-label={sad ? 'GOYO, un gato naranja, triste' : 'GOYO, un gato naranja sentado'}
    >
      <path d="M244 284q66 4 58-54-6-38-34-26-18 10-2 24 14 18-22 24z" fill="#d9701e" />
      <path d="M76 300q-14-134 84-134t84 134z" fill="#f28a2e" />
      <path d="M176 168q78 12 68 132h-52q20-70-16-132z" fill="#d9701e" />
      <path d="M118 300q-8-86 42-86t42 86z" fill="#fff0dc" />
      <path
        d="M84 238l26 6M80 262l28 3M236 238l-24 6M240 262l-26 3"
        stroke="#a94a14"
        strokeWidth="9"
        strokeLinecap="round"
      />
      <ellipse cx="128" cy="288" rx="27" ry="14" fill="#fff0dc" />
      <ellipse cx="192" cy="288" rx="27" ry="14" fill="#fff0dc" />
      <path d="M119 284v10m14-10v10m54-10v10m14-10v10" stroke="#c98a5a" strokeWidth="3" />
      {sad ? <DroopingEars /> : <Ears />}
      <ellipse cx="160" cy="118" rx="94" ry="74" fill="#f28a2e" />
      <path d="M206 54q48 22 48 64 0 60-76 73 74-52 28-137z" fill="#d9701e" />
      <path
        d="M160 48v30M136 51l6 24M184 51l-6 24M70 112l25 4M72 134l23-1M250 112l-25 4M248 134l-23-1"
        stroke="#a94a14"
        strokeWidth="9"
        strokeLinecap="round"
      />
      <ellipse cx="160" cy="150" rx="40" ry="28" fill="#fff0dc" />
      {sad ? <CryingEyes /> : <Eyes />}
      <path d="M149 134h22l-11 12z" fill="#c4326a" />
      <path
        d={sad ? 'M142 164q18-18 36 0' : 'M140 154q12 10 20-6 8 16 20 6'}
        fill="none"
        stroke="#1b1730"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path
        d="M112 146 52 138M112 156l-58 8M208 146l60-8M208 156l58 8"
        stroke="#fff"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path d="M104 184q56 26 112 0v13q-56 25-112 0z" fill="#2340d9" />
      <circle cx="160" cy="214" r="15" fill="#ffdf3d" />
      <path d="M160 199a15 15 0 0 1 0 30z" fill="#e3b400" />
      {crown && (
        <>
          <path d="m126 50-7-42 24 19L160 1l17 26 24-19-7 42q-34-11-68 0z" fill="#ffdf3d" />
          <path d="m177 27 24-19-7 42q-12-4-25-5z" fill="#e3b400" />
        </>
      )}
    </svg>
  );
}

const Ears = () => (
  <>
    <path d="M72 104 70 24q0-9 9-5l53 33h56l53-33q9-4 9 5l-2 80z" fill="#f28a2e" />
    <path d="m86 72-2-30 28 18zm148 0 2-30-28 18z" fill="#ffb8d4" />
  </>
);

const DroopingEars = () => (
  <>
    <path d="M124 48 30 68q-10 3-4 11l48 50zM196 48l94 20q10 3 4 11l-48 50z" fill="#f28a2e" />
    <path d="M98 70 54 74l24 28zM222 70l44 4-24 28z" fill="#e0709c" />
  </>
);

const Eyes = () => (
  <>
    <ellipse cx="122" cy="114" rx="19" ry="21" fill="#d8f060" />
    <ellipse cx="198" cy="114" rx="19" ry="21" fill="#d8f060" />
    <ellipse cx="122" cy="114" rx="7" ry="18" />
    <ellipse cx="198" cy="114" rx="7" ry="18" />
    <circle cx="127" cy="105" r="5" fill="#fff" />
    <circle cx="203" cy="105" r="5" fill="#fff" />
  </>
);

const CryingEyes = () => (
  <>
    <ellipse cx="122" cy="116" rx="19" ry="21" fill="#d8f060" />
    <ellipse cx="198" cy="116" rx="19" ry="21" fill="#d8f060" />
    <ellipse cx="124" cy="122" rx="12" ry="14" />
    <ellipse cx="196" cy="122" rx="12" ry="14" />
    <circle cx="129" cy="117" r="5" fill="#fff" />
    <circle cx="201" cy="117" r="5" fill="#fff" />
    <path d="M100 112q6-22 44-24v-6h-48zM220 112q-6-22-44-24v-6h48z" fill="#f28a2e" />
    <path
      d="M102 106q12-12 38-18M218 106q-12-12-38-18"
      fill="none"
      stroke="#a94a14"
      strokeWidth="6"
      strokeLinecap="round"
    />
    <path
      d="M112 138q-11 17-11 25a11 11 0 0 0 22 0q0-8-11-25zM208 138q-11 17-11 25a11 11 0 0 0 22 0q0-8-11-25z"
      fill="#6cc4ff"
    />
  </>
);
