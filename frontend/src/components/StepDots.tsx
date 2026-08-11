import { Box, Typography } from '@mui/material';

export default function StepDots({ total, current, labels }: { total: number; current: number; labels?: string[] }) {
  return (
    <Box>
      <Box sx={{ display: 'flex', gap: 1, mb: labels ? 0.5 : 0 }}>
        {Array.from({ length: total }).map((_, i) => {
          const n = i + 1;
          const active = n === current;
          const done = n < current;
          return (
            <Box
              key={n}
              sx={{
                width: 26,
                height: 26,
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 13,
                fontWeight: 700,
                bgcolor: active || done ? 'primary.main' : '#E5E9F5',
                color: active || done ? '#fff' : '#94A3B8',
                flex: 1,
                maxWidth: 30,
              }}
            >
              {n}
            </Box>
          );
        })}
      </Box>
      {labels && (
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
          Step {current} of {total}: {labels[current - 1]}
        </Typography>
      )}
    </Box>
  );
}
