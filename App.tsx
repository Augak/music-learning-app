import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, Pressable, SafeAreaView, ScrollView, Text, TextInput, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as DocumentPicker from 'expo-document-picker';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system/legacy';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createExercise, getStaffStep } from './src/music';
import { normalizeServiceUrl } from './src/service-url.cjs';
import type { Clef, Exercise, ExerciseType } from './src/music';
import { styles } from './src/styles';

type Mode = { id: ExerciseType; title: string; caption: string };
type Screen = 'practice' | 'library' | 'settings';
type LibraryItem = { id: string; name: string; uri: string; mimeType: string; kind: 'score' | 'audio'; addedAt: number };
const MODES: Mode[] = [
  { id: 'staff', title: 'Read notes', caption: 'Treble & bass clef' },
  { id: 'names', title: 'Note names', caption: 'Naturals, sharps & flats' },
  { id: 'scales', title: 'Major scales', caption: 'Recognise the pattern' },
];
const STORAGE_LIBRARY = 'music-steps.library.v1';
const STORAGE_API = 'music-steps.api-url.v1';
const ink = '#20352D';

function ActionButton({ label, onPress, selected = false, correct, disabled = false, accessibilityLabel }: {
  label: string; onPress: () => void; selected?: boolean; correct?: boolean; disabled?: boolean; accessibilityLabel?: string;
}) {
  return <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? label} accessibilityState={{ selected, disabled }} disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.answerButton, selected && (correct ? styles.correctButton : styles.incorrectButton), pressed && !disabled && styles.pressedButton, disabled && !selected && styles.disabledButton]}>
    <Text style={[styles.answerText, selected && styles.selectedAnswerText]}>{label}</Text>
  </Pressable>;
}
function StaffDiagram({ note, clef }: { note: string; clef: Clef }) {
  const step = getStaffStep(note, clef); const bottomY = 126; const y = bottomY - step * 11; const ledgerSteps: number[] = [];
  for (let ledger = -2; ledger >= step && ledger < 0; ledger -= 2) ledgerSteps.push(ledger);
  for (let ledger = 10; ledger <= step; ledger += 2) ledgerSteps.push(ledger);
  return <View accessible accessibilityLabel={`${clef} clef staff with a note at ${note}`} style={styles.staffWrap}>
    <View style={styles.clefPill}><Text style={styles.clefPillText}>{clef.toUpperCase()} CLEF</Text></View>
    <View style={styles.staff}>{[0, 1, 2, 3, 4].map((line) => <View key={line} style={[styles.staffLine, { top: bottomY - line * 22 }]} />)}
      {ledgerSteps.map((ledger) => <View key={ledger} style={[styles.ledgerLine, { top: bottomY - ledger * 11 }]} />)}<View style={[styles.noteHead, { top: y - 7 }]} />
    </View><Text style={styles.staffHint}>Read from the bottom line upward.</Text>
  </View>;
}
function ModeButton({ mode, active, onPress }: { mode: Mode; active: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ selected: active }} onPress={onPress} style={[styles.modeButton, active && styles.modeButtonActive]}><Text style={[styles.modeTitle, active && styles.modeTitleActive]}>{mode.title}</Text><Text style={[styles.modeCaption, active && styles.modeCaptionActive]}>{mode.caption}</Text></Pressable>;
}
function PrimaryButton({ title, onPress, secondary = false, disabled = false }: { title: string; onPress: () => void; secondary?: boolean; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.primaryButton, secondary && styles.secondaryButton, disabled && styles.buttonDisabled, pressed && !disabled && styles.pressedButton]}><Text style={[styles.primaryButtonText, secondary && styles.secondaryButtonText]}>{title}</Text></Pressable>;
}

export default function App() {
  const [screen, setScreen] = useState<Screen>('practice');
  const [mode, setMode] = useState<ExerciseType>('staff');
  const [clef, setClef] = useState<Clef>('treble');
  const [exercise, setExercise] = useState<Exercise>(() => createExercise('staff', 'treble'));
  const [chosen, setChosen] = useState<string | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [library, setLibrary] = useState<LibraryItem[]>([]);
  const [apiUrl, setApiUrl] = useState('');
  const [apiDraft, setApiDraft] = useState('');
  const [selectedItem, setSelectedItem] = useState<LibraryItem | null>(null);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    Promise.all([AsyncStorage.getItem(STORAGE_LIBRARY), AsyncStorage.getItem(STORAGE_API)]).then(([savedLibrary, savedApi]) => {
      if (!mounted) return;
      if (savedLibrary) { try { const parsed: LibraryItem[] = JSON.parse(savedLibrary); if (Array.isArray(parsed)) setLibrary(parsed); } catch { setNotice('Saved library data could not be read.'); } }
      const url = savedApi ?? ''; setApiUrl(url); setApiDraft(url);
    }).catch(() => { if (mounted) setNotice('Local settings could not be loaded.'); }).finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, []);
  const persistLibrary = async (items: LibraryItem[]) => {
    setLibrary(items); try { await AsyncStorage.setItem(STORAGE_LIBRARY, JSON.stringify(items)); } catch { setNotice('Could not save this item on the device.'); }
  };
  const changeMode = (newMode: ExerciseType) => { setMode(newMode); setChosen(null); setExercise(createExercise(newMode, clef)); };
  const changeClef = (newClef: Clef) => { setClef(newClef); setChosen(null); setExercise(createExercise('staff', newClef)); };
  const selectAnswer = (answer: string) => { if (chosen !== null) return; setChosen(answer); setAnsweredCount((count) => count + 1); if (answer === exercise.answer) setCorrectCount((count) => count + 1); };
  const nextQuestion = () => { setChosen(null); setExercise(createExercise(mode, clef)); };
  const addDocument = async (kind: 'score' | 'audio') => {
    setNotice('');
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: kind === 'audio' ? ['audio/*'] : ['application/pdf', 'image/*'], copyToCacheDirectory: true, multiple: false });
      if (result.canceled || !result.assets?.[0]) return;
      const asset = result.assets[0];
      const item: LibraryItem = { id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, name: asset.name || (kind === 'score' ? 'Score file' : 'Audio file'), uri: asset.uri, mimeType: asset.mimeType || (kind === 'audio' ? 'audio/*' : 'application/octet-stream'), kind, addedAt: Date.now() };
      await persistLibrary([item, ...library]); setSelectedItem(item); setScreen('library');
      setNotice(kind === 'audio' ? 'Audio added locally. Nothing is sent until you choose Process audio.' : 'Score added locally. It has not been uploaded.');
    } catch (error) { setNotice(error instanceof Error ? `Could not import file: ${error.message}` : 'Could not import that file. Please try again.'); }
  };
  const openScore = async (item: LibraryItem) => {
    if (item.mimeType.startsWith('image/')) { setSelectedItem(item); return; }
    try { if (!(await Sharing.isAvailableAsync())) { setNotice('Sharing is unavailable on this device.'); return; } await Sharing.shareAsync(item.uri, { mimeType: item.mimeType, dialogTitle: `Open ${item.name}` }); }
    catch { setNotice('Could not open or share this file. It may have expired from temporary storage.'); }
  };
  const saveApiUrl = async () => {
    let clean: string;
    try { clean = normalizeServiceUrl(apiDraft); }
    catch (error) { setNotice(error instanceof Error ? error.message : 'Enter a valid service URL.'); return; }
    try { await AsyncStorage.setItem(STORAGE_API, clean); setApiUrl(clean); setApiDraft(clean); setNotice(clean ? 'Service URL saved on this device.' : 'Service URL cleared.'); } catch { setNotice('Could not save the service URL.'); }
  };
  const processItem = async (item: LibraryItem) => {
    if (!apiUrl) { setNotice('Add your music service URL in Settings before processing.'); return; }
    if (item.kind === 'audio' && !item.name.toLowerCase().endsWith('.wav')) { setNotice('Melody transcription currently accepts WAV files only, up to 30 seconds.'); return; }
    setProcessingId(item.id); setNotice('Sending your selected file to your configured service…');
    try {
      const form = new FormData(); form.append('file', { uri: item.uri, name: item.name, type: item.mimeType } as unknown as Blob);
      const response = await fetch(`${apiUrl}${item.kind === 'audio' ? '/api/melody' : '/api/score'}`, { method: 'POST', body: form, headers: { Accept: 'application/vnd.recordare.musicxml+xml' } });
      const text = await response.text();
      if (!response.ok) { let errorMessage = text; try { const data = JSON.parse(text); errorMessage = [data.error, data.detail].filter(Boolean).join(': '); } catch {} throw new Error(errorMessage.slice(0, 240) || `Service returned ${response.status}`); }
      if (!text.includes('<score-partwise') && !text.includes('<score-timewise')) throw new Error('The service did not return valid-looking MusicXML.');
      if (!FileSystem.documentDirectory) throw new Error('Local document storage is not available.');
      const name = `${item.kind === 'audio' ? 'melody' : 'score'}-${Date.now()}.musicxml`;
      const uri = `${FileSystem.documentDirectory}${name}`;
      await FileSystem.writeAsStringAsync(uri, text);
      const result: LibraryItem = { id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, name, uri, mimeType: 'application/vnd.recordare.musicxml+xml', kind: 'score', addedAt: Date.now() };
      await persistLibrary([result, ...library]);
      setNotice('MusicXML saved to your library. Open it with a compatible music notation app. Results may need corrections.');
    } catch (error) { setNotice(error instanceof Error ? `Processing failed: ${error.message}` : 'Processing failed. Check the service and try again.'); }
    finally { setProcessingId(null); }
  };
  const removeItem = (item: LibraryItem) => Alert.alert('Remove from library?', 'This only removes the saved entry from Music Steps. It does not delete the original file.', [
    { text: 'Cancel', style: 'cancel' }, { text: 'Remove', style: 'destructive', onPress: () => { void persistLibrary(library.filter((entry) => entry.id !== item.id)); if (selectedItem?.id === item.id) setSelectedItem(null); } },
  ]);

  const isCorrect = chosen !== null && chosen === exercise.answer;
  const modeLabel = MODES.find((item) => item.id === mode)?.title ?? 'Practice';
  return <SafeAreaView style={styles.safeArea}><StatusBar style="dark" /><ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
    <View style={styles.topBar}><View style={styles.brandMark}><Text style={styles.brandNote}>♪</Text></View><View style={styles.brandCopy}><Text style={styles.brandName}>muzi</Text><Text style={styles.brandSub}>A quieter way to learn</Text></View><View style={styles.score} accessibilityLabel={`${correctCount} correct out of ${answeredCount} answered`}><Text style={styles.scoreValue}>{correctCount}/{answeredCount}</Text><Text style={styles.scoreLabel}>correct</Text></View></View>
    <View style={styles.hero}><Text style={styles.eyebrow}>MUSIC STEPS · BEGINNER PRACTICE</Text><Text style={styles.title}>{screen === 'practice' ? 'Make room for music.' : screen === 'library' ? 'Your music desk.' : 'Set up your studio.'}</Text><Text style={styles.heroText}>{screen === 'practice' ? 'Small, focused practice for a stronger reading habit.' : screen === 'library' ? 'Keep your scores and melodies together on this device.' : 'A few thoughtful settings for your practice.'}</Text></View>
    <View style={styles.nav} accessibilityRole="tablist">{([{ id: 'practice', label: 'Practice' }, { id: 'library', label: 'Library' }, { id: 'settings', label: 'Settings' }] as { id: Screen; label: string }[]).map((tab) => <Pressable key={tab.id} accessibilityRole="tab" accessibilityState={{ selected: screen === tab.id }} onPress={() => { setScreen(tab.id); setNotice(''); }} style={[styles.navItem, screen === tab.id && styles.navItemActive]}><Text style={[styles.navText, screen === tab.id && styles.navTextActive]}>{tab.label}</Text></Pressable>)}</View>
    {!!notice && <View accessibilityLiveRegion="polite" style={styles.notice}><Text style={styles.noticeText}>{notice}</Text></View>}
    {loading ? <View style={styles.loading}><ActivityIndicator color="#286047" /><Text style={styles.bodyText}>Opening your music desk…</Text></View> : <>
      {screen === 'practice' && <>
        <View style={styles.sectionHeading}><Text style={styles.sectionTitle}>A little practice</Text><Text style={styles.sectionMeta}>{answeredCount ? `${answeredCount} answered` : 'Pick a starting point'}</Text></View>
        <View style={styles.modeRow}>{MODES.map((item) => <ModeButton key={item.id} mode={item} active={mode === item.id} onPress={() => changeMode(item.id)} />)}</View>
        <View style={styles.card}><View style={styles.cardTopline}><Text style={styles.cardKicker}>{modeLabel.toUpperCase()}</Text><Text style={styles.cardKicker}>QUICK ROUND</Text></View>
          {mode === 'staff' && <View style={styles.clefRow}>{(['treble', 'bass'] as Clef[]).map((item) => <Pressable key={item} accessibilityRole="button" accessibilityState={{ selected: clef === item }} onPress={() => changeClef(item)} style={[styles.clefToggle, clef === item && styles.clefToggleActive]}><Text style={[styles.clefToggleText, clef === item && styles.clefToggleTextActive]}>{item === 'treble' ? 'Treble clef' : 'Bass clef'}</Text></Pressable>)}</View>}
          <Text style={styles.question}>{exercise.question}</Text>
          {mode === 'staff' && exercise.note && exercise.clef && <StaffDiagram note={exercise.note} clef={exercise.clef} />}
          {mode === 'names' && <View style={styles.namePrompt}><Text style={styles.namePromptLabel}>NOTE TO WRITE</Text><Text style={styles.namePromptText}>{exercise.question.replace('How do you write ', '').replace(' in octave 4?', '')}</Text><Text style={styles.staffHint}>Pick the standard symbol with its octave number.</Text></View>}
          {mode === 'scales' && <View style={styles.scalePrompt}><Text style={styles.namePromptLabel}>SCALE BUILDER</Text><Text style={styles.scaleDegrees}>1 · 2 · 3 · 4 · 5 · 6 · 7</Text><Text style={styles.staffHint}>A major scale follows whole and half steps.</Text></View>}
          <Text style={styles.sectionLabel}>CHOOSE ONE ANSWER</Text><View style={styles.options}>{exercise.choices.map((option) => { const selected = chosen === option; return <ActionButton key={option} label={option} accessibilityLabel={`Answer ${option}`} onPress={() => selectAnswer(option)} selected={selected} correct={selected && option === exercise.answer} disabled={chosen !== null} />; })}</View>
          {chosen !== null && <View accessibilityLiveRegion="polite" accessibilityRole="summary" style={[styles.feedback, isCorrect ? styles.feedbackCorrect : styles.feedbackIncorrect]}><Text style={styles.feedbackTitle}>{isCorrect ? 'That’s right!' : 'Not quite yet.'}</Text><Text style={styles.feedbackText}>{isCorrect ? `Correct: ${exercise.answer}.` : `The correct answer is ${exercise.answer}.`}</Text></View>}
          {chosen !== null && <PrimaryButton title="Next question" onPress={nextQuestion} />}
        </View>
        <View style={styles.infoCard}><Text style={styles.infoTitle}>Built for steady progress</Text><Text style={styles.bodyText}>Practice note reading, note-name spelling and major-scale patterns with instant answer checks. Your score stays in this session.</Text></View>
        <View style={styles.importCard}><View style={styles.sectionHeading}><Text style={styles.sectionTitle}>Bring your own music</Text><Text style={styles.sectionMeta}>On-device library</Text></View><Text style={styles.bodyText}>Add a score to view or share it, or choose an audio file for your configured processing service.</Text><View style={styles.actionRow}><PrimaryButton title="＋ Import score" onPress={() => void addDocument('score')} /><PrimaryButton title="Import audio" secondary onPress={() => void addDocument('audio')} /></View><Text style={styles.smallText}>Nothing leaves this device unless you explicitly process audio.</Text></View>
      </>}
      {screen === 'library' && <>
        <View style={styles.sectionHeading}><Text style={styles.sectionTitle}>Your library</Text><Text style={styles.sectionMeta}>{library.length} {library.length === 1 ? 'item' : 'items'}</Text></View>
        <View style={styles.actionRow}><PrimaryButton title="＋ Add score" onPress={() => void addDocument('score')} /><PrimaryButton title="Add audio" secondary onPress={() => void addDocument('audio')} /></View>
        {selectedItem?.kind === 'score' && selectedItem.mimeType.startsWith('image/') && <View style={styles.previewCard}><View style={styles.cardTopline}><Text style={styles.cardKicker}>IMAGE PREVIEW</Text><Pressable accessibilityRole="button" onPress={() => setSelectedItem(null)}><Text style={styles.linkText}>Close</Text></Pressable></View><Image source={{ uri: selectedItem.uri }} resizeMode="contain" style={styles.previewImage} accessibilityLabel={`Preview of ${selectedItem.name}`} /><Text style={styles.smallText}>{selectedItem.name}</Text></View>}
        {library.length === 0 ? <View style={styles.emptyCard}><Text style={styles.emptyIcon}>♫</Text><Text style={styles.infoTitle}>A clear page</Text><Text style={styles.bodyText}>Import a PDF, photo of a score, or audio file to keep it here. Scores can be previewed or shared with apps on your device.</Text></View> : library.map((item) => <View key={item.id} style={styles.libraryItem}><View style={styles.fileBadge}><Text style={styles.fileBadgeText}>{item.kind === 'audio' ? '♪' : item.mimeType === 'application/pdf' ? 'PDF' : 'IMG'}</Text></View><View style={styles.fileInfo}><Text numberOfLines={1} style={styles.fileName}>{item.name}</Text><Text style={styles.fileMeta}>{item.kind === 'audio' ? 'Audio melody' : item.mimeType === 'application/pdf' ? 'PDF score' : 'Score image'} · stored on device</Text></View><Pressable accessibilityRole="button" accessibilityLabel={item.kind === 'audio' ? `Process ${item.name}` : `Preview ${item.name}`} onPress={() => item.kind === 'audio' ? void processItem(item) : void openScore(item)} style={styles.smallAction} disabled={processingId === item.id}>{processingId === item.id ? <ActivityIndicator size="small" color="#286047" /> : <Text style={styles.smallActionText}>{item.kind === 'audio' ? 'Process' : item.mimeType.startsWith('image/') ? 'Preview' : 'Open'}</Text>}</Pressable>{item.kind === 'score' && (item.mimeType === 'application/pdf' || item.mimeType.startsWith('image/')) && <Pressable accessibilityRole="button" accessibilityLabel={`Convert ${item.name} to MusicXML`} onPress={() => void processItem(item)} disabled={processingId !== null} style={styles.smallAction}><Text style={styles.smallActionText}>Convert</Text></Pressable>}<Pressable accessibilityRole="button" accessibilityLabel={`Remove ${item.name} from library`} onPress={() => removeItem(item)} style={styles.removeButton}><Text style={styles.removeText}>×</Text></Pressable></View>)}
        <View style={styles.infoCard}><Text style={styles.infoTitle}>A note about score files</Text><Text style={styles.bodyText}>PDFs open through the share sheet; photos preview here. Conversion needs your own configured service. Score conversion needs Audiveris; WAV transcription handles a single melody up to 30 seconds. Review results for mistakes.</Text></View>
      </>}
      {screen === 'settings' && <>
        <View style={styles.settingsCard}><Text style={styles.sectionTitle}>Audio processing service</Text><Text style={styles.bodyText}>Connect your own HTTPS music service. Convert sends the chosen score; Process sends the chosen WAV. Nothing is uploaded on import. The service must be set up separately.</Text><Text style={styles.fieldLabel}>SERVICE BASE URL</Text><TextInput accessibilityLabel="Audio service base URL" value={apiDraft} onChangeText={setApiDraft} placeholder="https://your-service.example" placeholderTextColor="#8A968F" autoCapitalize="none" autoCorrect={false} keyboardType="url" returnKeyType="done" onSubmitEditing={() => void saveApiUrl()} style={styles.textInput} /><Text style={styles.smallText}>{apiUrl ? `Currently configured: ${apiUrl}` : 'No service configured. Audio processing is unavailable until you add one.'}</Text><PrimaryButton title="Save service URL" onPress={() => void saveApiUrl()} /><View style={styles.divider} /><Text style={styles.infoTitle}>Privacy & storage</Text><Text style={styles.bodyText}>Your library list and service URL are saved locally with AsyncStorage. Imported files are selected through the system document picker and copied to temporary app storage for access. Files are uploaded only when you choose Process or Convert. Avoid sending sensitive files to services you do not trust.</Text></View>
        <View style={styles.infoCard}><Text style={styles.infoTitle}>Designed to stay light</Text><Text style={styles.bodyText}>Simple screens, no background audio analysis, and no large media processing on-device. Compatibility still depends on your device and operating system.</Text></View>
      </>}
    </>}
    <Text style={styles.footer}>Short practice, clear feedback. No music theory experience needed.</Text>
  </ScrollView></SafeAreaView>;
}

