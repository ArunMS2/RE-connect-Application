import { useEffect, useRef, useState } from 'react';
import { Box, TextField, IconButton, Menu, MenuItem, Chip, CircularProgress, Tooltip } from '@mui/material';
import MicNoneOutlinedIcon from '@mui/icons-material/MicNoneOutlined';
import MicIcon from '@mui/icons-material/Mic';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import { api, Api } from '../api/client';

// Reused everywhere a BDM might dictate a note (challenges, actions,
// collection, order, follow-up, general notes). Voice uses the browser's
// built-in Web Speech API - no server, no API key, no install step, and it
// already understands Tamil (ta-IN) and English (en-IN) in Chrome/Edge.
//
// Persistence: every dictation is saved to the visit_notes table the
// moment it's captured (raw_transcript + language), separately from
// whatever the AI cleans it into, separately from what the BDM finally
// accepts. This is deliberate - a refresh or relogin must still be able to
// show "what was said" vs "what was accepted", and AI cleanup NEVER
// silently becomes the record; the text field itself (which the BDM can
// keep editing) is what actually gets saved to the visit.

type SpeechRecognitionType = any;

function getSpeechRecognition(): SpeechRecognitionType | null {
  const w = window as any;
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export default function VoiceNoteField({
  label,
  placeholder,
  value,
  onChange,
  minRows = 3,
  fieldContext,
  visitId,
}: {
  label: string;
  placeholder?: string;
  value: string;
  onChange: (v: string) => void;
  minRows?: number;
  fieldContext?: string;
  visitId?: number;
}) {
  const [listening, setListening] = useState(false);
  const [langAnchor, setLangAnchor] = useState<null | HTMLElement>(null);
  const [lang, setLang] = useState<'en-IN' | 'ta-IN'>('en-IN');
  const [cleaning, setCleaning] = useState(false);
  const [suggestion, setSuggestion] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionType | null>(null);
  const voiceNoteIdRef = useRef<number | null>(null);
  const supported = !!getSpeechRecognition();

  useEffect(() => {
    return () => recognitionRef.current?.stop?.();
  }, []);

  const toggleListening = () => {
    const SpeechRecognition = getSpeechRecognition();
    if (!SpeechRecognition) return;
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const rec = new SpeechRecognition();
    rec.lang = lang;
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = async (e: any) => {
      const transcript = e.results[e.results.length - 1][0].transcript;
      const newValue = value ? `${value} ${transcript}` : transcript;
      onChange(newValue);
      // Persist the raw transcript immediately, before any AI touches it.
      if (visitId) {
        try {
          const row = await Api.createVoiceNote(visitId, fieldContext || label, transcript, lang);
          voiceNoteIdRef.current = row.id;
        } catch {
          // voice note audit trail is best-effort; never blocks dictation
        }
      }
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    rec.start();
    setListening(true);
  };

  const cleanUp = async () => {
    if (!value.trim()) return;
    setCleaning(true);
    try {
      const res = await api.post('/ai/clean-note', { text: value, context: fieldContext });
      setSuggestion(res.data.cleaned);
      if (visitId && voiceNoteIdRef.current) {
        Api.updateVoiceNote(visitId, voiceNoteIdRef.current, { cleaned_text: res.data.cleaned }).catch(() => {});
      }
    } catch {
      // silent - AI cleanup is optional, never blocks the BDM
    } finally {
      setCleaning(false);
    }
  };

  const acceptSuggestion = () => {
    if (!suggestion) return;
    onChange(suggestion);
    if (visitId && voiceNoteIdRef.current) {
      Api.updateVoiceNote(visitId, voiceNoteIdRef.current, { accepted: true, final_value: suggestion }).catch(() => {});
    }
    setSuggestion(null);
  };

  const dismissSuggestion = () => {
    if (visitId && voiceNoteIdRef.current) {
      Api.updateVoiceNote(visitId, voiceNoteIdRef.current, { accepted: false, final_value: value }).catch(() => {});
    }
    setSuggestion(null);
  };

  return (
    <Box>
      <TextField
        fullWidth
        label={label}
        placeholder={placeholder}
        multiline
        minRows={minRows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        InputProps={{
          endAdornment: supported ? (
            <Box sx={{ display: 'flex', alignSelf: 'flex-start', mt: 0.5 }}>
              <Tooltip title={`Dictate in ${lang === 'en-IN' ? 'English' : 'Tamil'} (tap to switch)`}>
                <IconButton
                  size="small"
                  onClick={(e) => {
                    if (listening) return toggleListening();
                    setLangAnchor(e.currentTarget);
                  }}
                  color={listening ? 'error' : 'default'}
                >
                  {listening ? <MicIcon fontSize="small" /> : <MicNoneOutlinedIcon fontSize="small" />}
                </IconButton>
              </Tooltip>
            </Box>
          ) : undefined,
        }}
      />
      <Menu anchorEl={langAnchor} open={!!langAnchor} onClose={() => setLangAnchor(null)}>
        <MenuItem
          onClick={() => {
            setLang('en-IN');
            setLangAnchor(null);
            setTimeout(toggleListening, 0);
          }}
        >
          Speak in English
        </MenuItem>
        <MenuItem
          onClick={() => {
            setLang('ta-IN');
            setLangAnchor(null);
            setTimeout(toggleListening, 0);
          }}
        >
          Speak in Tamil
        </MenuItem>
      </Menu>

      {value.trim() && (
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 0.5 }}>
          <Chip
            size="small"
            icon={cleaning ? <CircularProgress size={12} /> : <AutoAwesomeIcon fontSize="small" />}
            label={cleaning ? 'Cleaning up…' : 'Clean up with AI'}
            onClick={cleanUp}
            variant="outlined"
            disabled={cleaning}
          />
        </Box>
      )}

      {suggestion && (
        <Box sx={{ mt: 1, p: 1.5, bgcolor: '#F0F3FF', borderRadius: 2 }}>
          <Box sx={{ fontSize: 12, color: 'text.secondary', marginBottom: 4 }}>AI suggestion — your original text is unchanged unless you accept:</Box>
          <Box sx={{ fontSize: 14, mb: 1 }}>{suggestion}</Box>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Chip size="small" color="primary" label="Accept" onClick={acceptSuggestion} />
            <Chip size="small" label="Dismiss" onClick={dismissSuggestion} />
          </Box>
        </Box>
      )}
    </Box>
  );
}
