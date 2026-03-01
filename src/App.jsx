import React, { useState, useEffect, useCallback } from 'react';
import {
  client,
  FACTORY_ADDRESS,
  FLOODBOY001_STORE,
  FLOODBOY016_STORE,
  UNIVERSAL_SIGNER,
  processValue,
  formatFieldName,
  formatTimestamp,
  truncateAddress,
  jibchain
} from './utils/blockchain';
import FactoryABI from './abis/CatLabFactory.json';
import StoreABI from './abis/CatLabSecureSensorStore.json';
import ChartSection from './components/ChartSection';
import {
  Activity,
  Battery,
  Droplets,
  ExternalLink,
  Clock,
  Box,
  Database,
  ArrowRightLeft,
  ChevronDown
} from 'lucide-react';

function App() {
  const [selectedStore, setSelectedStore] = useState(FLOODBOY016_STORE);
  const [loading, setLoading] = useState(true);
  const [storeInfo, setStoreInfo] = useState(null);
  const [fields, setFields] = useState([]);
  const [latestData, setLatestData] = useState(null);
  const [historicalData, setHistoricalData] = useState([]);
  const [activeChart, setActiveChart] = useState('waterDepth');
  const [currentBlock, setCurrentBlock] = useState(0);
  const [error, setError] = useState(null);

  const fetchData = useCallback(async (storeAddress) => {
    setLoading(true);
    setError(null);
    try {
      // 1. Get Store Info from Factory
      const info = await client.readContract({
        address: FACTORY_ADDRESS,
        abi: FactoryABI,
        functionName: 'getStoreInfo',
        args: [storeAddress]
      });

      const [nickname, owner, sensorCount, deployedBlock, description] = info;
      setStoreInfo({ nickname, owner, sensorCount: Number(sensorCount), deployedBlock: Number(deployedBlock), description });

      // 2. Get Fields and Latest Record
      const [allFields, latestRecord, blockNum] = await Promise.all([
        client.readContract({
          address: storeAddress,
          abi: StoreABI,
          functionName: 'getAllFields'
        }),
        client.readContract({
          address: storeAddress,
          abi: StoreABI,
          functionName: 'getLatestRecord',
          args: [UNIVERSAL_SIGNER]
        }),
        client.getBlockNumber()
      ]);

      setFields(allFields);
      setLatestData({ timestamp: latestRecord[0], values: latestRecord[1] });
      setCurrentBlock(Number(blockNum));

      // 3. Get Historical Data (approx last 24 hours)
      // JIBCHAIN block time ~3s, so 28800 blocks is ~24h
      const fromBlock = blockNum - BigInt(28800);

      const logs = await client.getContractEvents({
        address: storeAddress,
        abi: StoreABI,
        eventName: 'RecordStored',
        fromBlock: fromBlock > 0n ? fromBlock : 0n,
        toBlock: 'latest',
        args: { sensor: UNIVERSAL_SIGNER }
      });

      // Find indexes for chart
      const waterDepthIndex = allFields.findIndex(f =>
        f.name.toLowerCase().includes('water_depth') && !f.name.includes('min') && !f.name.includes('max')
      );
      const batteryVoltageIndex = allFields.findIndex(f =>
        f.name.toLowerCase().includes('battery_voltage') && !f.name.includes('min') && !f.name.includes('max')
      );

      const processedHistory = logs.map(log => ({
        timestamp: Number(log.args.timestamp) * 1000,
        waterDepth: waterDepthIndex >= 0 ? Number(log.args.values[waterDepthIndex]) / 10000 : null,
        batteryVoltage: batteryVoltageIndex >= 0 ? Number(log.args.values[batteryVoltageIndex]) / 100 : null,
      })).sort((a, b) => a.timestamp - b.timestamp);

      setHistoricalData(processedHistory);

    } catch (err) {
      console.error('Fetch error:', err);
      setError('Failed to fetch data from JIBCHAIN. Please check connection.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData(selectedStore);
  }, [selectedStore, fetchData]);

  if (loading) {
    return (
      <div className="loading-overlay">
        <div className="spinner"></div>
        <p style={{ marginTop: '16px', color: '#64748b', fontWeight: 500 }}>Fetching Data from JIBCHAIN...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card" style={{ textAlign: 'center' }}>
        <h2 style={{ color: '#ef4444' }}>Error</h2>
        <p>{error}</p>
        <button onClick={() => fetchData(selectedStore)} className="toggle-btn active blue" style={{ marginTop: '16px' }}>Retry</button>
      </div>
    );
  }

  // Calculate stats for table
  const tableData = fields.map((field, idx) => {
    const rawVal = latestData.values[idx];
    const unit = field.unit;
    const val = processValue(rawVal, unit);

    // Check if it's a base metric (not min, max, or count)
    const isBase = !field.name.includes('_min') && !field.name.includes('_max') && !field.name.includes('_count');
    if (!isBase) return null;

    const baseMetricName = field.name;
    const minFieldIdx = fields.findIndex(f => f.name === `${baseMetricName}_min`);
    const maxFieldIdx = fields.findIndex(f => f.name === `${baseMetricName}_max`);

    // Specifically handle water depth count
    let displayName = formatFieldName(field.name);
    if (field.name.includes('water_depth')) {
      const countFieldIdx = fields.findIndex(f => f.name.includes('water_depth_count'));
      const sampleCount = countFieldIdx >= 0 ? Number(latestData.values[countFieldIdx]) : 'N/A';
      displayName = `Water Depth (${sampleCount} samples)`;
    }

    const baseUnit = unit.replace(/ x\d+/, '');

    return {
      key: field.name,
      name: displayName,
      current: val,
      min: minFieldIdx >= 0 ? processValue(latestData.values[minFieldIdx], fields[minFieldIdx].unit) : '-',
      max: maxFieldIdx >= 0 ? processValue(latestData.values[maxFieldIdx], fields[maxFieldIdx].unit) : '-',
      unit: baseUnit
    };
  }).filter(item => item !== null);

  return (
    <div className="card">
      <div className="header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
          <h1 className="nickname">{storeInfo.nickname}</h1>
          <div style={{ display: 'flex', gap: '8px' }}>
            <select
              value={selectedStore}
              onChange={(e) => setSelectedStore(e.target.value)}
              className="toggle-btn"
              style={{ paddingRight: '32px', appearance: 'none', backgroundImage: 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'16\' height=\'16\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'currentColor\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpath d=\'m6 9 6 6 6-6\'/%3E%3C/svg%3E")', backgroundRepeat: 'no-repeat', backgroundPosition: 'right 8px center' }}
            >
              <option value={FLOODBOY016_STORE}>FloodBoy016</option>
              <option value={FLOODBOY001_STORE}>FloodBoy001</option>
            </select>
          </div>
        </div>
        <p className="description">{storeInfo.description}</p>

        <div className="meta-row">
          <div className="meta-item">
            <div className="status-indicator"></div>
            <span>Current Block: {currentBlock}</span>
          </div>
          <div className="meta-item">
            <Clock size={16} />
            <span>Updated: {formatTimestamp(latestData.timestamp)}</span>
          </div>
          <div className="meta-item">
            <Box size={16} />
            <a href={`${jibchain.blockExplorers.default.url}/address/${selectedStore}`} target="_blank" rel="noopener noreferrer" className="external-link">
              {truncateAddress(selectedStore)} <ExternalLink size={14} />
            </a>
          </div>
        </div>
      </div>

      <div className="toggle-group">
        <button
          className={`toggle-btn ${activeChart === 'waterDepth' ? 'active blue' : ''}`}
          onClick={() => setActiveChart('waterDepth')}
        >
          Water Depth
        </button>
        <button
          className={`toggle-btn ${activeChart === 'batteryVoltage' ? 'active green' : ''}`}
          onClick={() => setActiveChart('batteryVoltage')}
        >
          Battery Voltage
        </button>
      </div>

      <ChartSection data={historicalData} activeChart={activeChart} />

      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Metric</th>
              <th>Current</th>
              <th>Min</th>
              <th>Max</th>
            </tr>
          </thead>
          <tbody>
            {tableData.map((row) => (
              <tr key={row.key}>
                <td className="metric-name">{row.name}</td>
                <td style={{ fontWeight: 600 }}>{row.current} {row.unit}</td>
                <td style={{ color: '#64748b' }}>{row.min} {row.unit}</td>
                <td style={{ color: '#64748b' }}>{row.max} {row.unit}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="footer">
        <div className="meta-item">
          <Database size={16} />
          <span>Owner: </span>
          <a href={`${jibchain.blockExplorers.default.url}/address/${storeInfo.owner}`} target="_blank" rel="noopener noreferrer" className="external-link">
            {truncateAddress(storeInfo.owner)} <ExternalLink size={14} />
          </a>
        </div>
        <div className="meta-item">
          <Activity size={16} />
          <span>Deployed Block: </span>
          <a href={`${jibchain.blockExplorers.default.url}/block/${storeInfo.deployedBlock}`} target="_blank" rel="noopener noreferrer" className="external-link">
            #{storeInfo.deployedBlock}
          </a>
        </div>
        <div className="meta-item">
          <span>{storeInfo.sensorCount} Authorized Sensor</span>
        </div>
      </div>
    </div>
  );
}

export default App;
