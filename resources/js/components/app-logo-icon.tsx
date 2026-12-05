import { SVGAttributes } from 'react';

export default function AppLogoIcon(props: SVGAttributes<SVGElement>) {
    return (
        <svg {...props} viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <rect x="158" y="106" width="292" height="68" rx="34" fill="currentColor" />
            <rect x="58" y="216" width="284" height="68" rx="34" fill="currentColor" />
            <circle cx="409" cy="250" r="39" fill="currentColor" />
            <rect x="158" y="326" width="292" height="68" rx="34" fill="currentColor" />
        </svg>
    );
}
