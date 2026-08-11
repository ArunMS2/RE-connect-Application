import { useEffect, useState } from 'react';
import { Box, Tabs, Tab, Card, CardContent, Typography, Chip, CircularProgress, ToggleButtonGroup, ToggleButton } from '@mui/material';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import { useNavigate } from 'react-router-dom';
import BdmShell from '../components/BdmShell';
import BottomNav from '../components/BottomNav';
import { Api, MyVisitRow, MyOrderRow, MyCollectionRow, DaySummary } from '../api/client';
import { useAuth } from '../api/auth';

const OUTCOME_LABELS: Record<string, string> = {
  order_placed: 'Order Placed',
  collection_received: 'Collection Received',
  followup_required: 'Follow up Required',
  owner_not_available: 'Owner Not Available',
  no_action: 'No Action / Other',
  escalation_required: 'Escalation Required',
};

export default function MyVisits() {
  const { bdm } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState(0);

  return (
    <BdmShell title="My Visits" bottomNav={<BottomNav />}>
      <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="scrollable" scrollButtons={false} sx={{ mb: 2 }}>
        <Tab label="Today's Summary" />
        <Tab label="History" />
        <Tab label="Orders" />
        <Tab label="Collections" />
      </Tabs>
      {tab === 0 && bdm && <TodaysSummaryTab bdmCode={bdm.bdm_code} />}
      {tab === 1 && bdm && <HistoryTab bdmCode={bdm.bdm_code} onOpen={(id) => navigate(`/visit/${id}/details`)} />}
      {tab === 2 && bdm && <OrdersTab bdmCode={bdm.bdm_code} />}
      {tab === 3 && bdm && <CollectionsTab bdmCode={bdm.bdm_code} />}
    </BdmShell>
  );
}

function TodaysSummaryTab({ bdmCode }: { bdmCode: string }) {
  const [data, setData] = useState<DaySummary | null>(null);
  useEffect(() => {
    Api.daySummary(bdmCode).then(setData);
  }, [bdmCode]);

  if (!data) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
        <CircularProgress size={28} />
      </Box>
    );
  }

  return (
    <Box>
      <Card variant="outlined" sx={{ mb: 2, borderColor: '#EEF0F6', bgcolor: '#F0F3FF' }}>
        <CardContent>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
            <AutoAwesomeIcon fontSize="small" color="primary" />
            <Typography fontWeight={700} variant="body2">
              AI Summary — {data.date}
            </Typography>
          </Box>
          <Typography variant="body2">{data.summary}</Typography>
        </CardContent>
      </Card>

      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5 }}>
        <StatBox label="Outlets Visited" value={data.visitCount} />
        <StatBox label="Orders Placed" value={data.orderCount} sub={data.orderCount ? `₹${data.orderValue.toLocaleString('en-IN')}` : undefined} />
        <StatBox label="Collections" value={data.collectionCount} sub={data.collectionCount ? `₹${data.collectionValue.toLocaleString('en-IN')}` : undefined} />
        <StatBox label="Open Follow-ups" value={data.openFollowUps} accent={data.openFollowUps > 0 ? 'warning.main' : undefined} />
      </Box>
      {data.pendingCount > 0 && (
        <Card variant="outlined" sx={{ mt: 1.5, borderColor: '#EEF0F6' }}>
          <CardContent sx={{ py: 1.5 }}>
            <Typography variant="body2" color="text.secondary">
              {data.pendingCount} outlet{data.pendingCount === 1 ? '' : 's'} still pending on today's beat.
            </Typography>
          </CardContent>
        </Card>
      )}
    </Box>
  );
}

function StatBox({ label, value, sub, accent }: { label: string; value: number; sub?: string; accent?: string }) {
  return (
    <Card variant="outlined" sx={{ borderColor: '#EEF0F6' }}>
      <CardContent sx={{ py: 1.5 }}>
        <Typography variant="caption" color="text.secondary">
          {label}
        </Typography>
        <Typography variant="h5" fontWeight={800} color={accent}>
          {value}
        </Typography>
        {sub && (
          <Typography variant="caption" color="text.secondary">
            {sub}
          </Typography>
        )}
      </CardContent>
    </Card>
  );
}

function HistoryTab({ bdmCode, onOpen }: { bdmCode: string; onOpen: (id: number) => void }) {
  const [rows, setRows] = useState<MyVisitRow[] | null>(null);
  const [filter, setFilter] = useState('All');

  useEffect(() => {
    setRows(null);
    Api.myVisits(bdmCode, filter === 'All' ? undefined : filter).then(setRows);
  }, [bdmCode, filter]);

  return (
    <Box>
      <ToggleButtonGroup exclusive size="small" value={filter} onChange={(_, v) => v && setFilter(v)} sx={{ mb: 2, flexWrap: 'wrap' }}>
        <ToggleButton value="All">All</ToggleButton>
        <ToggleButton value="Completed">Completed</ToggleButton>
        <ToggleButton value="In Progress">In Progress</ToggleButton>
      </ToggleButtonGroup>

      {rows === null ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress size={28} />
        </Box>
      ) : rows.length === 0 ? (
        <Typography color="text.secondary" sx={{ textAlign: 'center', py: 6 }}>
          No visits yet.
        </Typography>
      ) : (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          {rows.map((v) => (
            <Card key={v.id} variant="outlined" sx={{ borderColor: '#EEF0F6', cursor: v.status === 'completed' ? 'pointer' : 'default' }} onClick={() => v.status === 'completed' && onOpen(v.id)}>
              <CardContent sx={{ py: 1.5 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <Box>
                    <Typography fontWeight={700}>{v.outlet_name}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {v.visit_date}
                      {v.duration_mins ? ` · ${v.duration_mins} min` : ''}
                    </Typography>
                  </Box>
                  <Chip
                    size="small"
                    label={v.status === 'completed' ? 'Completed' : 'In Progress'}
                    color={v.status === 'completed' ? 'success' : 'warning'}
                    variant="outlined"
                  />
                </Box>
                {v.outcome_json.length > 0 && (
                  <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mt: 1 }}>
                    {v.outcome_json.map((o) => (
                      <Chip key={o} size="small" label={OUTCOME_LABELS[o] || o} />
                    ))}
                  </Box>
                )}
              </CardContent>
            </Card>
          ))}
        </Box>
      )}
    </Box>
  );
}

function OrdersTab({ bdmCode }: { bdmCode: string }) {
  const [rows, setRows] = useState<MyOrderRow[] | null>(null);
  useEffect(() => {
    Api.myOrders(bdmCode).then(setRows);
  }, [bdmCode]);

  if (rows === null) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
        <CircularProgress size={28} />
      </Box>
    );
  }
  if (rows.length === 0) {
    return (
      <Typography color="text.secondary" sx={{ textAlign: 'center', py: 6 }}>
        No orders submitted yet.
      </Typography>
    );
  }
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
      {rows.map((o) => (
        <Card key={o.id} variant="outlined" sx={{ borderColor: '#EEF0F6' }}>
          <CardContent sx={{ py: 1.5 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
              <Typography fontWeight={700}>{o.outlet_name}</Typography>
              <Typography fontWeight={700} color="primary.main">
                ₹{o.order_value.toLocaleString('en-IN')}
              </Typography>
            </Box>
            <Typography variant="body2" color="text.secondary">
              {o.order_product} · {o.order_quantity} units
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {o.visit_date}
              {o.order_expected_delivery ? ` · Delivery by ${o.order_expected_delivery}` : ''}
            </Typography>
          </CardContent>
        </Card>
      ))}
    </Box>
  );
}

function CollectionsTab({ bdmCode }: { bdmCode: string }) {
  const [rows, setRows] = useState<MyCollectionRow[] | null>(null);
  useEffect(() => {
    Api.myCollections(bdmCode).then(setRows);
  }, [bdmCode]);

  if (rows === null) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
        <CircularProgress size={28} />
      </Box>
    );
  }
  if (rows.length === 0) {
    return (
      <Typography color="text.secondary" sx={{ textAlign: 'center', py: 6 }}>
        No collections recorded yet.
      </Typography>
    );
  }
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
      {rows.map((c) => (
        <Card key={c.id} variant="outlined" sx={{ borderColor: '#EEF0F6' }}>
          <CardContent sx={{ py: 1.5 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
              <Typography fontWeight={700}>{c.outlet_name}</Typography>
              <Typography fontWeight={700} color="success.main">
                ₹{c.collection_amount.toLocaleString('en-IN')}
              </Typography>
            </Box>
            <Typography variant="body2" color="text.secondary">
              {c.payment_mode || 'Cash'}
              {c.reference_number ? ` · Ref ${c.reference_number}` : ''}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {c.visit_date}
              {c.remaining_outstanding > 0 ? ` · ₹${c.remaining_outstanding.toLocaleString('en-IN')} still outstanding` : ''}
            </Typography>
          </CardContent>
        </Card>
      ))}
    </Box>
  );
}
