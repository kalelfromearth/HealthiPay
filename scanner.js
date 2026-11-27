let scannerStream = null;
let scannerRunning = false;

/** Checks whether the browser supports the native BarcodeDetector API. */
function supportsBarcodeDetector() {
  return "BarcodeDetector" in window;
}

/** Extracts amount, debtor name and due date from a raw Swiss QR-bill payload. */
function parseSwissQrPayload(text) {
  const lines = text.split(/\r\n|\r|\n/);
  return {
    clientName: lines[21] || "",
    amountReceived: lines[18] || "",
    dueDate: parseDueDateFromMessage(lines[29] || "")
  };
}

/** Finds a "DD.MM.YYYY" date inside a free-text message and converts it to ISO format. */
function parseDueDateFromMessage(message) {
  const match = message.match(/(\d{2})\.(\d{2})\.(\d{4})/);
  if (!match) return "";
  const [, day, month, year] = match;
  return `${year}-${month}-${day}`;
}

/** Writes the scanned Swiss QR-bill data into the new-client form fields. */
function applyScannedData(data) {
  document.getElementById("name_of_client").value = data.clientName;
  document.getElementById("due_facture").value = data.amountReceived;
  document.getElementById("received_facture").value = new Date().toISOString().slice(0, 10);
  if (data.dueDate) {
    document.getElementById("date_for_paying").value = data.dueDate;
  }
}

/** Sets the visible status message inside the scanner dialog. */
function setScannerStatus(message) {
  document.getElementById("scanner_status").textContent = message;
}

/** Minimum share of the frame width the QR code must fill before the photo is taken. */
const QR_MIN_FRAME_RATIO = 0.4;

/** State of the current scan: form already filled, last known QR position. */
const scanState = { dataApplied: false, lastBox: null };

/**
 * Builds a bounding box from the four corner points of a jsQR result.
 * @param {object} location - jsQR location with topLeftCorner etc.
 * @returns {{x: number, y: number, width: number, height: number}} Bounding box.
 */
function boxFromCorners(location) {
  const corners = [location.topLeftCorner, location.topRightCorner,
    location.bottomLeftCorner, location.bottomRightCorner];
  const xs = corners.map((p) => p.x);
  const ys = corners.map((p) => p.y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
}

/**
 * Reads one video frame and tries to detect a QR code with the native detector.
 * @param {HTMLVideoElement} video - Running scanner video.
 * @param {BarcodeDetector} detector - Native detector.
 * @returns {Promise<{rawValue: string, box: object}|null>} Detection or null.
 */
async function detectWithBarcodeDetector(video, detector) {
  const barcodes = await detector.detect(video);
  if (barcodes.length === 0) return null;
  const { x, y, width, height } = barcodes[0].boundingBox;
  return { rawValue: barcodes[0].rawValue, box: { x, y, width, height } };
}

/**
 * Reads one video frame and tries to detect a QR code with the jsQR fallback.
 * @param {HTMLVideoElement} video - Running scanner video.
 * @param {HTMLCanvasElement} canvas - Hidden helper canvas.
 * @returns {{rawValue: string, box: object}|null} Detection or null.
 */
function detectWithJsQr(video, canvas) {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const result = jsQR(imageData.data, canvas.width, canvas.height);
  return result ? { rawValue: result.data, box: boxFromCorners(result.location) } : null;
}

/**
 * Checks whether the detected QR code is large enough in the frame for a sharp photo.
 * @param {object} box - QR bounding box in video pixels.
 * @param {HTMLVideoElement} video - Running scanner video.
 * @returns {boolean} True if the QR code fills enough of the frame.
 */
function isQrCloseEnough(box, video) {
  return box.width / video.videoWidth >= QR_MIN_FRAME_RATIO;
}

/**
 * Handles a detection: fills the form once, then takes the photo when close enough.
 * @param {{rawValue: string, box: object}} detection - Detected QR code.
 * @param {HTMLVideoElement} video - Running scanner video.
 * @returns {boolean} True if the scan is finished (photo taken).
 */
function handleDetection(detection, video) {
  scanState.lastBox = detection.box;
  if (!scanState.dataApplied) {
    applyScannedData(parseSwissQrPayload(detection.rawValue));
    scanState.dataApplied = true;
  }
  if (!isQrCloseEnough(detection.box, video)) {
    setScannerStatus("QR-Code erkannt – für das Foto näher heran halten…");
    return false;
  }
  captureScannerFrame(video, detection.box);
  return true;
}

/**
 * Repeatedly scans video frames until a sharp QR photo was taken or scanning stops.
 * @param {HTMLVideoElement} video - Running scanner video.
 * @param {HTMLCanvasElement} canvas - Hidden helper canvas.
 * @param {BarcodeDetector|null} detector - Native detector or null for jsQR.
 * @returns {Promise<void>}
 */
async function detectFrame(video, canvas, detector) {
  if (!scannerRunning) return;
  try {
    const detection = detector
      ? await detectWithBarcodeDetector(video, detector)
      : detectWithJsQr(video, canvas);
    if (detection && handleDetection(detection, video)) return closeScanner();
  } catch (err) {
    console.error("QR-Erkennung fehlgeschlagen:", err);
  }
  requestAnimationFrame(() => detectFrame(video, canvas, detector));
}

/**
 * Takes the photo right now (manual trigger), cropped to the last known QR position.
 * @returns {void}
 */
function takeScannerPhotoNow() {
  const video = document.getElementById("scanner_video");
  if (!video || !scannerStream) return;
  captureScannerFrame(video, scanState.lastBox);
  closeScanner();
}

/**
 * Requests camera access and starts streaming into the given video element.
 * @param {HTMLVideoElement} video - Video element for the preview.
 * @returns {Promise<void>}
 * @throws {Error} If camera access is denied or unavailable.
 */
async function startCameraStream(video) {
  scannerStream = await navigator.mediaDevices.getUserMedia({
    video: { facingMode: "environment", width: { ideal: 1920 }, height: { ideal: 1080 } }
  });
  video.srcObject = scannerStream;
  await video.play();
}

/**
 * Resets the scan state and shows the scanner dialog.
 * @returns {void}
 */
function prepareScannerDialog() {
  scanState.dataApplied = false;
  scanState.lastBox = null;
  pendingScanPhoto = null;
  setScannerStatus("Suche nach QR-Code…");
  document.getElementById("scanner_dialog").showModal();
}

/**
 * Opens the scanner dialog and starts the camera-based QR detection loop.
 * @returns {Promise<void>}
 */
async function openScanner() {
  const video = document.getElementById("scanner_video");
  const canvas = document.getElementById("scanner_canvas");
  prepareScannerDialog();
  try {
    await startCameraStream(video);
  } catch (err) {
    setScannerStatus("Kamerazugriff nicht möglich: " + err.message);
    return;
  }
  scannerRunning = true;
  const detector = supportsBarcodeDetector() ? new BarcodeDetector({ formats: ["qr_code"] }) : null;
  detectFrame(video, canvas, detector);
}

/**
 * Stops the camera stream and the detection loop, then closes the dialog.
 * @returns {void}
 */
function closeScanner() {
  scannerRunning = false;
  if (scannerStream) {
    scannerStream.getTracks().forEach((track) => track.stop());
    scannerStream = null;
  }
  document.getElementById("scanner_dialog").close();
}

document.addEventListener("DOMContentLoaded", () => {
  const button = document.getElementById("scanner_photo_btn");
  if (button) button.addEventListener("click", takeScannerPhotoNow);
  else console.error("Element #scanner_photo_btn fehlt.");
});
