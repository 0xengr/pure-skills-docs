export type Theme = 'dark' | 'light';

export const ACCENTS = ['orange', 'green', 'blue'] as const;
export type Accent = (typeof ACCENTS)[number];

export function isAccent(value: string | null): value is Accent {
  return value === 'orange' || value === 'green' || value === 'blue';
}

const STORAGE_KEY = 'theme';
const ACCENT_STORAGE_KEY = 'accent';
const DARK_CLASS = 'dark';
const ACCENT_ATTR = 'data-accent';
const SYSTEM_DARK_QUERY = '(prefers-color-scheme: dark)';

const LABELS: Record<Theme, string> = {
  dark: 'Switch to light theme',
  light: 'Switch to dark theme',
};

type ClassListLike = {
  contains(token: string): boolean;
  toggle(token: string, force?: boolean): boolean;
};

export type ThemeRoot = {
  classList: ClassListLike;
};

export type AccentRoot = {
  getAttribute(name: string): string | null;
  setAttribute(name: string, value: string): void;
};

export type ThemeStorage = {
  setItem(key: string, value: string): void;
};

export type ThemeToggleTarget = {
  setAttribute(name: string, value: string): void;
};

export type AccentToggleTarget = {
  getAttribute(name: string): string | null;
  setAttribute(name: string, value: string): void;
};

export type ThemeControlDeps = {
  root: ThemeRoot;
  storage: ThemeStorage;
  toggles: Iterable<ThemeToggleTarget>;
};

export type AccentControlDeps = {
  root: AccentRoot;
  storage: ThemeStorage;
  toggles: Iterable<AccentToggleTarget>;
};

export type ThemeControl = {
  sync(): void;
  next(): Theme;
  set(theme: Theme): void;
};

export type AccentControl = {
  current(): Accent;
  sync(): void;
  set(accent: Accent): void;
};

function currentTheme(root: ThemeRoot): Theme {
  return root.classList.contains(DARK_CLASS) ? 'dark' : 'light';
}

function currentAccent(root: AccentRoot): Accent {
  const value = root.getAttribute(ACCENT_ATTR);
  return isAccent(value) ? value : 'orange';
}

function syncToggles(toggles: Iterable<ThemeToggleTarget>, theme: Theme): void {
  const label = LABELS[theme];
  for (const toggle of toggles) {
    toggle.setAttribute('aria-pressed', String(theme === 'dark'));
    toggle.setAttribute('aria-label', label);
    toggle.setAttribute('title', label);
  }
}

function syncAccentToggles(
  toggles: Iterable<AccentToggleTarget>,
  accent: Accent,
): void {
  for (const toggle of toggles) {
    const option = toggle.getAttribute('data-accent-option');
    toggle.setAttribute('aria-pressed', String(option === accent));
  }
}

/**
 * Owns runtime theme state: reads the live theme from `html.dark`, applies
 * changes, persists the preference best-effort, and syncs toggle affordances.
 */
export function createThemeControl({
  root,
  storage,
  toggles,
}: ThemeControlDeps): ThemeControl {
  const targets = [...toggles];

  return {
    sync() {
      syncToggles(targets, currentTheme(root));
    },
    next() {
      return currentTheme(root) === 'dark' ? 'light' : 'dark';
    },
    set(theme) {
      root.classList.toggle(DARK_CLASS, theme === 'dark');
      try {
        storage.setItem(STORAGE_KEY, theme);
      } catch {
        /* storage might be unavailable */
      }
      syncToggles(targets, theme);
    },
  };
}

/**
 * Owns the accent theme state: reads `html[data-accent]`, applies changes,
 * persists the choice best-effort, and syncs accent toggle affordances.
 */
export function createAccentControl({
  root,
  storage,
  toggles,
}: AccentControlDeps): AccentControl {
  const targets = [...toggles];

  return {
    current() {
      return currentAccent(root);
    },
    sync() {
      syncAccentToggles(targets, currentAccent(root));
    },
    set(accent) {
      root.setAttribute(ACCENT_ATTR, accent);
      try {
        storage.setItem(ACCENT_STORAGE_KEY, accent);
      } catch {
        /* storage might be unavailable */
      }
      syncAccentToggles(targets, accent);
    },
  };
}

function scriptString(value: string): string {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

/**
 * Generates the synchronous pre-paint script injected into the document head.
 * Only exact stored color-scheme values count; otherwise the system color
 * scheme decides. Missing or invalid accents fall back to orange.
 */
export function buildThemeBootScript(): string {
  return `(function () {
  var stored = null;
  var accent = null;
  try {
    stored = window.localStorage.getItem(${scriptString(STORAGE_KEY)});
    accent = window.localStorage.getItem(${scriptString(ACCENT_STORAGE_KEY)});
  } catch (error) {
    stored = null;
    accent = null;
  }
  var dark;
  if (stored === ${scriptString('dark')} || stored === ${scriptString('light')}) {
    dark = stored === ${scriptString('dark')};
  } else {
    dark = window.matchMedia(${scriptString(SYSTEM_DARK_QUERY)}).matches;
  }
  if (accent !== ${scriptString('orange')} && accent !== ${scriptString('green')} && accent !== ${scriptString('blue')}) {
    accent = ${scriptString('orange')};
  }
  document.documentElement.classList.toggle(${scriptString(DARK_CLASS)}, dark);
  document.documentElement.setAttribute(${scriptString(ACCENT_ATTR)}, accent);
})();`;
}
