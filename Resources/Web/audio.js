const studio = window.webkit?.messageHandlers?.studio;
const post = message => studio?.postMessage(message);

let playing = "", audioID = 0, samples = [], gotTake = false, audioError = "";
let browserAudio = null, browserStream = null, browserRecorder = null;
let meter = null, context = null, takeURL = null;
let transcript = null, accentResult = null;

function studioEvent(event) {
  if (event.type === "appearance") return changeAppearance(event.mode);
  if (event.type === "sidebar") return setSidebar(event.hidden);
  if (event.type === "open") return openPage(event.page);
  if (event.type === "settings") return openPage("settings");
  if (event.id !== audioID) return;
  if (event.type === "position") {
    const fraction = Math.min(1,Math.max(0,event.fraction));
    document.querySelector("#take-wave")?.style.setProperty("--played", (100*fraction)+"%");
    return;
  }
  if (event.type === "idle" && playing === "compare" && gotTake) return replay();
  if (event.type === "level") {
    samples.push({db: event.db, seconds: event.seconds});
    const clock = document.querySelector("#clock");
    if (clock) clock.textContent = event.seconds.toFixed(1) + " / 30s";
    const bars = document.querySelector("#meter");
    if (bars) bars.innerHTML = waveform(samples.slice(-48));
    return;
  }
  if (event.type === "take") {
    gotTake = true;
    if (studio && page === "accent" && !session) return analyze();
  }
  if (event.type === "accent") accentResult = event;
  if (event.type === "transcript") transcript = event;
  if (event.type === "error") {
    audioError = event.message;
    if (!document.querySelector("#recorder")) toast(audioError);
  }
  playing = event.type === "recording" ? "recording" : "";
  updateAudio();
  if (event.type === "accent") document.querySelector(".accent-result")?.scrollIntoView({block:"nearest"});
}

function waveform(data) {
  return data.map(s => `<i style="height:${Math.max(3, Math.min(100, (s.db+60)*2))}%"></i>`).join("");
}

function silence(clear = false) {
  audioID++;
  playing = "";
  audioError = "";
  post({action: clear ? "reset" : "stop", id:audioID});
  if (!studio) {
    browserAudio?.pause();
    browserAudio = null;
    if (browserRecorder?.state === "recording") browserRecorder.stop();
    stopMeter();
  }
  if (clear) {
    if (takeURL) URL.revokeObjectURL(takeURL);
    takeURL = null;
    transcript = null;
    accentResult = null;
    gotTake = false;
    samples = [];
  }
}

function transcribe() {
  const active = playing === "checking";
  silence();
  if (!active && gotTake && studio) {
    playing = "checking";
    post({action:"transcribe", id:audioID});
  }
  updateAudio();
}

function analyze() {
  const active = playing === "analyzing";
  silence();
  if (!active && gotTake && studio) {
    accentResult = null;
    playing = "analyzing";
    post({action:"analyze", id:audioID});
  }
  updateAudio();
}

function play(key, clip, speed=state.rate) {
  const active = playing === key;
  silence();
  if (active) return updateAudio();
  playing = key;
  const id = audioID;
  updateAudio();
  if (studio) return post({action:"speak", clip, rate:speed, id});
  browserAudio = new Audio("Clips/" + clip);
  browserAudio.playbackRate = speed;
  browserAudio.onended = () => studioEvent({type:"idle", id});
  browserAudio.play().catch(() => studioEvent({type:"error",message:"Unable to play this example.",id}));
}

function replay() {
  const active = playing === "replay";
  silence();
  if (active) return updateAudio();
  playing = "replay";
  updateAudio();
  const id = audioID;
  if (studio) return post({action:"replay", id});
  browserAudio = new Audio(takeURL);
  browserAudio.ontimeupdate = () => {
    if (browserAudio?.duration && id===audioID) {
      studioEvent({type:"position",id,fraction:browserAudio.currentTime/browserAudio.duration});
    }
  };
  browserAudio.onended = () => studioEvent({type:"idle", id});
  browserAudio.play().catch(() => studioEvent({type:"error", message:"Unable to play this take.", id}));
}

function record() {
  if (playing === "recording") {
    if (studio) post({action:"finish", id:audioID});
    else if (browserRecorder?.state === "recording") browserRecorder.stop();
    return;
  }
  if (playing === "request") { silence(); return updateAudio(); }
  silence(true);
  playing = "request";
  updateAudio();
  if (studio) post({action:"record", id:audioID});
  else browserRecord(audioID);
}

// Local browser preview for contributors. The Mac app always uses AVFoundation.
function stopMeter() {
  clearInterval(meter);
  browserStream?.getTracks().forEach(track => track.stop());
  browserStream = null;
  context?.close();
  context = null;
}

async function browserRecord(id) {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({audio:true});
    if (id !== audioID) { stream.getTracks().forEach(t => t.stop()); return; }
    browserStream = stream;
    context = new AudioContext();
    const analyser = context.createAnalyser();
    context.createMediaStreamSource(stream).connect(analyser);
    const frame = new Float32Array(analyser.fftSize);
    const parts = [];
    const recording = new MediaRecorder(stream);
    browserRecorder = recording;
    recording.ondataavailable = e => parts.push(e.data);
    recording.onstop = () => {
      if (id !== audioID) return;
      stopMeter();
      takeURL = URL.createObjectURL(new Blob(parts, {type:recording.mimeType}));
      studioEvent({type:"take", id});
    };
    recording.start();
    studioEvent({type:"recording", id});
    const start = performance.now();
    meter = setInterval(() => {
      analyser.getFloatTimeDomainData(frame);
      const power = frame.reduce((sum, x) => sum+x*x, 0) / frame.length;
      const seconds = (performance.now()-start)/1000;
      studioEvent({type:"level", db:10*Math.log10(Math.max(1e-12,power)), seconds, id});
      if (seconds >= 30 && recording.state === "recording") recording.stop();
    }, 80);
  } catch {
    if (id === audioID) stopMeter();
    studioEvent({type:"error", message:"Allow microphone access or practice aloud without recording.", id});
  }
}
