const STATUS_OPTIONS = [
  { value: 'not_applied', label: 'Not Applied' },
  { value: 'applied', label: 'Applied' },
  { value: 'interviewing', label: 'Interviewing' },
  { value: 'offer', label: 'Offer Received' },
  { value: 'rejected', label: 'Rejected' },
];

const STATUS_COLORS = {
  not_applied: 'border-gray-300 dark:border-gray-600 text-gray-500',
  applied: 'border-blue-400 text-blue-700 dark:text-blue-400',
  interviewing: 'border-purple-400 text-purple-700 dark:text-purple-400',
  offer: 'border-green-400 text-green-700 dark:text-green-400',
  rejected: 'border-red-400 text-red-600 dark:text-red-400',
};

const BASE_CLASSES =
  'w-full px-2 py-1.5 rounded-lg text-sm font-medium bg-white dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500 border-2 cursor-pointer min-h-[44px]';

export default function ApplicationStatusSelector({ jobId, jobTitle, status, onStatusChange }) {
  const colorClasses = STATUS_COLORS[status] ?? STATUS_COLORS.not_applied;

  function handleChange(e) {
    onStatusChange(jobId, e.target.value);
  }

  return (
    <select
      value={status}
      onChange={handleChange}
      aria-label={jobTitle ? `Application status for ${jobTitle}` : 'Application status'}
      className={`${BASE_CLASSES} ${colorClasses}`}
    >
      {STATUS_OPTIONS.map(({ value, label }) => (
        <option key={value} value={value}>
          {label}
        </option>
      ))}
    </select>
  );
}
