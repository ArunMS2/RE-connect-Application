import { useEffect, useState } from 'react';
import { Card, Table, TableHead, TableRow, TableCell, TableBody, CircularProgress, Box, Chip } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import ManagerShell from '../../components/ManagerShell';
import { Api } from '../../api/client';

const OUTCOME_LABELS: Record<string, string> = {
  order_placed: 'Order Placed',
  collection_received: 'Collection Received',
  followup_required: 'Follow up Required',
  owner_not_available: 'Owner Not Available',
  no_action: 'No Action / Other',
  escalation_required: 'Escalation Required',
};

export default function VisitsList() {
  const [data, setData] = useState<any>(null);
  const navigate = useNavigate();

  useEffect(() => {
    Api.dashboard().then(setData);
  }, []);

  return (
    <ManagerShell title="Visits">
      <Card>
        {!data ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
            <CircularProgress />
          </Box>
        ) : data.recentVisits.length === 0 ? (
          <Box sx={{ p: 4, textAlign: 'center', color: 'text.secondary' }}>No visits logged yet.</Box>
        ) : (
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Outlet</TableCell>
                <TableCell>BDM</TableCell>
                <TableCell>Date</TableCell>
                <TableCell>Duration</TableCell>
                <TableCell>Collection</TableCell>
                <TableCell>Order Value</TableCell>
                <TableCell>Outcome</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {data.recentVisits.map((v: any) => (
                <TableRow key={v.id} hover sx={{ cursor: 'pointer' }} onClick={() => navigate(`/manager/visits/${v.id}`)}>
                  <TableCell sx={{ fontWeight: 600 }}>{v.outlet}</TableCell>
                  <TableCell>{v.bdm}</TableCell>
                  <TableCell>{v.visit_date}</TableCell>
                  <TableCell>{v.duration_mins} min</TableCell>
                  <TableCell>₹{(v.collection_amount || 0).toLocaleString('en-IN')}</TableCell>
                  <TableCell>₹{(v.order_value || 0).toLocaleString('en-IN')}</TableCell>
                  <TableCell>
                    <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                      {v.outcome.map((o: string) => (
                        <Chip key={o} size="small" label={OUTCOME_LABELS[o] || o} />
                      ))}
                    </Box>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </ManagerShell>
  );
}
