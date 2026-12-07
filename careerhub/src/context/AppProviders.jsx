import { ThemeProvider } from './ThemeContext';
import { ProfileProvider } from './ProfileContext';
import { JobDataProvider } from './JobDataContext';
import { BookmarkProvider } from './BookmarkContext';
import { AppStatusProvider } from './AppStatusContext';

/**
 * Composes all context providers in the correct nesting order.
 *
 * Order rationale:
 *   - ThemeProvider: no context dependencies, outermost.
 *   - ProfileProvider: no context dependencies, consumed by inner providers.
 *   - JobDataProvider: consumes ProfileContext.
 *   - BookmarkProvider: consumes ProfileContext.
 *   - AppStatusProvider: consumes ProfileContext.
 *
 * Usage:
 *   <AppProviders>
 *     <App />
 *   </AppProviders>
 *
 * Satisfies: Requirements 12.2
 */
export default function AppProviders({ children }) {
  return (
    <ThemeProvider>
      <ProfileProvider>
        <JobDataProvider>
          <BookmarkProvider>
            <AppStatusProvider>
              {children}
            </AppStatusProvider>
          </BookmarkProvider>
        </JobDataProvider>
      </ProfileProvider>
    </ThemeProvider>
  );
}
