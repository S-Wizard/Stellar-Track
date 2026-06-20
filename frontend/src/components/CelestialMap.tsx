import React, { useMemo } from 'react';
import ReactPlotly from 'react-plotly.js';

const Plot = (ReactPlotly as any).default || ReactPlotly;
import type { CelestialObject } from '../types';

interface CelestialMapProps {
  data: CelestialObject[];
}

const CelestialMap: React.FC<CelestialMapProps> = ({ data }) => {
  const plotData = useMemo(() => {
    const types = ['Satellite', 'Space Debris', 'Asteroid', 'Star'];
    const colors: Record<string, string> = {
      'Satellite': '#00E5FF', // Cyan
      'Space Debris': '#FF9800', // Orange
      'Asteroid': '#B388FF', // Light Purple for visibility
      'Star': '#FFFFFF' // White
    };
    const symbols: Record<string, string> = {
      'Satellite': 'triangle-up',
      'Space Debris': 'circle',
      'Asteroid': 'square',
      'Star': 'star'
    };
    const sizes: Record<string, number> = {
      'Satellite': 8,
      'Space Debris': 5,
      'Asteroid': 10,
      'Star': 12
    };

    return types.map(type => {
      const filtered = data.filter(d => d.type === type);
      return {
        x: filtered.map(d => d.x),
        y: filtered.map(d => d.y),
        text: filtered.map(d => `${d.name} (${d.type})`),
        mode: 'markers',
        type: 'scattergl', // Use WebGL for better performance
        name: type,
        marker: {
          color: colors[type],
          symbol: symbols[type],
          size: sizes[type],
          opacity: 0.8,
          line: {
            color: type === 'Star' ? 'rgba(255,255,255,0.8)' : 'transparent',
            width: type === 'Star' ? 1 : 0
          }
        },
        hoverinfo: 'text'
      };
    });
  }, [data]);

  return (
    <div className="w-full h-full relative">
      <Plot
        data={plotData as any}
        layout={{
          autosize: true,
          paper_bgcolor: 'transparent',
          plot_bgcolor: 'transparent',
          margin: { t: 0, r: 0, b: 0, l: 0 },
          xaxis: {
            showgrid: false,
            zeroline: false,
            visible: false
          },
          yaxis: {
            showgrid: false,
            zeroline: false,
            visible: false,
            scaleanchor: "x",
            scaleratio: 1
          },
          legend: {
            font: { color: '#fff', family: 'monospace', size: 10 },
            bgcolor: 'rgba(11, 12, 16, 0.7)',
            bordercolor: 'rgba(255,255,255,0.1)',
            borderwidth: 1,
            x: 1,
            y: 1,
            xanchor: 'right',
            yanchor: 'top'
          },
          hovermode: 'closest',
          dragmode: 'pan'
        }}
        useResizeHandler={true}
        style={{ width: '100%', height: '100%' }}
        config={{
          displayModeBar: true,
          responsive: true,
          scrollZoom: true,
          displaylogo: false,
          modeBarButtonsToRemove: ['lasso2d', 'select2d', 'autoScale2d']
        }}
      />
    </div>
  );
};

export default CelestialMap;
