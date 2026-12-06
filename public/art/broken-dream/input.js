// --- Hand tracking and pointer input ---

const HAND_VIDEO_W = 640, HAND_VIDEO_H = 480;
const HAND_TARGET_LERP = 0.18, DRAGON_FOLLOW_LERP = 0.22;
const HAND_GRACE_FRAMES = 12, FALLBACK_BLEND_FRAMES = 18;

const inputState = {
  video: null, hands: [], cameraSession: null,
  pointerTarget: null, pointerUpdated: 0,
  filteredHandTarget: null, lastSeenFrame: -1000, fallbackBlend: 1,
};
let handModelPromise;

function setupInput(canvas) {
  function setTarget(x, y) {
    inputState.pointerTarget = { x: constrain(x, 0, 1) * W, y: constrain(shaderLayer ? 1 - y : y, 0, 1) * H };
    inputState.pointerUpdated = performance.now();
  }
  function point(event) {
    if (!event.isPrimary) return;
    const bounds = canvas.getBoundingClientRect();
    setTarget((event.clientX - bounds.left) / bounds.width, (event.clientY - bounds.top) / bounds.height);
  }

  canvas.addEventListener("pointerdown", event => {
    canvas.setPointerCapture(event.pointerId);
    point(event);
  });
  canvas.addEventListener("pointermove", point);
  for (const event of ["pointercancel", "pointerleave"]) {
    canvas.addEventListener(event, () => { inputState.pointerTarget = null; });
  }

  if (IS_GALLERY_PREVIEW) {
    window.addEventListener("message", event => {
      if (event.origin !== location.origin || event.source !== parent) return;
      const message = event.data;
      if (message?.type === "gallery-pointer" && Number.isFinite(message.x) && Number.isFinite(message.y)) {
        setTarget(message.x, message.y);
      }
    });
    return;
  }

  document.getElementById("camera-toggle").addEventListener("click", () => {
    if (inputState.cameraSession) stopCamera();
    else startCamera();
  });
  window.addEventListener("pagehide", () => stopCamera());
}

function loadHandModel() {
  if (!handModelPromise) {
    const loadLibrary = window.ml5 ? Promise.resolve() : new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://cdn.jsdelivr.net/npm/ml5@1.3.1/dist/ml5.min.js";
      script.onload = resolve;
      script.onerror = () => { script.remove(); reject(new Error("Library unavailable")); };
      document.head.append(script);
    });
    handModelPromise = loadLibrary.then(async () => {
      const model = window.ml5.handPose({ maxHands: 1, flipped: true });
      await model.ready;
      return model;
    }).catch(error => {
      handModelPromise = null;
      throw error;
    });
  }
  return handModelPromise;
}

function stopCamera(message = "") {
  inputState.cameraSession = null;
  if (inputState.video) {
    inputState.video.srcObject?.getTracks().forEach(track => track.stop());
    inputState.video.srcObject = null;
    inputState.video = null;
  }
  inputState.hands = [];
  inputState.filteredHandTarget = null;
  document.getElementById("camera-status").textContent = message;
  const button = document.getElementById("camera-toggle");
  button.textContent = "Enable camera";
  button.setAttribute("aria-pressed", "false");
}

async function trackHands(model, video, session) {
  try {
    while (session === inputState.cameraSession) {
      const hands = await model.detect(video);
      if (session !== inputState.cameraSession) return;
      inputState.hands = hands;
      await new Promise(requestAnimationFrame);
    }
  } catch {
    if (session === inputState.cameraSession) {
      stopCamera("Hand tracking stopped. Use your pointer or touch.");
    }
  }
}

async function startCamera() {
  const session = {};
  inputState.cameraSession = session;
  const button = document.getElementById("camera-toggle");
  const status = document.getElementById("camera-status");
  button.textContent = "Cancel";
  status.textContent = "Waiting for camera permission…";
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: "user", width: { ideal: HAND_VIDEO_W }, height: { ideal: HAND_VIDEO_H } },
    });
    if (session !== inputState.cameraSession) {
      stream.getTracks().forEach(track => track.stop());
      return;
    }
    const video = document.createElement("video");
    inputState.video = video;
    video.muted = true;
    video.playsInline = true;
    video.srcObject = stream;
    stream.getVideoTracks()[0].addEventListener("ended", () => {
      if (session === inputState.cameraSession) stopCamera("Camera disconnected.");
    });
    await video.play();
    if (session !== inputState.cameraSession) return;
    video.width = video.videoWidth;
    video.height = video.videoHeight;
    status.textContent = "Loading hand tracking…";
    const model = await loadHandModel();
    if (session !== inputState.cameraSession) return;
    status.textContent = "Move your index finger to guide the trail.";
    button.textContent = "Turn off camera";
    button.setAttribute("aria-pressed", "true");
    trackHands(model, video, session);
  } catch (error) {
    if (session !== inputState.cameraSession) return;
    stopCamera(error.name === "NotAllowedError"
      ? "Camera access is off. Use your pointer or touch."
      : "Hand tracking is unavailable. Use your pointer or touch.");
  }
}

function updateInputTarget() {
  if (inputState.pointerTarget && performance.now() - inputState.pointerUpdated < 1500) {
    return inputState.pointerTarget;
  }
  let ph = noise(frameCount / 50);
  let auto = { x: cos(frameCount / 30 + ph) * W * 0.34 + W * 0.5,
               y: sin(frameCount / 50 + ph) * H * 0.32 + H * 0.5 };
  let handOk = updateHandTarget();
  inputState.fallbackBlend = moveTowards(inputState.fallbackBlend, handOk ? 0 : 1, 1 / FALLBACK_BLEND_FRAMES);
  if (!inputState.filteredHandTarget) return auto;
  return { x: lerp(inputState.filteredHandTarget.x, auto.x, inputState.fallbackBlend),
           y: lerp(inputState.filteredHandTarget.y, auto.y, inputState.fallbackBlend) };
}

function updateHandTarget() {
  let finger = inputState.hands[0]?.index_finger_tip;
  if (finger) {
    let vw = inputState.video?.videoWidth || HAND_VIDEO_W;
    let vh = inputState.video?.videoHeight || HAND_VIDEO_H;
    let raw = { x: constrain(map(finger.x, 0, vw, 0, W), 0, W),
                y: constrain(map(finger.y, 0, vh, shaderLayer ? H : 0, shaderLayer ? 0 : H), 0, H) };
    let stale = frameCount - inputState.lastSeenFrame > HAND_GRACE_FRAMES;
    if (!inputState.filteredHandTarget || stale) inputState.filteredHandTarget = { ...raw };
    else {
      inputState.filteredHandTarget.x = lerp(inputState.filteredHandTarget.x, raw.x, HAND_TARGET_LERP);
      inputState.filteredHandTarget.y = lerp(inputState.filteredHandTarget.y, raw.y, HAND_TARGET_LERP);
    }
    inputState.lastSeenFrame = frameCount;
  }
  return inputState.filteredHandTarget !== null && frameCount - inputState.lastSeenFrame <= HAND_GRACE_FRAMES;
}

function updateDragonKinematics(tx, ty) {
  lastDX = dragonX; lastDY = dragonY;
  dragonX = lerp(dragonX, tx, DRAGON_FOLLOW_LERP);
  dragonY = lerp(dragonY, ty, DRAGON_FOLLOW_LERP);
  let dx = dragonX - lastDX, dy = dragonY - lastDY;
  let nextH = heading;
  if (abs(dx) > 0.0001 || abs(dy) > 0.0001) nextH = atan2(dy, dx);
  speed = dist(dragonX, dragonY, lastDX, lastDY);
  turn = abs(atan2(sin(nextH - heading), cos(nextH - heading)));
  heading = nextH;
  let se = constrain(map(speed, 0.2, 12, 0, 0.6), 0, 0.6);
  let te = constrain(map(turn, 0.01, 0.3, 0, 0.4), 0, 0.4);
  let tgt = max(se * 0.7, se * 0.4 + te * 0.5);
  energy = lerp(energy, tgt, tgt > energy ? 0.12 : 0.04);
}

function moveTowards(cur, tgt, delta) {
  return abs(tgt - cur) <= delta ? tgt : cur + Math.sign(tgt - cur) * delta;
}
