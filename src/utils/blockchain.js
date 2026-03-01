import { createPublicClient, http } from 'viem';

// JIBCHAIN L1 Configuration
export const jibchain = {
    id: 8899,
    name: 'JIBCHAIN L1',
    network: 'jibchain',
    nativeCurrency: {
        decimals: 18,
        name: 'JIB',
        symbol: 'JIB',
    },
    rpcUrls: {
        default: { http: ['https://rpc-l1.jibchain.net'] },
        public: { http: ['https://rpc-l1.jibchain.net'] },
    },
    blockExplorers: {
        default: { name: 'JIB Explorer', url: 'https://exp.jibchain.net' },
    },
};

export const client = createPublicClient({
    chain: jibchain,
    transport: http()
});

// Constants
export const FACTORY_ADDRESS = '0x63bB41b79b5aAc6e98C7b35Dcb0fE941b85Ba5Bb';
export const FLOODBOY001_STORE = '0xCd3Ec17ddFDa24f8F97131fa0FDf20e7cbd1A8Bb';
export const FLOODBOY016_STORE = '0x0994Bc66b2863f8D58C8185b1ed6147895632812';
export const UNIVERSAL_SIGNER = '0xcB0e58b011924e049ce4b4D62298Edf43dFF0BDd';

/**
 * Process raw values according to their unit scaling
 * @param {number|bigint} value 
 * @param {string} unit 
 */
export function processValue(value, unit) {
    if (value === undefined || value === null) return 'N/A';

    const numValue = Number(value);

    // CRITICAL: Check for x10000 before x100 because 'x10000' includes 'x100'
    if (unit.includes('x10000')) {
        return (numValue / 10000).toFixed(4);
    }
    if (unit.includes('x1000')) {
        return (numValue / 1000).toFixed(3);
    }
    if (unit.includes('x100')) {
        return (numValue / 100).toFixed(3);
    }

    return numValue.toString();
}

/**
 * Format field name to Title Case
 * @param {string} fieldName 
 */
export function formatFieldName(fieldName) {
    return fieldName
        .split('_')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
        .join(' ');
}

/**
 * Format timestamp to human-readable format
 * @param {number} timestampInSeconds 
 */
export function formatTimestamp(timestampInSeconds) {
    const date = new Date(Number(timestampInSeconds) * 1000);
    return date.toLocaleString('en-US', {
        month: '2-digit',
        day: '2-digit',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        second: '2-digit',
        hour12: true
    });
}

/**
 * Truncate address for display
 * @param {string} address 
 */
export function truncateAddress(address) {
    if (!address) return '';
    return `${address.slice(0, 10)}...${address.slice(-6)}`;
}
