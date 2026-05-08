import { useEffect, useRef, memo } from 'react';

function GoldChart() {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Prevent multiple script injections in React 18 StrictMode
    if (container.current && container.current.children.length === 0) {
      const script = document.createElement("script");
      script.src = "https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js";
      script.type = "text/javascript";
      script.async = true;
      script.innerHTML = `
        {
          "autosize": true,
          "symbol": "OANDA:XAUUSD",
          "interval": "15",
          "timezone": "Etc/UTC",
          "theme": "dark",
          "style": "1",
          "locale": "en",
          "enable_publishing": false,
          "backgroundColor": "rgba(15, 23, 42, 0)",
          "gridColor": "rgba(51, 65, 85, 0.3)",
          "hide_top_toolbar": false,
          "hide_legend": false,
          "save_image": false,
          "container_id": "tradingview_xauusd"
        }`;
      container.current.appendChild(script);
    }
  }, []);

  return (
    <div className="flex flex-col h-full w-full relative">
      <div 
        ref={container} 
        id="tradingview_xauusd" 
        className="absolute inset-0 w-full h-full rounded-xl overflow-hidden" 
      />
    </div>
  );
}

export default memo(GoldChart);
