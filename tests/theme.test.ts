import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import {
  buildThemeBootScript,
  createAccentControl,
  createThemeControl,
} from '../src/lib/theme.ts';

type BootEnv = {
  stored?: string | null;
  storedAccent?: string | null;
  readThrows?: boolean;
  prefersDark: boolean;
  initiallyDark?: boolean;
};

function runBootScript(env: BootEnv): { dark: boolean; accent: string | null } {
  let isDark = env.initiallyDark ?? false;
  const attributes = new Map<string, string>();
  const window = {
    localStorage: {
      getItem(key: string) {
        if (env.readThrows) throw new Error('storage unavailable');
        if (key === 'theme') return env.stored ?? null;
        if (key === 'accent') return env.storedAccent ?? null;
        throw new Error(`unexpected key: ${key}`);
      },
    },
    matchMedia(query: string) {
      assert.equal(query, '(prefers-color-scheme: dark)');
      return { matches: env.prefersDark };
    },
  };
  const document = {
    documentElement: {
      classList: {
        toggle(token: string, force?: boolean) {
          assert.equal(token, 'dark');
          isDark = Boolean(force);
          return isDark;
        },
      },
      setAttribute(name: string, value: string) {
        attributes.set(name, value);
      },
      getAttribute(name: string) {
        return attributes.get(name) ?? null;
      },
    },
  };

  runInNewContext(buildThemeBootScript(), { window, document });
  return { dark: isDark, accent: attributes.get('data-accent') ?? null };
}

function makeRoot(initiallyDark = false) {
  const classes = new Set<string>(initiallyDark ? ['dark'] : []);
  return {
    classes,
    classList: {
      contains(token: string) {
        return classes.has(token);
      },
      toggle(token: string, force?: boolean) {
        const shouldAdd = force ?? !classes.has(token);
        if (shouldAdd) classes.add(token);
        else classes.delete(token);
        return shouldAdd;
      },
    },
  };
}

function makeToggle() {
  const attributes = new Map<string, string>();
  return {
    attributes,
    setAttribute(name: string, value: string) {
      attributes.set(name, value);
    },
  };
}

function makeStorage(shouldThrow = false) {
  const entries = new Map<string, string>();
  return {
    entries,
    storage: {
      setItem(key: string, value: string) {
        if (shouldThrow) throw new Error('storage unavailable');
        entries.set(key, value);
      },
    },
  };
}

test('boot: a valid stored preference wins over the system color scheme', () => {
  assert.equal(runBootScript({ stored: 'dark', prefersDark: false }).dark, true);
  assert.equal(runBootScript({ stored: 'light', prefersDark: true }).dark, false);
});

test('boot: missing or invalid storage falls back to the system color scheme', () => {
  for (const stored of [null, undefined, '', 'system', 'DARK', 'anything']) {
    assert.equal(runBootScript({ stored, prefersDark: true }).dark, true);
    assert.equal(runBootScript({ stored, prefersDark: false }).dark, false);
  }
});

test('boot: unreadable storage falls back to the system color scheme', () => {
  assert.equal(runBootScript({ readThrows: true, prefersDark: true }).dark, true);
  assert.equal(runBootScript({ readThrows: true, prefersDark: false }).dark, false);
});

test('boot: resolves an existing dark class to light when appropriate', () => {
  assert.equal(
    runBootScript({ stored: 'light', prefersDark: false, initiallyDark: true }).dark,
    false,
  );
  assert.equal(
    runBootScript({ stored: 'dark', prefersDark: true, initiallyDark: true }).dark,
    true,
  );
});

test('boot: valid stored accent applies independently of color mode', () => {
  for (const accent of ['orange', 'green', 'blue']) {
    const state = runBootScript({
      stored: 'dark',
      storedAccent: accent,
      prefersDark: false,
    });
    assert.equal(state.dark, true);
    assert.equal(state.accent, accent);
  }
});

test('boot: missing or invalid stored accent falls back to orange', () => {
  for (const storedAccent of [null, undefined, '', 'purple', 'GREEN', 'anything']) {
    assert.equal(
      runBootScript({ storedAccent, prefersDark: false }).accent,
      'orange',
    );
  }
});

test('boot: unreadable storage leaves the accent at orange', () => {
  const state = runBootScript({
    readThrows: true,
    storedAccent: 'green',
    prefersDark: true,
  });
  assert.equal(state.dark, true);
  assert.equal(state.accent, 'orange');
});

test('control: reads the live theme from html.dark', () => {
  const root = makeRoot(true);
  const lightRoot = makeRoot(false);
  const { storage } = makeStorage();

  assert.equal(createThemeControl({ root, storage, toggles: [] }).next(), 'light');
  assert.equal(createThemeControl({ root: lightRoot, storage, toggles: [] }).next(), 'dark');
});

test('control: sync reflects the current theme on all toggles', () => {
  const first = makeToggle();
  const second = makeToggle();
  const { storage } = makeStorage();

  createThemeControl({ root: makeRoot(true), storage, toggles: [first, second] }).sync();

  for (const toggle of [first, second]) {
    assert.equal(toggle.attributes.get('aria-pressed'), 'true');
    assert.equal(toggle.attributes.get('aria-label'), 'Switch to light theme');
    assert.equal(toggle.attributes.get('title'), 'Switch to light theme');
  }
});

test('control: set applies the class, persists the preference, and updates toggles', () => {
  const root = makeRoot(false);
  const toggle = makeToggle();
  const { storage, entries } = makeStorage();
  const control = createThemeControl({ root, storage, toggles: [toggle] });

  control.set('dark');
  assert.equal(root.classes.has('dark'), true);
  assert.equal(entries.get('theme'), 'dark');
  assert.equal(toggle.attributes.get('aria-pressed'), 'true');
  assert.equal(toggle.attributes.get('aria-label'), 'Switch to light theme');

  control.set('light');
  assert.equal(root.classes.has('dark'), false);
  assert.equal(entries.get('theme'), 'light');
  assert.equal(toggle.attributes.get('aria-pressed'), 'false');
  assert.equal(toggle.attributes.get('aria-label'), 'Switch to dark theme');
});

test('control: next returns the opposite of the live theme', () => {
  const root = makeRoot(false);
  const { storage } = makeStorage();
  const control = createThemeControl({ root, storage, toggles: [] });

  assert.equal(control.next(), 'dark');
  control.set('dark');
  assert.equal(control.next(), 'light');
});

test('control: storage failures do not block applying the theme', () => {
  const root = makeRoot(false);
  const toggle = makeToggle();
  const { storage } = makeStorage(true);
  const control = createThemeControl({ root, storage, toggles: [toggle] });

  control.set('dark');
  assert.equal(root.classes.has('dark'), true);
  assert.equal(toggle.attributes.get('aria-pressed'), 'true');
  assert.equal(toggle.attributes.get('aria-label'), 'Switch to light theme');
});

function makeAccentRoot(initial?: string) {
  const attributes = new Map<string, string>();
  if (initial !== undefined) attributes.set('data-accent', initial);
  return {
    attributes,
    getAttribute(name: string) {
      return attributes.get(name) ?? null;
    },
    setAttribute(name: string, value: string) {
      attributes.set(name, value);
    },
  };
}

function makeAccentToggle(accent: string) {
  const attributes = new Map<string, string>([
    ['data-accent-option', accent],
  ]);
  return {
    attributes,
    getAttribute(name: string) {
      return attributes.get(name) ?? null;
    },
    setAttribute(name: string, value: string) {
      attributes.set(name, value);
    },
  };
}

test('accent: reads the live accent and defaults missing or invalid values to orange', () => {
  const { storage } = makeStorage();
  assert.equal(
    createAccentControl({
      root: makeAccentRoot('green'),
      storage,
      toggles: [],
    }).current(),
    'green',
  );
  assert.equal(
    createAccentControl({ root: makeAccentRoot(), storage, toggles: [] }).current(),
    'orange',
  );
  assert.equal(
    createAccentControl({ root: makeAccentRoot('purple'), storage, toggles: [] }).current(),
    'orange',
  );
});

test('accent: sync marks only the current accent toggle as pressed', () => {
  const orange = makeAccentToggle('orange');
  const green = makeAccentToggle('green');
  const blue = makeAccentToggle('blue');
  const { storage } = makeStorage();

  createAccentControl({
    root: makeAccentRoot('green'),
    storage,
    toggles: [orange, green, blue],
  }).sync();

  assert.equal(orange.attributes.get('aria-pressed'), 'false');
  assert.equal(green.attributes.get('aria-pressed'), 'true');
  assert.equal(blue.attributes.get('aria-pressed'), 'false');
});

test('accent: set applies the attribute, persists the accent, and updates toggles', () => {
  const root = makeAccentRoot('orange');
  const orange = makeAccentToggle('orange');
  const green = makeAccentToggle('green');
  const blue = makeAccentToggle('blue');
  const { storage, entries } = makeStorage();
  const control = createAccentControl({
    root,
    storage,
    toggles: [orange, green, blue],
  });

  control.set('blue');
  assert.equal(root.attributes.get('data-accent'), 'blue');
  assert.equal(entries.get('accent'), 'blue');
  assert.equal(orange.attributes.get('aria-pressed'), 'false');
  assert.equal(green.attributes.get('aria-pressed'), 'false');
  assert.equal(blue.attributes.get('aria-pressed'), 'true');

  control.set('green');
  assert.equal(root.attributes.get('data-accent'), 'green');
  assert.equal(entries.get('accent'), 'green');
  assert.equal(green.attributes.get('aria-pressed'), 'true');
  assert.equal(blue.attributes.get('aria-pressed'), 'false');
});

test('accent: storage failures do not block applying the accent', () => {
  const root = makeAccentRoot('orange');
  const green = makeAccentToggle('green');
  const { storage } = makeStorage(true);
  const control = createAccentControl({
    root,
    storage,
    toggles: [green],
  });

  control.set('green');
  assert.equal(root.attributes.get('data-accent'), 'green');
  assert.equal(green.attributes.get('aria-pressed'), 'true');
});
