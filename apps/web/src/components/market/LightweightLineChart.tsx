import {
  type ISeriesApi,
  type LineData,
  LineSeries,
  type UTCTimestamp,
  createChart,
} from "lightweight-charts";
import { useEffect, useRef } from "react";
import type { ChartPoint } from "./chartPanelViewModel";

type LightweightLineChartProps = {
  activeSymbol: string | null;
  points: ChartPoint[];
};

const toLineData = (points: ChartPoint[]): LineData[] =>
  points.map((point) => ({
    time: point.time as UTCTimestamp,
    value: point.value,
  }));

/**
 * lightweight chartsの生成と系列更新だけを担当する
 */
export const LightweightLineChart = ({ activeSymbol, points }: LightweightLineChartProps) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<ReturnType<typeof createChart> | null>(null);
  const seriesRef = useRef<ISeriesApi<"Line"> | null>(null);
  const fittedSymbolRef = useRef<string | null>(null);
  const latestPointRef = useRef<{ symbol: string | null; time: number | null }>({
    symbol: null,
    time: null,
  });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const chart = createChart(container, {
      width: container.clientWidth,
      height: container.clientHeight,
      layout: {
        background: {
          color: "#fff8e8",
        },
        textColor: "#111111",
      },
      grid: {
        vertLines: {
          color: "rgba(17, 17, 17, 0.15)",
        },
        horzLines: {
          color: "rgba(17, 17, 17, 0.15)",
        },
      },
      rightPriceScale: {
        borderColor: "#111111",
      },
      timeScale: {
        borderColor: "#111111",
        timeVisible: true,
        secondsVisible: true,
      },
      crosshair: {
        vertLine: {
          color: "#111111",
        },
        horzLine: {
          color: "#111111",
        },
      },
    });
    const series = chart.addSeries(LineSeries, {
      color: "#74b9ff",
      lineWidth: 3,
      priceLineColor: "#111111",
      lastValueVisible: true,
      crosshairMarkerVisible: true,
    });

    chartRef.current = chart;
    seriesRef.current = series;

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;

      chart.applyOptions({
        width: entry.contentRect.width,
        height: entry.contentRect.height,
      });
    });

    resizeObserver.observe(container);

    return () => {
      resizeObserver.disconnect();
      chart.remove();
      chartRef.current = null;
      seriesRef.current = null;
    };
  }, []);

  useEffect(() => {
    const series = seriesRef.current;
    const chart = chartRef.current;
    if (!series || !chart) return;

    const frameId = requestAnimationFrame(() => {
      const latestPoint = points.at(-1);
      const latestPointState = latestPointRef.current;
      const shouldResetData =
        !activeSymbol ||
        latestPointState.symbol !== activeSymbol ||
        latestPointState.time === null ||
        points.length === 0;

      if (shouldResetData) {
        series.setData(toLineData(points));
      } else if (latestPoint && latestPoint.time !== latestPointState.time) {
        series.update({
          time: latestPoint.time as UTCTimestamp,
          value: latestPoint.value,
        });
      }

      latestPointRef.current = {
        symbol: activeSymbol,
        time: latestPoint?.time ?? null,
      };

      if (activeSymbol && fittedSymbolRef.current !== activeSymbol) {
        chart.timeScale().fitContent();
        fittedSymbolRef.current = activeSymbol;
      }
    });

    return () => {
      cancelAnimationFrame(frameId);
    };
  }, [activeSymbol, points]);

  return <div ref={containerRef} className="absolute inset-0" aria-hidden="true" />;
};
