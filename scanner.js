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

/** Reads one video frame and tries to detect a QR code with the native detector. */
async function detectWithBarcodeDetector(video, detector) {
  const barcodes = await detector.detect(video);
  return barcodes.length > 0 ? barcodes[0].rawValue : null;
}

/** Reads one video frame and tries to detect a QR code with the jsQR fallback. */
function detectWithJsQr(video, canvas) {
  const ctx = canvas.getContext("2d");
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const result = jsQR(imageData.data, canvas.width, canvas.height);
  return result ? result.data : null;
}

/** Repeatedly scans video frames until a QR code is found or scanning stops. */
async function detectFrame(video, canvas, detector) {
  if (!scannerRunning) return;
  const rawValue = detector
    ? await detectWithBarcodeDetector(video, detector)
    : detectWithJsQr(video, canvas);
  if (rawValue) {
    setScannerStatus("QR-Code erkannt.");
    captureScannerFrame(video);
    applyScannedData(parseSwissQrPayload(rawValue));
    closeScanner();
    return;
  }
  requestAnimationFrame(() => detectFrame(video, canvas, detector));
}

/** Requests camera access and starts streaming into the given video element. */
async function startCameraStream(video) {
  scannerStream = await navigator.mediaDevices.getUserMedia({
    video: { facingMode: "environment", width: { ideal: 1920 }, height: { ideal: 1080 } }
  });
  video.srcObject = scannerStream;
  await video.play();
}

/** Opens the scanner dialog and starts the camera-based QR detection loop. */
async function openScanner() {
  const dialog = document.getElementById("scanner_dialog");
  const video = document.getElementById("scanner_video");
  const canvas = document.getElementById("scanner_canvas");
  setScannerStatus("Suche nach QR-Code…");
  dialog.showModal();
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

/** Stops the camera stream and the detection loop, then closes the dialog. */
function closeScanner() {
  scannerRunning = false;
  if (scannerStream) {
    scannerStream.getTracks().forEach((track) => track.stop());
    scannerStream = null;
  }
  document.getElementById("scanner_dialog").close();
}
