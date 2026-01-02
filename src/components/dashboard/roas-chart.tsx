'use client'

import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts'
import { formatCurrency } from '@/lib/utils'

interface ChartData {
  month: string
  leads: number
  revenue: number
}

export function ROASChart({ data }: { data: ChartData[] }) {
  if (data.length === 0) {
    return (
      <div className="h-full flex items-center justify-center text-muted-foreground">
        No data available yet
      </div>
    )
  }

  const formatMonth = (month: string) => {
    const [year, m] = month.split('-')
    const date = new Date(parseInt(year), parseInt(m) - 1)
    return date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' })
  }

  return (
    <ResponsiveContainer width="100%" height="100%">
      <ComposedChart data={data}>
        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
        <XAxis
          dataKey="month"
          tickFormatter={formatMonth}
          tick={{ fontSize: 12 }}
          className="text-muted-foreground"
        />
        <YAxis
          yAxisId="left"
          tick={{ fontSize: 12 }}
          className="text-muted-foreground"
        />
        <YAxis
          yAxisId="right"
          orientation="right"
          tickFormatter={(value) => `$${(value / 1000).toFixed(0)}k`}
          tick={{ fontSize: 12 }}
          className="text-muted-foreground"
        />
        <Tooltip
          content={({ active, payload, label }) => {
            if (!active || !payload?.length) return null
            return (
              <div className="rounded-lg border bg-background p-2 shadow-sm">
                <p className="font-medium">{formatMonth(label)}</p>
                {payload.map((entry: any, index: number) => (
                  <p key={index} className="text-sm" style={{ color: entry.color }}>
                    {entry.name}: {entry.name === 'Revenue' ? formatCurrency(entry.value) : entry.value}
                  </p>
                ))}
              </div>
            )
          }}
        />
        <Legend />
        <Bar
          yAxisId="left"
          dataKey="leads"
          fill="#3b82f6"
          name="Leads"
          radius={[4, 4, 0, 0]}
        />
        <Line
          yAxisId="right"
          type="monotone"
          dataKey="revenue"
          stroke="#10b981"
          strokeWidth={2}
          name="Revenue"
          dot={{ fill: '#10b981' }}
        />
      </ComposedChart>
    </ResponsiveContainer>
  )
}
