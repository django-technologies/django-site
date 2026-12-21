import styles from '../app/home.module.css';

// Coordinates measured on the 1066 × 234 horizontal wordmark.
const bars = [
  { x: 31, top: 101 },
  { x: 89, top: 64 },
  { x: 148, top: 21 },
];

export default function BrandSculpture() {
  return (
    <svg className={styles.sculpture} viewBox="-25 -8 296 268" aria-hidden="true">
      <defs>
        <linearGradient id="satin" x2="0" y2="1">
          <stop stopColor="#70e358"/>
          <stop offset=".12" stopColor="#51d63b"/>
          <stop offset=".42" stopColor="#58b34c"/>
          <stop offset=".81" stopColor="#637463"/>
          <stop offset="1" stopColor="#515451"/>
        </linearGradient>
        <linearGradient id="brushed">
          <stop stopColor="white" stopOpacity=".52"/>
          <stop offset=".06" stopColor="white" stopOpacity=".12"/>
          <stop offset=".38" stopColor="white" stopOpacity=".02"/>
          <stop offset=".77" stopColor="#16271d" stopOpacity=".12"/>
          <stop offset=".96" stopColor="#132114" stopOpacity=".2"/>
          <stop offset="1" stopColor="white" stopOpacity=".25"/>
        </linearGradient>
        <linearGradient id="edge" x2="0" y2="1">
          <stop stopColor="#bcfaa9"/>
          <stop offset=".04" stopColor="#79db60"/>
          <stop offset=".14" stopColor="#309323"/>
          <stop offset=".56" stopColor="#376e32"/>
          <stop offset=".9" stopColor="#333b35"/>
          <stop offset="1" stopColor="#252925"/>
        </linearGradient>
        <filter id="diffuse" x="-70%" y="-200%" width="260%" height="500%">
          <feGaussianBlur stdDeviation="6"/>
        </filter>
        <filter id="contact" x="-50%" y="-100%" width="200%" height="300%">
          <feGaussianBlur stdDeviation="1.6"/>
        </filter>
      </defs>
      <g transform="matrix(.99 .135 0 1 0 -3)">
        {bars.map(({x,top})=>(
          <g key={x} transform={`translate(${x} 209)`}>
            <path d={`M1 0h36l${(209-top)*.42} -40h-46Z`} fill="#353c31" opacity=".16" filter="url(#diffuse)"/>
            <path d="M0 0h38l19-13H20Z" fill="#14180f" opacity=".52" filter="url(#contact)"/>
          </g>
        ))}
        {bars.map(({x,top})=>{
          const h = 209-top;
          const face = `M0 18.5a18.5 18.5 0 0 1 37 0V${h-4}q0 4-4 4H4q-4 0-4-4Z`;
          return (
            <g key={x} transform={`translate(${x} ${top})`}>
              <path d={`M8 3.27 27 -9.73A18.5 18.5 0 0 1 56 5.5V${h-17}q0 3-2 4L35 ${h-.4}H8Z`} fill="url(#edge)"/>
              <path d={face} fill="url(#satin)"/>
              <path d={face} fill="url(#brushed)" stroke="white" strokeWidth=".5" strokeOpacity=".48"/>
              <path d={`M55.5 6V${h-17}`} stroke="white" strokeOpacity=".2" strokeWidth=".6"/>
            </g>
          );
        })}
      </g>
    </svg>
  );
}
