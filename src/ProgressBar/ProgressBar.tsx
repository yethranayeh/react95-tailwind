import React, {
  forwardRef,
  useCallback,
  useEffect,
  useRef,
  useState
} from 'react';
import { createInsetSurface } from '../common';
import { cn } from '../common/utils';
import { CommonStyledProps } from '../types';

type ProgressBarProps = {
  hideValue?: boolean;
  shadow?: boolean;
  value?: number;
  variant?: 'default' | 'tile';
} & React.HTMLAttributes<HTMLDivElement> &
  CommonStyledProps;

const tileWidth = 17;

const ProgressBar = forwardRef<HTMLDivElement, ProgressBarProps>(
  (
    {
      hideValue = false,
      shadow = true,
      value,
      variant = 'default',
      className,
      style,
      ...otherProps
    },
    ref
  ) => {
    const hasFiniteValue =
      value !== undefined && Number.isFinite(value);
    const visibleValue = hasFiniteValue
      ? Math.min(100, Math.max(0, value))
      : undefined;

    const displayValue =
      hideValue || visibleValue === undefined ? null : `${visibleValue}%`;

    const tilesWrapperRef = useRef<HTMLDivElement | null>(null);
    const [tiles, setTiles] = useState<unknown[]>([]);

    // TODO debounce this function
    const updateTilesNumber = useCallback(() => {
      if (!tilesWrapperRef.current || !hasFiniteValue) {
        return;
      }
      const progressWidth =
        tilesWrapperRef.current.getBoundingClientRect().width;
      const newTilesNumber = Math.round(
        ((value / 100) * progressWidth) / tileWidth
      );
      setTiles(Array.from({ length: newTilesNumber }));
    }, [value, hasFiniteValue]);

    useEffect(() => {
      updateTilesNumber();

      window.addEventListener('resize', updateTilesNumber);
      return () => window.removeEventListener('resize', updateTilesNumber);
    }, [updateTilesNumber]);

    return (
      <div
        ref={ref}
        role='progressbar'
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={
          visibleValue !== undefined
            ? Math.round(visibleValue)
            : undefined
        }
        className={cn('h-[36px] w-full inline-block box-content select-none', className)}
        style={style}
        {...otherProps}
      >
        <div
          className={cn(
            createInsetSurface({ shadow }),
            'h-full w-full relative text-center p-0 overflow-hidden before:z-[1]'
          )}
        >
          {variant === 'default' ? (
            <>
              <div
                data-testid='defaultProgress1'
                className='relative top-[4px] flex items-center justify-around w-[calc(100%-4px)] h-[calc(100%-4px)] ml-[2px] -mt-[2px] bg-canvas text-material-text'
              >
                {displayValue}
              </div>
              <div
                data-testid='defaultProgress2'
                className='absolute top-[2px] left-[2px] flex items-center justify-around w-[calc(100%-4px)] h-[calc(100%-4px)] text-material-text-invert bg-progress [transition:0.4s_linear_clip-path] motion-reduce:transition-none'
                style={{
                  clipPath: `polygon(0 0, ${visibleValue ?? 0}% 0, ${visibleValue ?? 0}% 100%, 0 100%)`
                }}
              >
                {displayValue}
              </div>
            </>
          ) : (
            <div
              ref={tilesWrapperRef}
              data-testid='tileProgress'
              className='absolute left-[3px] top-[4px] w-[calc(100%-6px)] h-[calc(100%-8px)] box-border inline-flex'
            >
              {tiles.map((_, index) => (
                <span
                  key={index}
                  className='inline-block w-[17px] box-border h-full bg-progress border-x-[1px] border-y-0 border-solid border-material'
                />
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }
);

ProgressBar.displayName = 'ProgressBar';

export { ProgressBar, ProgressBarProps };
