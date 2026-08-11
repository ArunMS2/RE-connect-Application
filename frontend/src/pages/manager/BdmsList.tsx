import { useEffect, useState } from 'react';
import { Card, Table, TableHead, TableRow, TableCell, TableBody, CircularProgress, Box } from '@mui/material';
import ManagerShell from '../../components/ManagerShell';
import { Api, Bdm } from '../../api/client';

export default function BdmsList() {
  const [bdms, setBdms] = useState<Bdm[]>([]);
  useEffect(() => {
    Api.bdms().then(setBdms);
  }, []);

  return (
    <ManagerShell title="BDMs">
      <Card>
        {bdms.length === 0 ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
            <CircularProgress />
          </Box>
        ) : (
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell>Territory</TableCell>
                <TableCell>Phone</TableCell>
                <TableCell>Joined</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {bdms.map((b) => (
                <TableRow key={b.bdm_code} hover>
                  <TableCell sx={{ fontWeight: 600 }}>{b.name}</TableCell>
                  <TableCell>{b.territory}</TableCell>
                  <TableCell>{b.phone}</TableCell>
                  <TableCell>{b.joined_date}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </ManagerShell>
  );
}
