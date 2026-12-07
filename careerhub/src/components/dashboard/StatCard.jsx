/**
 * StatCard — displays a single dashboard statistic with a label, value, and icon.
 *
 * Props:
 *   label       {string}  — descriptive label shown below the value
 *   value       {number|string} — the stat number to highlight
 *   icon        {ReactNode} — SVG or emoji rendered inside the accent circle
 *   accentColor {string}  — Tailwind background class for the icon circle (e.g. "bg-blue-100 dark:bg-blue-900")
 *
 * Requirements satisfied: 2.1, 2.2, 2.3, 2.4, 8.5, 10.2
 */
export default function StatCard({ label, value, icon, accentColor }) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl p-4 sm:p-5 shadow-sm border border-gray-200 dark:border-gray-700">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">{label}</p>
          <p className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white mt-1">{value}</p>
        </div>
        <div className={`hidden sm:block shrink-0 p-3 rounded-full ${accentColor}`}>
          {icon}
        </div>
      </div>
    </div>
  );
}
