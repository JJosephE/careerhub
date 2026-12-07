import { createContext, useContext, useEffect, useState } from 'react';
import { getTheme, setTheme } from '../services/storageService';

// Determine the initial theme synchronously so the DOM class is applied
// before the first render, preventing a flash of the wrong theme.
function resolveInitialTheme() {
  const stored = getTheme();
  if (stored === 'dark' || stored === 'light') return stored;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

const initialTheme = resolveInitialTheme();

// Apply the dark class immediately (outside React) so the HTML element has
// the correct class before any component mounts (requirement 9.2 / 9.3).
if (initialTheme === 'dark') {
  document.documentElement.classList.add('dark');
} else {
  document.documentElement.classList.remove('dark');
}

export const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(initialTheme);

  // Keep the dark class in sync with state on every theme change (req 9.2, 9.3).
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  // Flip between light and dark and persist the new value (req 9.4).
  function toggleTheme() {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    setThemeState(newTheme);
    setTheme(newTheme);
  }

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

// Convenience hook so consumers don't need to import ThemeContext directly.
export function useTheme() {
  return useContext(ThemeContext);
}
