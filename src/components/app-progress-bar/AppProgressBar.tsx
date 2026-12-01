type AppProgressBarProps = {
  value: number;
  max: number;
  /** Fill colour of the bar, e.g. `bg-[#ff8a65]`. */
  color: string;
  label: string;
};

export const AppProgressBar = ({ value, max, color, label }: AppProgressBarProps) => {
  const percentage = Math.max(0, Math.min(100, (value / max) * 100));

  return (
    <div className='flex min-w-0 flex-col gap-1.5'>
      <div className='flex justify-between gap-1 text-sm font-bold'>
        <span className='truncate'>{label}</span>
        <span className='tabular-nums'>{Math.round(percentage)}%</span>
      </div>
      <div
        role='progressbar'
        aria-label={label}
        aria-valuenow={Math.round(percentage)}
        aria-valuemin={0}
        aria-valuemax={100}
        className='h-3 overflow-hidden rounded-full bg-track shadow-[inset_0_2px_3px_var(--shadow)]'
      >
        {/* Below 30% the bar turns red whatever the stat, so a need is never missed. */}
        <div
          className={`h-full rounded-full transition-[width] duration-700 ${percentage < 30 ? 'bg-[#f0546d]' : color}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
};
