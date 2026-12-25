export interface BarSeries {
  values: readonly number[];
  color: string;
  /** The same colour, stepped back, while another bar is picked. */
  quietColor: string;
}

export interface BarPlotProps {
  /** One set of bars, or two that stand side by side. All of the same length. */
  series: readonly BarSeries[];
  max: number;
  width: number;
  height: number;
  selected: number | null;
}
