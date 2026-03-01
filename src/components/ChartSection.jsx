import React, { useState, useMemo } from 'react';
import {
    LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    Area, AreaChart
} from 'recharts';

const ChartSection = ({ data, activeChart }) => {
    const isDepth = activeChart === 'waterDepth';
    const color = isDepth ? '#3B82F6' : '#10B981';
    const yLabel = isDepth ? 'Depth (m)' : 'Voltage (V)';
    const dataKey = isDepth ? 'waterDepth' : 'batteryVoltage';
    const title = isDepth ? 'Water Depth Over Time' : 'Battery Voltage Over Time';

    // Simple moving average smoothing (window size 3)
    const smoothedData = useMemo(() => {
        if (!data || data.length < 3) return data;

        return data.map((point, i, arr) => {
            if (i < 1 || i > arr.length - 2) return point;

            const prev = arr[i - 1][dataKey];
            const curr = arr[i][dataKey];
            const next = arr[i + 1][dataKey];

            if (prev === null || curr === null || next === null) return point;

            const smoothedValue = (prev + curr + next) / 3;
            return {
                ...point,
                [dataKey]: Number(smoothedValue.toFixed(4))
            };
        });
    }, [data, dataKey]);

    if (!data || data.length === 0) {
        return (
            <div className="chart-container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px dashed #cbd5e1', borderRadius: '12px' }}>
                <p style={{ color: '#64748b' }}>No historical data available</p>
            </div>
        );
    }

    const formatXAxis = (tick) => {
        return new Date(tick).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    return (
        <div className="chart-wrapper">
            <h4 style={{ marginBottom: '16px', color: '#475569', fontSize: '1rem' }}>{title}</h4>
            <div className="chart-container">
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={smoothedData}>
                        <defs>
                            <linearGradient id="colorGradient" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor={color} stopOpacity={0.1} />
                                <stop offset="95%" stopColor={color} stopOpacity={0} />
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis
                            dataKey="timestamp"
                            tickFormatter={formatXAxis}
                            stroke="#94a3b8"
                            fontSize={12}
                            tickLine={false}
                            axisLine={false}
                            minTickGap={30}
                        />
                        <YAxis
                            stroke="#94a3b8"
                            fontSize={12}
                            tickLine={false}
                            axisLine={false}
                            domain={['auto', 'auto']}
                            unit={isDepth ? ' m' : ' V'}
                        />
                        <Tooltip
                            contentStyle={{
                                borderRadius: '12px',
                                border: 'none',
                                boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)',
                                fontSize: '12px'
                            }}
                            labelFormatter={(tick) => new Date(tick).toLocaleString()}
                            formatter={(val) => [val + (isDepth ? ' m' : ' V'), isDepth ? 'Water Depth' : 'Battery Voltage']}
                        />
                        <Area
                            type="monotone"
                            dataKey={dataKey}
                            stroke={color}
                            strokeWidth={3}
                            fillOpacity={1}
                            fill="url(#colorGradient)"
                            dot={false}
                            activeDot={{ r: 6, strokeWidth: 0 }}
                        />
                    </AreaChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
};

export default ChartSection;
