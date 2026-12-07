/**
 * Displays a labelled progress bar representing a relevance score (0–100).
 *
 * Requirements satisfied: 3.4, 3.5, 3.6, 12.6
 */
export default function RelevanceIndicator({ score }) {
  let textColor, barColor;

  if (score < 40) {
    textColor = 'text-red-600 dark:text-red-400';
    barColor  = 'bg-red-500';
  } else if (score < 70) {
    textColor = 'text-yellow-600 dark:text-yellow-400';
    barColor  = 'bg-yellow-500';
  } else {
    textColor = 'text-green-600 dark:text-green-400';
    barColor  = 'bg-green-500';
  }

  return (
    <div>
      <div className="flex justify-between text-xs mb-1">
        <span className="text-gray-500 dark:text-gray-400">Relevance</span>
        <span className={`font-semibold ${textColor}`}>{score}%</span>
      </div>
      <div className="w-full h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full">
        <div
          className={`h-1.5 rounded-full ${barColor}`}
          style={{ width: `${score}%` }}
        />
      </div>
    </div>
  );
}
