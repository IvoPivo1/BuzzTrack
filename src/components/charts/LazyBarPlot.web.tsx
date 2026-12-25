import { WithSkiaWeb } from '@shopify/react-native-skia/lib/module/web';
import { View } from 'react-native';

import type { BarPlotProps } from './types';

const getComponent = () => import('./BarPlot');
/** Relative, so the web preview also works when it is not served from the root. */
const opts = { locateFile: (file: string) => new URL(file, document.baseURI).href };

/** In a browser Skia is a WebAssembly download, loaded the first time a chart is shown. */
export function LazyBarPlot(props: BarPlotProps) {
  return (
    <WithSkiaWeb
      getComponent={getComponent}
      opts={opts}
      fallback={<View style={{ height: props.height, width: props.width }} />}
      componentProps={props}
    />
  );
}
