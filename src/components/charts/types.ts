export interface BarPlotProps {
  bars: readonly number[];
  max: number;
  width: number;
  height: number;
  color: string;
  quietColor: string;
  selected: number | null;
}
