import { Star } from 'lucide-react';

export default function StarRating({ value = 0, onChange, size = 'sm', showValue = false }) {
  const sz = size === 'lg' ? 'w-6 h-6' : size === 'md' ? 'w-5 h-5' : 'w-4 h-4';
  const interactive = typeof onChange === 'function';

  return (
    <div className="inline-flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= Math.round(value);
        return (
          <button
            key={star}
            type="button"
            disabled={!interactive}
            onClick={() => interactive && onChange(star)}
            className={`${interactive ? 'cursor-pointer hover:scale-110 transition-transform' : 'cursor-default'} focus:outline-none`}
            aria-label={`Rate ${star} stars`}
          >
            <Star
              className={`${sz} ${
                filled ? 'fill-amber-400 text-amber-400' : 'fill-slate-200 text-slate-300'
              }`}
            />
          </button>
        );
      })}
      {showValue && (
        <span className="ml-1 text-sm font-semibold text-slate-700">
          {Number(value || 0).toFixed(1)}
        </span>
      )}
    </div>
  );
}
