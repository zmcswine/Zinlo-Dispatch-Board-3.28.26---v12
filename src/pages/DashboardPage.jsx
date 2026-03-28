import { useEffect, useMemo, useState } from 'react'
import Layout from '../components/Layout'
import { useAuth } from '../AuthContext'
import { calculateLoadMetrics, summarizeLoads, formatCurrency, formatPercent } from '../data/dispatchData'
import { fetchLiveLoads } from '../liveData'
import { firebaseEnabled } from '../firebase'

export default function DashboardPage() {
  const { profile } = useAuth()
  const isDriver = profile?.role === 'driver'
  const [loads, setLoads] = useState([])
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')

  useEffect(() => {
    let active = true

    async function loadData() {
      try {
        const items = await fetchLiveLoads()
        if (active) setLoads(items)
      } catch {
        if (active) setMessage('Could not load Firestore loads. Showing fallback data.')
      } finally {
        if (active) setLoading(false)
      }
    }

    loadData()
    return () => {
      active = false
    }
  }, [])

  const calculatedLoads = useMemo(() => loads.map(calculateLoadMetrics), [loads])
  const summary = useMemo(() => summarizeLoads(loads), [loads])

  return (
    <Layout>
      <div className="page-header">
        <div>
          <h1>Operations Dashboard</h1>
          <p className="muted">Welcome back, {profile?.name || profile?.email || 'team member'}.</p>
        </div>
      </div>

      <div className="card info-card top-space-sm">
        <strong>{firebaseEnabled ? 'Live Firestore mode' : 'Demo mode'}</strong>
        <p className="muted no-margin">
          {firebaseEnabled
            ? 'Dashboard KPIs are reading from the Firestore loads collection.'
            : 'Dashboard KPIs are reading from local browser loads until Firebase is connected.'}
        </p>
      </div>

      {message && <div className="card top-space-sm"><p className="muted no-margin">{message}</p></div>}

      <div className="card-grid top-space">
        <div className="card"><h3>Role</h3><p>{profile?.role}</p></div>
        <div className="card"><h3>{isDriver ? 'Assigned Truck' : 'Revenue'}</h3><p>{isDriver ? (profile?.truckNumber || 'TBD') : (loading ? 'Loading...' : formatCurrency(summary.totalRate))}</p></div>
        <div className="card"><h3>{isDriver ? 'Assigned Loads' : 'Fuel Cost'}</h3><p>{isDriver ? String(calculatedLoads.filter((item) => item.driver === (profile?.name || profile?.email)).length || calculatedLoads.length) : (loading ? 'Loading...' : formatCurrency(summary.totalFuelCost))}</p></div>
        <div className="card"><h3>{isDriver ? 'On-Time Check Calls' : 'Avg Margin'}</h3><p>{isDriver ? '100%' : (loading ? 'Loading...' : formatPercent(summary.averageMargin))}</p></div>
      </div>

      <div className="card-grid top-space">
        <div className="card"><h3>Total Gallons</h3><p>{loading ? 'Loading...' : summary.totalGallons.toFixed(1)}</p></div>
        <div className="card"><h3>Avg Diesel Price</h3><p>{loading ? 'Loading...' : formatCurrency(summary.averageDieselPrice)}</p></div>
        <div className="card"><h3>Avg CPM Loaded</h3><p>{loading ? 'Loading...' : summary.averageCpmLoaded.toFixed(2)}</p></div>
        <div className="card"><h3>Avg CPM w/ DH</h3><p>{loading ? 'Loading...' : summary.averageCpmWithDh.toFixed(2)}</p></div>
      </div>

      <div className="card-grid top-space">
        <div className="card"><h3>Total Loads</h3><p>{loading ? 'Loading...' : summary.totalLoads}</p></div>
        <div className="card"><h3>Total All Miles</h3><p>{loading ? 'Loading...' : summary.totalAllMiles}</p></div>
        <div className="card"><h3>Ready to Factor</h3><p>{loading ? 'Loading...' : summary.readyToFactor}</p></div>
        <div className="card"><h3>Gross Profit</h3><p>{loading ? 'Loading...' : formatCurrency(summary.totalProfit)}</p></div>
      </div>

      <div className="card-grid single-gap top-space">
        <div className="card wide-card">
          <h3>{isDriver ? 'Driver Snapshot' : 'Operations Snapshot'}</h3>
          <p>
            {isDriver
              ? 'Drivers can view assigned load details, stop sequence, delivery windows, uploaded paperwork expectations, and dispatch check call requirements.'
              : 'Dispatchers and admins can monitor GPS tracking, check calls, BOL/POD uploads, broker integrations, invoicing, EIA-based weekly diesel fuel estimating, profitability, and factoring readiness in one shared workspace powered by live Firestore load data.'}
          </p>
        </div>
      </div>
    </Layout>
  )
}
