type ResultLayoutProps = {
  left: React.ReactNode;
  right: React.ReactNode;
};

export function ResultLayout({ left, right }: ResultLayoutProps) {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 p-4 sm:space-y-8 sm:p-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-8">
        <section className="flex h-[85vh] min-h-0 flex-col overflow-hidden rounded-lg border border-gray-200 bg-background dark:bg-slate-900 dark:border-slate-700 p-4">
          {left}
        </section>

        <section className="flex h-[85vh] flex-col gap-4">{right}</section>
      </div>
    </div>
  );
}
