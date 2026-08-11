import { useEffect, useState } from 'react';
import { Box, Typography, Card, CardContent, Button, CircularProgress } from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import { useNavigate, useParams } from 'react-router-dom';
import BdmShell from '../../components/BdmShell';
import PhotoCapture from '../../components/PhotoCapture';
import { Api, Outlet, VisitSession } from '../../api/client';
import { useAuth } from '../../api/auth';

// Location, if available, is captured only as supporting context — never as
// proof of which outlet was visited. Several outlets can share a wall, so
// GPS alone can't tell them apart; the outlet the BDM explicitly selected
// from their assigned list is what identifies the visit.
export default function StartVisit() {
  const { outletCode } = useParams();
  const { bdm } = useAuth();
  const navigate = useNavigate();
  const [outlet, setOutlet] = useState<Outlet | null>(null);
  const [now, setNow] = useState(new Date());
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locationDenied, setLocationDenied] = useState(false);
  const [starting, setStarting] = useState(false);
  const [photo, setPhoto] = useState<string | null>(null);

  useEffect(() => {
    if (!outletCode) return;
    Api.outlet(outletCode).then(setOutlet);
    const t = setInterval(() => setNow(new Date()), 1000);

    let settled = false;
    const hardStop = setTimeout(() => {
      if (!settled) {
        settled = true;
        setLocationDenied(true);
      }
    }, 6000);

    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          if (settled) return;
          settled = true;
          clearTimeout(hardStop);
          setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        },
        () => {
          if (settled) return;
          settled = true;
          clearTimeout(hardStop);
          setLocationDenied(true);
        },
        { timeout: 5000 }
      );
    } else {
      settled = true;
      clearTimeout(hardStop);
      setLocationDenied(true);
    }
    return () => {
      clearInterval(t);
      clearTimeout(hardStop);
    };
  }, [outletCode]);

  if (!outlet || !bdm) {
    return (
      <BdmShell title="Start Visit" onBack>
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress size={28} />
        </Box>
      </BdmShell>
    );
  }

  const clockInAndContinue = async () => {
    setStarting(true);
    const session: VisitSession = await Api.clockIn(
      bdm.bdm_code,
      outlet.outlet_code,
      'Routine visit',
      photo,
      location?.lat ?? null,
      location?.lng ?? null
    );
    navigate(`/visit/${session.id}/steps`);
  };

  const timeStr = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  // OpenStreetMap's embed export needs no API key — this is a real,
  // working map, not a static illustration; a small bounding box around
  // the point gives a useful zoom level.
  const mapSrc = location
    ? `https://www.openstreetmap.org/export/embed.html?bbox=${location.lng - 0.006}%2C${location.lat - 0.004}%2C${location.lng + 0.006}%2C${location.lat + 0.004}&layer=mapnik&marker=${location.lat}%2C${location.lng}`
    : null;

  return (
    <BdmShell title="Start Visit" onBack>
      <Card variant="outlined" sx={{ mb: 2, borderColor: '#EEF0F6' }}>
        <CardContent>
          <Typography variant="h6" fontWeight={800}>
            {outlet.name}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {outlet.type} · {outlet.town}
          </Typography>
        </CardContent>
      </Card>

      <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>
        Clock In
      </Typography>
      <Card variant="outlined" sx={{ mt: 1, mb: 2, borderColor: '#EEF0F6' }}>
        <CardContent sx={{ textAlign: 'center' }}>
          <Typography variant="h4" fontWeight={800} color="success.main">
            {timeStr}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
          </Typography>
        </CardContent>
      </Card>

      <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>
        Location (Supporting Info Only)
      </Typography>
      <Card variant="outlined" sx={{ mt: 1, mb: 2, borderColor: '#EEF0F6', overflow: 'hidden' }}>
        {mapSrc ? (
          <>
            <Box component="iframe" src={mapSrc} sx={{ width: '100%', height: 160, border: 0, display: 'block' }} loading="lazy" />
            <CardContent sx={{ py: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
              <CheckCircleIcon color="success" fontSize="small" />
              <Typography variant="caption" color="text.secondary">
                Captured — not proof of which outlet, since some outlets share a wall. The outlet you picked identifies this visit.
              </Typography>
            </CardContent>
          </>
        ) : locationDenied ? (
          <CardContent>
            <Typography variant="body2" color="text.secondary">
              Location not available — that's fine, it's optional context only.
            </Typography>
          </CardContent>
        ) : (
          <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <CircularProgress size={16} />
            <Typography variant="body2" color="text.secondary">
              Capturing location…
            </Typography>
          </CardContent>
        )}
      </Card>

      <Box sx={{ mb: 3 }}>
        <PhotoCapture label="Store Photo (Optional)" value={photo} onChange={setPhoto} />
      </Box>

      <Button fullWidth variant="contained" size="large" onClick={clockInAndContinue} disabled={starting}>
        {starting ? 'Clocking In…' : 'Clock In & Continue'}
      </Button>
    </BdmShell>
  );
}
