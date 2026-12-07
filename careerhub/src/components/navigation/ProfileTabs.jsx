import { useProfile } from '../../context/ProfileContext';

export default function ProfileTabs() {
  const { activeProfile, setActiveProfile } = useProfile();

  const tabs = [
    { id: 'tech', label: 'Tech Opportunities', icon: '💼' },
    { id: 'legal', label: 'Legal Opportunities', icon: '⚖️' },
  ];

  return (
    <div className="flex gap-2" role="group" aria-label="Job profile">
      {tabs.map(({ id, label, icon }) => (
        <button
          key={id}
          type="button"
          aria-pressed={activeProfile === id}
          onClick={() => setActiveProfile(id)}
          className={`flex-1 sm:flex-none px-3 sm:px-6 py-3 rounded-lg text-sm sm:text-base font-medium transition-colors min-h-[44px] focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-gray-950 ${
            activeProfile === id
              ? 'bg-blue-600 text-white border border-blue-600'
              : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-700'
          }`}
        >
          <span className="mr-2" aria-hidden="true">{icon}</span>
          {label}
        </button>
      ))}
    </div>
  );
}
