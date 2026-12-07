const DemoBanner = () => {
  return (
    <div className="bg-amber-50 dark:bg-amber-900/30 border-b border-amber-200 dark:border-amber-700">
      <p className="text-center text-sm text-amber-800 dark:text-amber-200 py-2 px-4">
        <span aria-hidden="true" className="mr-1">⚠️</span>
        Demo Data — All listings are fictitious and for demonstration purposes only.
      </p>
    </div>
  );
};

export default DemoBanner;
