import React, { useState } from "react";
import { SafeAreaView, ScrollView, View, Text, Pressable, StyleSheet } from "react-native";
import { StatusBar } from "expo-status-bar";
import { createExercise, getStaffStep } from "./src/music";
import type { ExerciseType, Clef, Exercise } from "./src/music";

const modes: { id: ExerciseType; label: string }[] = [
  { id: "staff", label: "Read notes" },
  { id: "names", label: "Note names" },
  { id: "scales", label: "Major scales" },
];

export default function App() {
  const [mode, setMode] = useState<ExerciseType>("staff");
  const [clef, setClef] = useState<Clef>("treble");
  const [exercise, setExercise] = useState<Exercise>(() => createExercise("staff", "treble"));
  const [answer, setAnswer] = useState<string | null>(null);
  const [correct, setCorrect] = useState(0);
  const [total, setTotal] = useState(0);
  function reset(nextMode: ExerciseType, nextClef: Clef) {
    setMode(nextMode); setClef(nextClef); setAnswer(null);
    setExercise(createExercise(nextMode, nextClef));
  }
  function choose(value: string) {
    if (answer !== null) return;
    setAnswer(value); setTotal(n => n + 1);
    if (value === exercise.answer) setCorrect(n => n + 1);
  }
  const step = exercise.note && exercise.clef ? getStaffStep(exercise.note, exercise.clef) : 0;
  const ledger = [];
  for (let n = -2; n >= step && n < 0; n -= 2) ledger.push(n);
  for (let n = 10; n <= step; n += 2) ledger.push(n);
  return (
    <SafeAreaView style={s.safe}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={s.page}>
        <Text style={s.kicker}>MUSIC STEPS</Text>
        <Text style={s.title}>Learn one note at a time.</Text>
        <Text style={s.small}>{correct} correct out of {total} answered</Text>
        <View style={s.row}>
          {modes.map(m => <Pressable key={m.id} accessibilityRole="button" accessibilityState={{selected: mode === m.id}} onPress={() => reset(m.id, clef)} style={[s.tab, mode === m.id && s.active]}><Text style={s.tabText}>{m.label}</Text></Pressable>)}
        </View>
        <View style={s.card}>
          {mode === "staff" && <View style={s.row}>{(["treble", "bass"] as Clef[]).map(c => <Pressable key={c} accessibilityRole="button" accessibilityState={{selected: clef === c}} onPress={() => reset("staff", c)} style={[s.tab, clef === c && s.active]}><Text style={s.tabText}>{c === "treble" ? "Treble clef" : "Bass clef"}</Text></Pressable>)}</View>}
          <Text style={s.question}>{exercise.question}</Text>
          {mode === "staff" && exercise.note && exercise.clef && <View accessible accessibilityLabel={`${exercise.clef} clef staff with a note at ${exercise.note}`} style={s.staff}>
            {[0,1,2,3,4].map(n => <View key={n} style={[s.line,{top: 126 - n * 22}]} />)}
            {ledger.map(n => <View key={n} style={[s.ledger,{top: 126 - n * 11}]} />)}
            <View style={[s.note,{top: 119 - step * 11}]} />
          </View>}
          {exercise.choices.map(option => <Pressable key={option} accessibilityRole="button" accessibilityState={{disabled: answer !== null, selected: answer === option}} disabled={answer !== null} onPress={() => choose(option)} style={[s.option, answer === option && s.active]}><Text style={s.optionText}>{option}</Text></Pressable>)}
          {answer !== null && <View accessibilityLiveRegion="polite"><Text style={s.feedback}>{answer === exercise.answer ? "Correct!" : "Not quite."} Answer: {exercise.answer}</Text><Pressable accessibilityRole="button" style={s.next} onPress={() => reset(mode, clef)}><Text style={s.nextText}>Next question</Text></Pressable></View>}
        </View>
        <Text style={s.small}>Practice note reading, note names and major scales. PDF or photo recognition, melody transcription and composition are not yet available.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe:{flex:1,backgroundColor:"#F8F4EC"}, page:{padding:20,gap:16,maxWidth:720,width:"100%",alignSelf:"center"},
  kicker:{fontSize:11,fontWeight:"800",letterSpacing:1.2,color:"#547064"}, title:{fontSize:26,fontWeight:"800",color:"#182A24"},
  small:{fontSize:13,lineHeight:20,color:"#526056"}, row:{flexDirection:"row",gap:8},
  tab:{flex:1,minHeight:44,justifyContent:"center",alignItems:"center",padding:8,borderWidth:1,borderColor:"#D8DED6",borderRadius:12,backgroundColor:"#FFFFFF"}, active:{backgroundColor:"#E7EFE8",borderColor:"#245A43"}, tabText:{color:"#244332",fontSize:12,fontWeight:"700",textAlign:"center"},
  card:{backgroundColor:"#FFFFFF",borderColor:"#E8E4DC",borderWidth:1,borderRadius:20,padding:16,gap:12}, question:{fontSize:18,fontWeight:"700",color:"#1B2A24"},
  staff:{height:155,backgroundColor:"#F7F8F4",borderRadius:12,position:"relative"}, line:{position:"absolute",left:12,right:12,height:1,backgroundColor:"#75847A"}, ledger:{position:"absolute",left:"38%",width:"24%",height:1,backgroundColor:"#75847A"}, note:{position:"absolute",left:"50%",marginLeft:-9,width:18,height:13,borderRadius:9,backgroundColor:"#245A43",transform:[{rotate:"-18deg"}]},
  option:{minHeight:50,borderWidth:1,borderColor:"#D8DED6",borderRadius:12,padding:12,justifyContent:"center"}, optionText:{fontSize:15,color:"#26372F"}, feedback:{fontSize:15,color:"#245A43",fontWeight:"700",marginBottom:12}, next:{backgroundColor:"#245A43",minHeight:50,borderRadius:12,justifyContent:"center",alignItems:"center"}, nextText:{color:"#FFFFFF",fontWeight:"800"},
});
