import { Box, Typography, Button } from '@mui/material';
import AddAPhotoOutlinedIcon from '@mui/icons-material/AddAPhotoOutlined';

// Real file picker + camera capture (capture="environment" opens the back
// camera on mobile), local preview, remove. Stored as a base64 data URL —
// there's no object-storage/CDN in this build, so images live inline on
// the visit record. Fine at this scale (a handful of photos per visit);
// documented as a scale limitation for production.
export default function PhotoCapture({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string | null;
  onChange: (dataUrl: string | null) => void;
}) {
  return (
    <Box>
      <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ textTransform: 'uppercase', letterSpacing: 0.5, display: 'block', mb: 0.5 }}>
        {label}
      </Typography>
      <Box
        component="label"
        sx={{
          display: 'block',
          border: '1px dashed #CBD5E1',
          borderRadius: 2,
          bgcolor: '#F4F6FB',
          cursor: 'pointer',
          overflow: 'hidden',
        }}
      >
        <input
          type="file"
          accept="image/*"
          capture="environment"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = () => onChange(reader.result as string);
            reader.readAsDataURL(file);
          }}
        />
        {value ? (
          <Box sx={{ position: 'relative' }}>
            <img src={value} alt={label} style={{ width: '100%', maxHeight: 140, objectFit: 'cover', display: 'block' }} />
            <Button
              size="small"
              color="error"
              sx={{ position: 'absolute', top: 4, right: 4, bgcolor: '#fff', minWidth: 0, px: 1 }}
              onClick={(e) => {
                e.preventDefault();
                onChange(null);
              }}
            >
              Remove
            </Button>
          </Box>
        ) : (
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', py: 2.5, color: 'text.secondary' }}>
            <AddAPhotoOutlinedIcon sx={{ fontSize: 24, mb: 0.5 }} />
            <Typography variant="caption">Tap to take or choose a photo</Typography>
          </Box>
        )}
      </Box>
    </Box>
  );
}
