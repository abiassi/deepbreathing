'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BREATH_RECIPES,
  BreathingPhase,
  DEFAULT_BREATH_LOOK,
  ModeName,
  type BreathLook,
  type BreathRecipe,
  type BreathSimTuning,
} from '@resonance/domain';

interface Slider<K extends string> {
  key: K;
  label: string;
  hint: string;
  min: number;
  max: number;
  step: number;
}

type LookSlider = Slider<keyof BreathLook>;
type RecipeSlider = Slider<keyof BreathRecipe>;

const PARTICLES: LookSlider[] = [
  { key: 'amount', label: 'Amount', hint: 'How many particles', min: 0.1, max: 2.5, step: 0.05 },
  { key: 'size', label: 'Size', hint: 'Average dot size', min: 0.4, max: 4, step: 0.05 },
  { key: 'sizeVariety', label: 'Size variety', hint: '0 makes every dot the same size', min: 0, max: 1.5, step: 0.05 },
  { key: 'opacity', label: 'Opacity', hint: 'Shared by every particle', min: 0.1, max: 1, step: 0.02 },
  { key: 'lightness', label: 'Lightness', hint: 'Lifts the one shared colour towards white (dark theme)', min: 0, max: 0.8, step: 0.02 },
  { key: 'tailLength', label: 'Tail length', hint: '0 is dots only', min: 0, max: 12, step: 1 },
  { key: 'tailStrength', label: 'Tail strength', hint: 'How visible the tails are', min: 0, max: 1, step: 0.02 },
];

const WIND: LookSlider[] = [
  { key: 'loose', label: 'Loose paths', hint: '0 is straight lines in and out. Higher bends and staggers each path', min: 0, max: 1.5, step: 0.05 },
  { key: 'winds', label: 'Separate winds', hint: '1 moves everything together. More winds cross through each other', min: 1, max: 12, step: 1 },
  { key: 'wander', label: 'Own wander', hint: 'Each particle strays on its own path', min: 0, max: 2, step: 0.05 },
  { key: 'counterSpin', label: 'Counter swirl', hint: 'Share of particles that swirl the other way', min: 0, max: 0.5, step: 0.02 },
  { key: 'swirl', label: 'Swirl', hint: '0 leaves only in and out', min: 0, max: 2, step: 0.05 },
  { key: 'wind', label: 'Wind strength', hint: 'How hard the air pushes', min: 0, max: 3, step: 0.05 },
  { key: 'weight', label: 'Weight', hint: 'Heavy particles react late and overshoot', min: 0.3, max: 4, step: 0.05 },
  { key: 'change', label: 'Wind change', hint: 'How quickly the currents reshape', min: 0, max: 5, step: 0.05 },
];

const BREATH: RecipeSlider[] = [
  { key: 'gap', label: 'Space around orb', hint: 'How close the dots come when the lungs are full', min: 1.08, max: 2, step: 0.02 },
  { key: 'reach', label: 'Past the edge', hint: 'How far dots may leave the screen before coming back', min: 0, max: 1, step: 0.02 },
  { key: 'pull', label: 'Inhale pull', hint: 'Draw towards the orb', min: 0, max: 2.5, step: 0.05 },
  { key: 'push', label: 'Exhale push', hint: 'Release away from the orb', min: 0, max: 2.5, step: 0.05 },
  { key: 'spinIn', label: 'Inhale swirl', hint: 'Turn while breathing in', min: -1.5, max: 1.5, step: 0.02 },
  { key: 'spinHold', label: 'Hold swirl', hint: 'Turn while holding', min: -1.5, max: 1.5, step: 0.02 },
  { key: 'spinOut', label: 'Exhale swirl', hint: 'Turn while breathing out', min: -1.5, max: 1.5, step: 0.02 },
  { key: 'airIn', label: 'Inhale turbulence', hint: 'Wind during the inhale', min: 0, max: 1.5, step: 0.02 },
  { key: 'airHold', label: 'Hold turbulence', hint: 'Wind during the full hold', min: 0, max: 1.5, step: 0.02 },
  { key: 'airOut', label: 'Exhale turbulence', hint: 'Wind during the exhale', min: 0, max: 1.5, step: 0.02 },
  { key: 'airRest', label: 'Rest turbulence', hint: 'Wind during the empty hold and before starting', min: 0, max: 1.5, step: 0.02 },
  { key: 'eddy', label: 'Current size', hint: 'Low is long sweeping currents, high is small eddies', min: 0.15, max: 3, step: 0.05 },
  { key: 'silk', label: 'Veils', hint: 'How much particles gather into threads', min: 0, max: 1.5, step: 0.02 },
  { key: 'liftIn', label: 'Inhale rise / fall', hint: 'Left rises, right falls', min: -1.2, max: 1.2, step: 0.02 },
  { key: 'liftOut', label: 'Exhale rise / fall', hint: 'Left rises, right falls', min: -1.2, max: 1.2, step: 0.02 },
  { key: 'tide', label: 'Sideways swell', hint: 'Slow ocean movement', min: 0, max: 2, step: 0.05 },
  { key: 'attack', label: 'Snappiness', hint: 'How fast particles react to a new phase', min: 0.5, max: 20, step: 0.5 },
];

const STARTS: { name: string; look: Partial<BreathLook> }[] = [
  { name: 'Follow dots', look: {} },
  { name: 'Straight', look: { loose: 0 } },
  { name: 'Fading dots', look: { keep: 0 } },
];

interface Settings {
  look: BreathLook;
  recipes: Partial<Record<ModeName, BreathRecipe>>;
}

const STORE = 'particle-console-4';
const EARLIER_STORE = 'particle-console-3';
const FAVOURITES = 'particle-console-favourites';
const defaults = (): Settings => ({ look: { ...DEFAULT_BREATH_LOOK }, recipes: {} });

/** Looks saved before loose paths existed keep the straight paths they were saved with. */
const fromBefore = (look?: Partial<BreathLook>): BreathLook => ({ ...DEFAULT_BREATH_LOOK, loose: 0, keep: 0, ...look });

/** Settings saved before a control existed take that mode's own value for it. */
const complete = (saved: Settings['recipes'] = {}): Settings['recipes'] => {
  const recipes: Settings['recipes'] = {};
  for (const name of Object.values(ModeName)) {
    if (saved[name]) recipes[name] = { ...BREATH_RECIPES[name], ...saved[name] };
  }
  return recipes;
};

const load = <T,>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const save = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // The console still works for this visit without storage.
  }
};

const shuffleOne = ({ min, max, step }: { min: number; max: number; step: number }, value: number, amount: number) => {
  const next = value + (Math.random() * 2 - 1) * (max - min) * amount;
  return Number((Math.round(Math.min(max, Math.max(min, next)) / step) * step).toFixed(3));
};

const buttonClass = 'rounded-md border border-foreground/20 px-2 py-1.5 text-xs hover:bg-foreground/10 focus-visible:outline focus-visible:outline-2';

function Row({ slider, value, onStart, onChange }: {
  slider: Slider<string>; value: number; onStart: () => void; onChange: (value: number) => void;
}) {
  return (
    <label className="block py-1" title={slider.hint}>
      <span className="flex justify-between text-xs">
        <span>{slider.label}</span>
        <span className="tabular-nums opacity-70">{Number(value.toFixed(2))}</span>
      </span>
      <input
        type="range" aria-label={slider.label} className="block h-5 w-full cursor-pointer accent-current"
        min={slider.min} max={slider.max} step={slider.step} value={value}
        onPointerDown={onStart} onKeyDown={onStart}
        onChange={event => onChange(Number(event.target.value))}
      />
    </label>
  );
}

/** Local review tool for finding the particle look. Never shown on the live site. */
export default function ParticleConsole({ mode, phase, tuningRef, onMode }: {
  mode: ModeName;
  phase: BreathingPhase;
  tuningRef: React.MutableRefObject<BreathSimTuning | null>;
  onMode: (mode: ModeName) => void;
}) {
  const [settings, setSettings] = useState<Settings>(() => {
    const stored = load<Partial<Settings>>(STORE, {});
    // ?look=follow opens the proposed look whatever was used last.
    if (new URLSearchParams(window.location.search).get('look') === 'follow') return defaults();
    return { look: { ...DEFAULT_BREATH_LOOK, ...stored.look }, recipes: complete(stored.recipes) };
  });
  const [favourites, setFavourites] = useState<Settings[]>(() =>
    load<Settings[]>(FAVOURITES, []).map(f => ({ look: fromBefore(f.look), recipes: complete(f.recipes) })));
  const [earlier] = useState(() => load<Partial<Settings> | null>(EARLIER_STORE, null));
  const [open, setOpen] = useState(() => window.innerWidth >= 768);
  const [note, setNote] = useState('');
  const history = useRef<Settings[]>([]);
  const recipe = settings.recipes[mode] ?? BREATH_RECIPES[mode];

  useEffect(() => {
    tuningRef.current = { look: settings.look, recipe };
    save(STORE, settings);
  }, [settings, recipe, tuningRef]);

  useEffect(() => () => { tuningRef.current = null; }, [tuningRef]);

  const remember = useCallback(() => {
    if (history.current.at(-1) !== settings) history.current.push(settings);
    if (history.current.length > 100) history.current.shift();
  }, [settings]);

  const apply = (next: Settings) => { remember(); setSettings(next); };

  const shuffle = () => {
    const look = { ...settings.look };
    const nextRecipe = { ...recipe };
    for (const s of WIND) look[s.key] = shuffleOne(s, look[s.key], 0.22);
    for (const s of PARTICLES) {
      if (s.key === 'size' || s.key === 'sizeVariety' || s.key === 'tailLength') look[s.key] = shuffleOne(s, look[s.key], 0.15);
    }
    for (const s of BREATH) nextRecipe[s.key] = shuffleOne(s, nextRecipe[s.key], 0.12);
    apply({ look, recipes: { ...settings.recipes, [mode]: nextRecipe } });
  };

  const isStart = (start: Partial<BreathLook>) => {
    const look = { ...DEFAULT_BREATH_LOOK, ...start };
    return [...WIND, ...PARTICLES].every(({ key }) => look[key] === settings.look[key]) && look.keep === settings.look.keep;
  };

  const undo = () => {
    const previous = history.current.pop();
    if (previous) setSettings(previous);
  };

  const store = (next: Settings[]) => { setFavourites(next); save(FAVOURITES, next); };

  const copy = async () => {
    const text = JSON.stringify({ mode, look: settings.look, recipes: { ...settings.recipes, [mode]: recipe } }, null, 2);
    try {
      await navigator.clipboard.writeText(text);
      setNote('Copied. Paste it in the chat.');
    } catch {
      setNote('The browser blocked copying.');
    }
    window.setTimeout(() => setNote(''), 3000);
  };

  const setLook = (key: keyof BreathLook, value: number) =>
    setSettings(s => ({ ...s, look: { ...s.look, [key]: value } }));
  const setRecipe = (key: keyof BreathRecipe, value: number) =>
    setSettings(s => ({ ...s, recipes: { ...s.recipes, [mode]: { ...(s.recipes[mode] ?? BREATH_RECIPES[mode]), [key]: value } } }));

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)}
        className="fixed bottom-4 right-4 z-40 rounded-full border border-foreground/20 bg-background px-4 py-2 text-sm text-foreground">
        Particle console
      </button>
    );
  }

  return (
    <aside
      aria-label="Particle console"
      onKeyDown={event => event.stopPropagation()}
      className="fixed inset-x-2 bottom-2 z-40 flex max-h-[42vh] flex-col rounded-xl border border-foreground/15 bg-background/95 text-foreground md:inset-x-auto md:bottom-4 md:right-4 md:top-20 md:max-h-none md:w-72"
    >
      <div className="space-y-2 border-b border-foreground/15 p-3">
        <div className="flex items-center gap-2">
          <select aria-label="Breathing mode" value={mode}
            onChange={event => {
              const next = Object.values(ModeName).find(name => name === event.target.value);
              if (next) onMode(next);
            }}
            className="min-w-0 flex-1 rounded-md border border-foreground/20 bg-background px-2 py-1.5 text-sm">
            {Object.values(ModeName).map(name => <option key={name}>{name}</option>)}
          </select>
          <button type="button" className={buttonClass} onClick={() => setOpen(false)}>Hide</button>
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          <button type="button" className={buttonClass} onClick={shuffle}>Shuffle</button>
          <button type="button" className={buttonClass} onClick={undo}>Undo</button>
          <button type="button" className={buttonClass} onClick={() => apply(defaults())}>Reset</button>
          <button type="button" className={buttonClass} onClick={copy}>Copy</button>
        </div>
        <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Starting looks">
          {STARTS.map(start => (
            <button key={start.name} type="button" aria-pressed={isStart(start.look)}
              className={`${buttonClass} aria-pressed:border-foreground aria-pressed:font-semibold`}
              onClick={() => apply({ ...settings, look: { ...DEFAULT_BREATH_LOOK, ...start.look } })}>
              {start.name}
            </button>
          ))}
          {earlier?.look && (
            <button type="button" className={buttonClass}
              onClick={() => apply({ look: fromBefore(earlier.look), recipes: complete(earlier.recipes) })}>
              My last
            </button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" className={buttonClass}
            onClick={() => store([...favourites, { ...settings, recipes: { ...settings.recipes, [mode]: recipe } }])}>
            Save look
          </button>
          {favourites.map((favourite, index) => (
            <span key={index} className="flex">
              <button type="button" className={`${buttonClass} rounded-r-none`} aria-label={`Load look ${index + 1}`}
                onClick={() => apply(favourite)}>{index + 1}</button>
              <button type="button" className={`${buttonClass} rounded-l-none border-l-0 opacity-60`} aria-label={`Delete look ${index + 1}`}
                onClick={() => store(favourites.filter((_, at) => at !== index))}>×</button>
            </span>
          ))}
        </div>
        <p role="status" className="text-xs opacity-70">{note || `Now: ${phase}`}</p>
      </div>
      <div className="overflow-y-auto overscroll-contain px-3 pb-3">
        <details open>
          <summary className="cursor-pointer py-2 text-sm font-semibold">Breath, this mode only</summary>
          {BREATH.map(s => <Row key={s.key} slider={s} value={recipe[s.key]} onStart={remember} onChange={v => setRecipe(s.key, v)} />)}
        </details>
        <details open>
          <summary className="cursor-pointer py-2 text-sm font-semibold">Movement, all modes</summary>
          {WIND.map(s => <Row key={s.key} slider={s} value={settings.look[s.key]} onStart={remember} onChange={v => setLook(s.key, v)} />)}
        </details>
        <details open>
          <summary className="cursor-pointer py-2 text-sm font-semibold">Particles, all modes</summary>
          {PARTICLES.map(s => <Row key={s.key} slider={s} value={settings.look[s.key]} onStart={remember} onChange={v => setLook(s.key, v)} />)}
        </details>
      </div>
    </aside>
  );
}
